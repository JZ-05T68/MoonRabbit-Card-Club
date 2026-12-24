/* 月兔奇牌社 3.0 纯逻辑。界面不接触随机序列。 */
(function(root){
  "use strict";
  const node=typeof module!=="undefined" && module.exports;
  const {CONFIG, BUILD, effects, foils, applyFoil, matches} = node ? require("./data.js") : root.MoonData;
  const copy=value=>JSON.parse(JSON.stringify(value));
  // 字符串种子哈希后使用 Mulberry32。记录生成器游标，续局不会从头消耗随机数。
  function makeRng(seed, cursor) {
    let n = 2166136261;
    for (const c of String(seed)) n = Math.imul(n ^ c.codePointAt(0), 16777619);
    if (cursor !== undefined) n = cursor >>> 0;
    function roll() {
      n = (n + 0x6D2B79F5) | 0;
      let z = Math.imul(n ^ (n >>> 15), n | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    }
    roll.cursor = () => n >>> 0;
    return roll;
  }

  function createDeck() {
    const cards = [];
    for (const suit of BUILD.suits) {
      for (const rank of BUILD.ranks) {
        cards.push(makeCard({nextCardId:cards.length+1},{suit,rank}));
      }
    }
    return cards;
  }

  function shuffledDeck(rng, cards = createDeck()) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      if (!(j >= 0 && j <= i)) throw new RangeError("随机源须返回 [0, 1) 内的数");
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }


  const sum=values=>values.reduce((a,b)=>a+b,0);
  const portrait=c=>["J","Q","K"].includes(c.rank);
  const numeric=c=>Number(c.rank)>=2 && Number(c.rank)<=10;
  const normalPips=rank=>rank==="A"?11:portrait({rank})?10:Number(rank);
  const pips=c=>c.pips??normalPips(c.rank);
  const label=c=>c.suit+c.rank;
  const has=(p,key)=>p.blessings.some(b=>b.key===key);
  const describe=c=>label(c)+" #"+c.id+(c.temporary?" 临时":"")+(c.foil?" · "+BUILD.foils[c.foil]:"")+(pips(c)!==normalPips(c.rank)?" · "+pips(c)+"点":"");
  function makeCard(s,spec) {
    const rank=String(spec.rank);
    return {rank,suit:spec.suit??pick(s,BUILD.suits),foil:spec.foil??null,temporary:!!spec.temporary,
      pips:spec.pips??normalPips(rank),id:s.nextCardId++,source:spec.source||"初始牌库"};
  }
  // A 基准 11，修改的点数保留增减量，按需逐张降级。
  function cardValues(cards,limit) {
    const values=cards.map(pips);
    let points=sum(values);
    for(let i=cards.length-1;i>=0 && points>limit;i--){
      if(cards[i].rank!=="A" || values[i]<=1)continue;
      const low=Math.max(1,values[i]-10);
      points-=values[i]-low;
      values[i]=low;
    }
    return values;
  }
  function score(cards,limit=CONFIG.limit){return sum(cardValues(cards,limit));}
  function handScore(p,hand=p.hand,limit=p.limit){
    if (!p.rewrite) return score(hand,limit);
    return p.rewrite.value+score(hand.filter(c=>!p.rewrite.ids.includes(c.id)),limit-p.rewrite.value);
  }
  function recount(p){p.points=handScore(p);}
  function setScore(p,value){
    p.rewrite={value,ids:p.hand.map(c=>c.id)};
    p.points=value;
  }
  function edit(s,p,c,patch){
    const item=p.library.find(x=>x.id===c.id);
    if (!item) return false;
    const changes={...patch};
    if (changes.rank!==undefined){
      changes.rank=String(changes.rank);
      changes.pips??=normalPips(changes.rank);
    }
    const hand=(s.phase==='settling' && c===item || s.phase==='shop' || p.savedBust && c===item) ? null : p.hand.find(x=>x.id===c.id);
    const tempDelta=hand ? pips(hand)-pips(item) : 0;
    if (c===hand && changes.rank===undefined && changes.pips!==undefined) changes.pips-=tempDelta;
    for(const x of new Set([item,p.deck.find(x=>x.id===c.id),hand])){
      if(!x) continue;
      for(const k of ["rank","suit","foil","pips"]) if(k in changes) x[k]=changes[k];
    }
    if (hand && changes.rank===undefined && changes.pips!==undefined) hand.pips+=tempDelta;
    if (hand && s.phase!=="shop" && s.phase!=="settling") recount(p);
    return true;
  }
  function erase(s,p,c) {
    const i=p.library.findIndex(x=>x.id===c.id);
    if(i<0)return false;
    p.library.splice(i,1);
    p.deck=p.deck.filter(x=>x.id!==c.id);
    return true;
  }
  function give(s,p,spec) {
    const card=makeCard(s,spec);
    p.library.push(card);
    if(["choosing","ready","rewind"].includes(s.phase) && p.status!=="out")
      p.deck.splice(Math.floor(s.rng()*(p.deck.length+1)),0,card);
    trigger(s,p,"ON CARD GAINED",{card});
    return card;
  }
  function log(s,type,text){
    if(s.preview)return;
    const e={round:s.round,turn:s.turn,type,text};
    s.events.push(e);return e;
  }
  function sample(s,list,n){return shuffledDeck(s.rng,list.slice()).slice(0,n);}
  const order=s=>s.players.slice(s.starter).concat(s.players.slice(0,s.starter)).filter(p=>p.hp>0).map(p=>p.id);
  const currentActor=s=>s.phase==="choosing"?order(s).find(id=>awaiting(s.players[id]))??null:null;
  const currentHuman=s=>{const id=currentActor(s);return s.players[id]?.human?id:null;};
  function gain(p,n) {
    if(p.goldLocked && n>0)return 0;
    const amount=Math.max(-p.gold,n);
    p.gold+=amount;
    if(amount>0)p.roundGold+=amount;
    else p.roundSpent-=amount;
    return amount;
  }
  const effectsOf=(p,timing)=>p.blessings.filter(b=>effects[b.key]?.[timing])
    .sort((a,b)=>(a.acquiredAt-b.acquiredAt)*(CONFIG.triggerOrder==="reverse"?-1:1));
  function targets(s,p,scope,specific){
    if(scope==="self")return [p];
    if(s.preview)return scope==="all_players"?[p]:[];
    const live=order(s).map(id=>s.players[id]);
    if(scope==="all_players")return live;
    if(scope==="other_players")return live.filter(t=>t!==p);
    if(scope==="specific_player")return live.filter(t=>t.id===specific);
    throw Error("未知作用域 "+scope);
  }
  // 父事件先入列，子事件（例如获得牌后触发汇聚）紧随其后。
  function trigger(s,p,timing,args={}){
    for(const b of effectsOf(p,timing)) {
      if(timing==="WHEN ACQUIRED" && b!==args.gainedBoon) continue;
      if(timing==="ON BUST" && (p.savedBust || p.points<=p.limit)) break;
      const d=BUILD.blessings[b.key], spec=effects[b.key];
      const limited=d.limitPerRound!=null && (!d.countAt||d.countAt===timing);
      if(limited && b.used>=d.limitPerRound) continue;
      const scope=typeof spec.scope==="string"?spec.scope:spec.scope?.[timing]??spec.scope?.default??"self";
      let fired=false;
      for(const t of targets(s,p,scope,args.targetId??b.targetId)) {
        const changes=[],note=line=>{if(!s.preview)changes.push(String(line));};
        const event=log(s,"chain",p.name+" · "+d.name+" → "+t.name);
        if(event)Object.assign(event,{timing,scope,ownerId:p.id,targetId:t.id,key:b.key,acquiredAt:b.acquiredAt,
          card:args.card?describe(args.card):null,changes});
        const before=[t.points,t.limit,t.baseLimit,t.bonus,t.gold,t.hp,t.handLimit];
        const context={s,p,b,d,t,...args,note,random:()=>s.rng(),pick:list=>pick(s,list),sample:(list,n)=>sample(s,list,n),
          matches,portrait,numeric,label,setScore,
          gold:(x,n)=>{if(x.goldLocked && n>0)note("金块已锁定");return gain(x,n);},
          hp:(x,n)=>{x.hp=Math.max(0,x.hp+n);},
          limit:(x,n,permanent=false)=>{x.limit+=n;if(permanent)x.baseLimit+=n;},
          bonus:(x,n,permanent=false)=>{x.bonus+=n;if(permanent)x.baseBonus+=n;},
          edit:(x,c,patch)=>{
            const old=describe(c);
            if(!edit(s,x,c,patch))return false;
            note(old+" → "+describe(c));return true;
          },
          erase:(x,c)=>{if(!erase(s,x,c))return false;note("移除 "+describe(c));return true;},
          give:(x,obj)=>{const c=give(s,x,{source:d.name,...obj});note("加入 "+describe(c));return c;}
        };
        const hit=spec[timing](context);
        if(hit===false){
          if(event)s.events.splice(s.events.indexOf(event),1);
          continue;
        }
        fired=true;
        if(["AT DRAW","ON BUST","AT ROUND START"].includes(timing)) recount(t);
        if(event){
          const after=[t.points,t.limit,t.baseLimit,t.bonus,t.gold,t.hp,t.handLimit];
          const names=["点数","上限","永久上限","额外","金块","萝卜","手牌上限"];
          after.forEach((v,i)=>{if(v!==before[i])note(names[i]+" "+before[i]+" → "+v);});
          if(!changes.length)note("生效");
          event.text+=" · "+changes.join("，");
        }
      }
      if(fired && limited) b.used++;
      if(b.key==="bond")p.bondUsed=b.used>0;
    }
  }
  function createGame(options = {}) {
    const mode = options.mode ?? "training";
    const difficulty = options.difficulty ?? "normal";
    const seed = String(options.seed ?? Date.now());
    if (!["training", "hotseat"].includes(mode)) throw new RangeError("未知模式");
    if (!["easy", "normal", "hard"].includes(difficulty)) throw new RangeError("未知难度");
    const state = {
      mode, difficulty, seed, build: true,
      rng: options.rng ?? makeRng(seed),
      // 外部只读回调在内置效果生效后调用，函数不写进存档。
      hooks: options.hooks ?? {},
      limit: options.limit ?? CONFIG.limit,
      round: 1, turn: 1, starter: 0, phase: "draft",
      players: CONFIG.names[mode].map((name, id) => ({
        id, name, human: mode === "hotseat" || id === 0, hp: CONFIG.initialHp,
        eliminatedRound: null, eliminatedRank: null
      })),
      commands:[],history:[], clock:0, events: [], lastResults: [], winners: [], finalRanks: []
    };
    state.starter=Math.floor(state.rng()*state.players.length);
    startDraft(state);
    log(state,"round","起始标识交给"+state.players[state.starter].name+" · 顺时针选择祝福");
    return state;
  }

  function pick(state, values) {
    if(state.branches){
      const {indices,sizes}=state.branches, i=sizes.length;
      sizes.push(values.length);
      return values[indices[i]??0];
    }
    return values[Math.floor(state.rng()*values.length)];
  }
  function weighted(state, entries) {
    let roll = state.rng()*entries.reduce((n,[,weight])=>n+weight,0);
    for (const [value,weight] of entries) if ((roll -= weight)<0) return value;
    return entries[entries.length-1][0];
  }
  function actor(state) {
    return ["draft","shop","rewind"].includes(state.phase) ? state.queue[0] ?? null : null;
  }
  function startDraft(state) {
    const pack = shuffledDeck(state.rng);
    state.queue = order(state);
    state.nextCardId = 1;
    for (const p of state.players) {
      const library = pack.splice(0,CONFIG.deckSize).map(c=>makeCard(state,c));
      Object.assign(p,{
        library, deck:[], hand:[], drawn:[], discarded:[], handLimit:CONFIG.handLimit, rolling:false, rewrite:null, savedBust:false, lastDraw:null, choice:null, points:0, status:"active",
        baseLimit:state.limit, limit:state.limit, bonus:0,baseBonus:0, tallyBonus:0,
        gold:BUILD.initialGold, goldLocked:false,refreshes:0,roundSpent:0,roundGold:0, bondUsed:false, blessings:[],
        visits:0, discount:true, shop:[], draft:[]
      });
      for (let i=0;i<BUILD.draftSize;i++) {
        const options = Object.keys(BUILD.blessings).filter(key=>!p.draft.some(b=>b.key===key));
        p.draft.push({kind:"blessing",key:weighted(state,options.map(k=>[k,BUILD.blessings[k].weight]))});
      }
    }
  }
  // 只预演自己当前的构筑。其他座位在之后的商店、轮初还可能改变这副牌。
  function nextLimit(p){
    const q=copy({...p,hand:[],drawn:[],deck:[],discarded:[],shop:[],draft:[],limit:p.baseLimit,
      points:0,rewrite:null,bonus:p.baseBonus});
    for(const b of q.blessings)b.used=0;
    trigger({preview:true,rng:makeRng("preview"),nextCardId:-1,players:[q],phase:"opening"},q,"AT ROUND START");
    return q.limit;
  }
  function grantError(p,key,suit) {
    const def = BUILD.blessings[key];
    if (!Object.hasOwn(BUILD.blessings,key)) return "没有这种祝福";
    if (!def.extra && p.blessings.filter(b=>!BUILD.blessings[b.key].extra).length>=BUILD.slots)
      return "祝福槽位已满";
    if (def.suit && !BUILD.suits.includes(suit)) return "请选择花色";
    // 3.0 近似值，待替换。同一花色的同款祝福只可获得一次。
    if (p.blessings.some(b=>b.key===key && (!def.suit || b.suit===suit))) return "已拥有这项祝福";
    return "";
  }
  function acquire(s,p,key,suit,targetId) {
    if (!p || grantError(p,key,suit))return false;
    const d=BUILD.blessings[key];
    const b={key,suit:d.suit?suit:null,acquiredAt:++s.clock,used:0,targetId:targetId??null};
    p.blessings.push(b);
    log(s,"blessing",p.name+"获得"+d.name+(b.suit?" · "+suit:""));
    trigger(s,p,"WHEN ACQUIRED",{gainedBoon:b});
    trigger(s,p,"ON BOON ACQUIRED",{gainedBoon:b});
    return true;
  }
  function choose(state,id,index,suit) {
    if (state.phase!=="draft" || actor(state)!==id || !Number.isInteger(index)) return false;
    const p = state.players[id], option = p.draft[index];
    if (!option || !acquire(state,p,option.key,suit)) return false;
    p.draft = [];
    state.queue.shift();
    if (!state.queue.length) deal(state);
    return true;
  }
  function deal(s){
    s.phase="opening";s.turn=1;s.lastResults=[];
    s.roundStart={order:order(s),eventIndex:s.events.length,players:s.players.map(p=>({
      hp:p.hp,gold:p.gold,limit:p.baseLimit,library:p.library.length,blessings:p.blessings.length
    }))};
    log(s,"round","第 "+s.round+" 轮 · 起始标识 "+s.roundStart.order.map(id=>s.players[id].name).join(" → "));
    for(const p of s.players){
      if(!p.hp){p.status="out";p.deck=[];continue;}
      Object.assign(p,{hand:[],deck:[],drawn:[],discarded:[],status:"active",points:0,limit:p.baseLimit,
        bonus:p.baseBonus,lastDraw:null,choice:null,rewrite:null,bondUsed:false,savedBust:false,
        tallyBonus:0,roundGold:0,roundSpent:0});
      for(const b of p.blessings)b.used=0;
    }
    for(const id of order(s))trigger(s,s.players[id],"AT ROUND START");
    for(const id of order(s)){
      const p=s.players[id];
      p.deck=shuffledDeck(s.rng,p.library.slice());
      checkStock(s,p);
    }
    s.phase=s.players.some(awaiting)?"choosing":"settling";
    s.hooks.startRound?.(s);
  }
  function cleanTemporary(s){
    for(const p of s.players){
      const n=p.library.length;
      p.library=p.library.filter(c=>!c.temporary);
      p.deck=p.deck.filter(c=>!c.temporary);
      if(n>p.library.length)log(s,"cleanup",p.name+"移除 "+(n-p.library.length)+" 张临时牌");
    }
  }
  function nextRound(s){
    if(s.phase!=="roundEnd")return false;
    if(CONFIG.temporaryCleanup==="beforeShop")cleanTemporary(s);
    s.phase="shop";s.queue=order(s);
    store.visit(s,s.players[actor(s)]);
    return true;
  }
  function advanceRound(s){
    const h=s.history.at(-1);
    if(h)h.shop=s.players.map(p=>({gold:p.gold,size:p.library.length,blessings:copy(p.blessings),
      purchases:s.events.slice(h.endIndex).filter(e=>e.type==="shop" && e.text.startsWith(p.name)).map(e=>e.text)}));
    do{s.starter=(s.starter+1)%s.players.length;}while(!s.players[s.starter].hp);
    s.round++;deal(s);
  }
  function awaiting(p){return p.status==="active" && p.choice===null;}
  function submit(s,id,action,timedOut=false){
    if(!Number.isInteger(id)||currentActor(s)!==id||!["draw","stand"].includes(action))return false;
    const p=s.players[id];
    if(action==="draw" && (!p.deck.length||(!p.rolling && p.hand.length>=p.handLimit)))return false;
    p.choice=action;
    log(s,"choice",p.name+(timedOut?"超时，自动":"选择")+(action==="draw"?"抽牌":"停牌"));
    if(!s.players.some(awaiting))s.phase="ready";
    return true;
  }
  function checkStock(s,p){
    if(!p.deck.length||(!p.rolling && p.hand.length>=p.handLimit)){
      p.status="stood";
      log(s,"stand",p.name+(!p.deck.length?"牌库已空":"达到手牌上限 "+p.handLimit+" 张")+"，自动停牌");
    }
  }
  function discard(s,p,i,why){
    const [c]=p.hand.splice(i,1);
    p.discarded.push({...c,reason:why});
    log(s,"discard",p.name+" · "+why+"弃置 "+describe(c));
    recount(p);
  }
  function applyDraw(s,p,base){
    p.savedBust=false;
    const {drawFoil, rewind}=applyFoil({p,card:base,gain});
    const card=p.lastDraw={...base,drawFoil};
    const previous=p.drawn.at(-1);
    p.hand.push(card);
    if(p.rolling && p.hand.length>p.handLimit)discard(s,p,0,"裁军");
    recount(p);
    const line=log(s,"draw",p.name+"抽到 "+describe(card)+(drawFoil&&!card.foil?" · "+BUILD.foils[drawFoil]+"已消耗":""));
    trigger(s,p,"AT DRAW",{card,previous});
    recount(p);
    p.drawn.push({...card});
    if(line)line.text+="，共 "+p.points+" 点";
    if(rewind)s.queue.push(p.id);
  }
  function checkDraw(s,p){
    recount(p);
    if(p.points>p.limit)trigger(s,p,"ON BUST",{card:p.lastDraw,previous:p.drawn.at(-2)});
    if(p.points>p.limit && !p.savedBust){
      p.status="bust";log(s,"bust",p.name+"爆牌，本轮自动停牌");
    }else checkStock(s,p);
  }
  function discardScore(p){return handScore(p,p.hand.slice(0,-1));}
  function rewind(s,id,drop){
    if(s.phase!=="rewind"||actor(s)!==id||typeof drop!=="boolean")return false;
    const p=s.players[id];
    if(drop)discard(s,p,p.hand.length-1,"回溯");
    else log(s,"rewind",p.name+"回溯保留 "+label(p.lastDraw));
    s.queue.shift();
    return finishTurn(s);
  }
  function reveal(s){
    if(s.phase!=="ready")return false;
    s.pending=[];
    for(const id of order(s)){
      const p=s.players[id];
      p.lastDraw=null;
      if(p.status!=="active")continue;
      const action=p.choice;p.choice=null;
      if(action==="stand"){p.status="stood";continue;}
      const c=p.deck.pop();
      if(c){
        s.pending.push(id);
        applyDraw(s,p,c);
        s.hooks.afterDraw?.(s,p,c);
      }else checkStock(s,p);
    }
    return finishTurn(s);
  }
  function finishTurn(s){
    if(s.queue.length){s.phase="rewind";return true;}
    // 所有 AT DRAW、回溯均生效后才检查超限。跨座位的上限提升对这一回合全员有效。
    for(const id of s.pending)checkDraw(s,s.players[id]);
    s.pending=[];
    if(s.players.some(awaiting)){s.turn++;s.phase="choosing";}
    else s.phase="settling";
    return true;
  }
  function bustRisk(p,live){
    if(!p.deck.length)return 0;
    // 只计已经公开的其他座位选择。未知的后续决定不提前代入。
    const announced=live?.players.filter(t=>t!==p && t.choice==="draw" && has(t,"r22")).length||0;
    const limit=p.limit+announced*BUILD.blessings.r22.drawLimit;
    const considerGains=effectsOf(p,"ON CARD GAINED").length>0;
    function probe(candidate,indices=[]){
      // 不动正式随机源，不使用牌序。把这张假设抽到的牌送入相同的触发与拦截流程。
      const q=copy({...p,limit,shop:[],draft:[],drawn:p.drawn.slice(-1),discarded:[],deck:[]});
      const s={rng:makeRng("preview"),preview:true,nextCardId:-1,queue:[],players:[q],phase:"ready"};
      if(considerGains)s.branches={indices,sizes:[]};
      applyDraw(s,q,{...candidate});
      // 一即为三洗入的新牌可能触发汇聚。枚举随机附术和花色，按分支等权计入。
      const count=s.branches?.sizes[indices.length];
      if(count){
        let risk=0;
        for(let n=0;n<count;n++)risk+=probe(candidate,[...indices,n]);
        return risk/count;
      }
      if(q.lastDraw.drawFoil==="rewind" && q.points>q.limit && discardScore(q)<=q.limit)return 0;
      checkDraw(s,q);
      return Number(q.status==="bust");
    }
    return sum(p.deck.map(c=>probe(c)))/p.deck.length;
  }

  function damageFor(round, rank) {
    if (rank === 1) return 0;
    const { baseByRound, rankOffset } = CONFIG.damage;
    return baseByRound[Math.min(round, baseByRound.length) - 1] + rankOffset[rank - 1];
  }

  function goldFor(round, rank) {
    const table = BUILD.goldByRound;
    return table[Math.min(round,table.length)-1][rank-1];
  }

  // 3.0 近似值，待替换。所有爆牌者同列本轮末位，全爆时所有人扣点。
  function rankRound(state) {
    const rows = state.players.filter(p => p.status !== "out").map(p => ({
      id: p.id, points: p.points, bust: p.status === "bust", limit:p.limit,
      bonus:p.tallyBonus, total:p.points+p.tallyBonus, values:cardValues(p.hand,p.limit), rewrite:p.rewrite?.value??null
    }));
    rows.sort((a, b) => Number(a.bust) - Number(b.bust) || (a.bust ? 0 : b.total - a.total));
    let place = 0;
    rows.forEach((row, index) => {
      if (index === 0 || rows[index - 1].total !== row.total) {
        place = CONFIG.skipTiedPlaces ? index + 1 : place + 1;
      }
      row.rank = row.bust ? rows.length : place;
    });
    return rows;
  }

  function finish(state) {
    // 3.0 近似值，待替换。更晚出局者在前，同轮出局按该轮名次。
    // 若最后在场者同时爆牌且归零，所有人都输掉该轮，但共同获得整局第一。
    state.phase = "gameOver";
    const ordered = [...state.players].sort((a, b) =>
      (b.eliminatedRound ?? Infinity) - (a.eliminatedRound ?? Infinity)
      || a.eliminatedRank - b.eliminatedRank
    );
    let rank = 1;
    state.finalRanks = ordered.map((p, i) => {
      const prev = ordered[i - 1];
      if (prev && (p.eliminatedRound !== prev.eliminatedRound || p.eliminatedRank !== prev.eliminatedRank)) {
        rank = CONFIG.skipTiedPlaces ? i + 1 : rank + 1;
      }
      return { id: p.id, rank, hp: p.hp, eliminatedRound: p.eliminatedRound };
    });
    state.winners = state.finalRanks.filter(r => r.rank === 1).map(r => r.id);
    const names = state.winners.map(id => state.players[id].name).join("、");
    log(state, "winner", names + (state.winners.length > 1 ? "并列获胜" : "赢得整局"));
  }

  function settle(state){
    if(state.phase!=="settling")return false;
    const players=state.players, ids=order(state);
    // ON BUST 是即时拦截，不在决算时二次触发。决算改分可超过上限。
    for(const id of ids){
      const p=players[id];
      trigger(state,p,"AT TALLY");
      state.hooks.beforeScore?.(state,p);
    }
    for(const id of ids)players[id].tallyBonus=players[id].bonus;
    state.lastResults = rankRound(state);
    for (const r of state.lastResults) {
      const p = players[r.id];
      r.income = gain(p,goldFor(state.round,r.rank));
      r.spent = p.roundSpent;
      r.gold = p.roundGold;
      r.penalty = damageFor(state.round, r.rank);
      r.loss = Math.min(p.hp, r.penalty);
      p.hp -= r.loss;
      r.hp = p.hp;
      const scoreText = r.bust ? "爆牌" : r.total + " 点";
      const hpText = r.loss ? `扣 ${r.loss} 萝卜点，剩 ${p.hp}` : "免扣萝卜点";
      log(state, "result", `${p.name}第 ${r.rank} 名（${scoreText}），${hpText}，本轮金块 +${r.gold}`);
      if (p.hp === 0) {
        p.status = "out";
        p.eliminatedRound = state.round;
        p.eliminatedRank = r.rank;
        log(state, "out", p.name + "的萝卜点归零，已淘汰");
      }
    }
    // 回调读取本轮全部发放完成后的状态。
    for (const r of state.lastResults) state.hooks.payout?.(state, r);
    const snapshot=copy({round:state.round,starter:state.starter,order:ids,results:state.lastResults,
      start:state.roundStart,players:players.map(({shop,draft,deck,...p})=>({...p,remaining:deck.length}))});
    if(CONFIG.temporaryCleanup!=="beforeShop")cleanTemporary(state);
    if(players.filter(p=>p.hp>0).length<=1){
      if(CONFIG.temporaryCleanup==="beforeShop")cleanTemporary(state);
      finish(state);
    }else state.phase="roundEnd";
    snapshot.endIndex=state.events.length;
    state.history.push(snapshot);
    return true;
  }
  // 构筑、商店和电脑决策与人类玩家共用引擎指令和随机源。
  function registerStore(env) {
    const {
      CONFIG, BUILD:B, log, pick, weighted, sample, actor, advanceRound, choose, grantError, acquire,
      rewind, discardScore, bustRisk, matches, has, label, give, edit, erase, trigger
    } = env;
    const definition = (kind,key) => ({blessing:B.blessings,pack:B.packs,mod:B.mods})[kind]?.[key];
    const foilNames = () => Object.keys(B.foils);
    const pips = rank => rank==="A" ? 11 : Number(rank)||10;

    function price(p,item) {
      const base = definition(item.kind,item.key).price;
      const sale = item.discounted ? Math.min(base,Math.max(B.minDiscountPrice,Math.floor(base*B.discountRate))) : base;
      return item.kind==="blessing" && p.discount ? Math.min(sale,B.discountPrice) : sale;
    }
    function refreshPrice(p) {
      return (p.refreshes||0)<B.freeRefreshes ? 0 : B.refreshCost;
    }

    // 预览卡不是实体卡。只有确认加入的那一张才由 give 分配 ID 并触发获得效果。
    function packCards(s,def) {
      const pool = (def.suit?[def.suit]:B.suits).flatMap(suit=>
        (def.ranks||B.ranks).map(rank=>({rank,suit,pips:pips(rank)}))
      );
      return sample(s,pool,B.packChoices).map(c=>({
        ...c,foil:def.randomFoil?pick(s,foilNames()):null,temporary:false,source:def.name
      }));
    }
    function randomEffect(key) {
      const suit=B.packs[key]?.suit;
      if (suit) return {key,suit,name:"变为 "+suit};
      const {name,rank,foil,remove}=B.mods[key];
      return {key,name,...(remove?{remove}:rank?{rank}:{foil})};
    }
    // 改造对象只存 ID。删除卡牌后补齐缺失项，已锁定且仍有效的候选保留顺序。
    function updateTargets(s,p,item) {
      const ids = p.library.map(c=>c.id);
      const kept = (item.cardIds||[]).filter(id=>ids.includes(id)).slice(0,B.modChoices);
      const need = Math.min(B.modChoices,ids.length)-kept.length;
      item.cardIds = need>0 ? kept.concat(sample(s,ids.filter(id=>!kept.includes(id)),need)) : kept;
    }
    function makeOffer(s,p,kind,key) {
      const def = definition(kind,key);
      if (!def) throw new RangeError("无效商品");
      const item = {kind,key,sold:false,locked:false,discounted:s.rng()<B.discountChance};
      if (kind==="pack") item.cards=packCards(s,def);
      if (kind==="mod") {
        updateTargets(s,p,item);
        if (key==="random") item.effects=sample(s,B.randomPool.slice(),B.randomChoices).map(randomEffect);
      }
      return item;
    }
    function refill(s,p) {
      const shelf = Array.from({length:B.shopSize},(_,i)=>{
        const item=p.shop[i];
        if (!item?.locked || item.sold) return null;
        if (item.kind==="mod") updateTargets(s,p,item);
        return item;
      });
      // 3.0 近似值，待替换。首店若锁住超过两个祝福，优先保留锁定项，再将空位补为牌包。
      let packSlots = p.visits===1 ? 0 : B.packSlots-shelf.filter(x=>x?.kind==="pack").length;
      const pools={};
      for (const [kind,defs] of Object.entries({blessing:B.blessings,mod:B.mods,pack:B.packs})) {
        pools[kind]=Object.entries(defs).map(([key,d])=>[{kind,key},d.weight*B.categoryWeights[kind]]);
      }
      const availableBlessings=pools.blessing.filter(([{key}])=>B.suits.some(suit=>!grantError(p,key,suit)));
      for (let i=0;i<shelf.length;i++) {
        if (shelf[i]) continue;
        let entries;
        if (p.visits===1) entries=availableBlessings.length?availableBlessings:pools.blessing;
        else if (packSlots>0) { entries=pools.pack; packSlots--; }
        else entries=availableBlessings.concat(pools.mod);
        const positive=entries.filter(([,weight])=>weight>0);
        const pool=positive.length?positive:entries.map(([item])=>[item,1]);
        const fresh=pool.filter(([o])=>!shelf.some(x=>x?.kind===o.kind && x.key===o.key));
        const {kind,key}=weighted(s,fresh.length?fresh:pool);
        shelf[i]=makeOffer(s,p,kind,key);
      }
      p.shop=shelf;
    }
    function visit(s,p) {
      p.visits++;
      trigger(s,p,"AT SHOP VISIT");
      refill(s,p);
      log(s,"shop",`${p.name}第 ${p.visits} 次进店，余额 ${p.gold} 金块`);
    }
    const shopping=(s,id)=>s.phase==="shop" && actor(s)===id;
    function toggleLock(s,id,index) {
      if (!shopping(s,id) || !Number.isInteger(index)) return false;
      const p=s.players[id], item=p.shop[index];
      if (!item || item.sold) return false;
      item.locked=!item.locked;
      log(s,"shop",`${p.name}${item.locked?"锁定":"解锁"}${definition(item.kind,item.key).name}`);
      return true;
    }
    function refresh(s,id) {
      if (!shopping(s,id)) return false;
      const p=s.players[id], cost=refreshPrice(p);
      if (p.gold<cost || p.shop.every(item=>item.locked)) return false;
      p.gold-=cost;
      p.refreshes=(p.refreshes||0)+1;
      refill(s,p);
      log(s,"shop",p.name+(cost?`刷新商品，花费 ${cost} 金块`:"免费刷新商品"));
      return true;
    }
    function leaveShop(s,id) {
      if (!shopping(s,id)) return false;
      s.queue.shift();
      if (s.queue.length) visit(s,s.players[actor(s)]);
      else advanceRound(s);
      return true;
    }

    function modEffect(item,options) {
      if (item.key==="suit") return B.suits.includes(options.suit) ? {suit:options.suit} : null;
      if (item.key==="foil") return Object.hasOwn(B.foils,options.foil) ? {foil:options.foil} : null;
      const d = item.key==="random" ? item.effects?.find(e=>e.key===options.effect) : B.mods[item.key];
      if (!d) return null;
      if (d.remove) return {remove:true};
      if (d.rank) return {rank:d.rank};
      return d.suit?{suit:d.suit}:{foil:d.foil};
    }
    function invalidOption(p,item,o) {
      if (item.kind==="blessing") return grantError(p,item.key,o.suit);
      if (item.kind==="pack") return Number.isInteger(o.pick) && item.cards?.[o.pick] ? "" : "请选择一张牌";
      const card=p.library.find(c=>c.id===o.cardId);
      if (!card || !item.cardIds?.includes(o.cardId)) return "请选择候选牌";
      const effect=modEffect(item,o);
      if (!effect) return item.key==="suit"?"请选择花色":item.key==="foil"?"请选择附术":"请选择随机效果";
      if (effect.suit && effect.suit===card.suit) return "请选择不同的花色";
      if (effect.foil && effect.foil===card.foil) return "请选择不同的附术";
      if (effect.rank && effect.rank===card.rank && card.pips===pips(effect.rank)) return "请选择其他牌";
      return "";
    }
    function optionsFor(p,item) {
      let options;
      if (item.kind==="blessing") {
        options=B.blessings[item.key].suit ? B.suits.map(suit=>({suit})) : [{}];
      } else if (item.kind==="pack") {
        options=(item.cards||[]).map((_,pick)=>({pick}));
      } else {
        const choices=item.key==="suit"?B.suits.map(suit=>({suit})):
          item.key==="foil"?foilNames().map(foil=>({foil})):
          item.key==="random"?(item.effects||[]).map(e=>({effect:e.key})):[{}];
        options=(item.cardIds||[]).flatMap(cardId=>choices.map(o=>({cardId,...o})));
      }
      return options.filter(o=>!invalidOption(p,item,o));
    }
    function availability(s,id,index) {
      if (!shopping(s,id)) return "还未轮到你购买";
      const p=s.players[id], item=p.shop[index];
      if (!Number.isInteger(index) || !item || !definition(item.kind,item.key)) return "无效商品";
      if (item.sold) return "已售出";
      if (p.gold<price(p,item)) return "金块不足";
      return "";
    }
    function offerError(s,id,index) {
      const error=availability(s,id,index);
      if (error) return error;
      const p=s.players[id], item=p.shop[index];
      if (optionsFor(p,item).length) return "";
      return item.kind==="blessing" ? grantError(p,item.key,B.suits[0]) : "无可选目标";
    }
    function checkBuy(s,id,index,options={}) {
      return availability(s,id,index)||invalidOption(s.players[id],s.players[id].shop[index],options);
    }
    function describe(c) {
      const value=c.pips!==undefined && c.pips!==pips(c.rank) ? `(${c.pips}点)` : "";
      return `#${c.id} ${label(c)}${value}${B.foils[c.foil]||""}`;
    }
    function buy(s,id,index,options={}) {
      if (checkBuy(s,id,index,options)) return false;
      const p=s.players[id], item=p.shop[index], cost=price(p,item);
      const def=definition(item.kind,item.key);
      let detail="";
      p.gold-=cost;
      if (item.kind==="blessing") {
        if (!acquire(s,p,item.key,options.suit)) { p.gold+=cost; return false; }
        p.discount=false;
      } else if (item.kind==="pack") {
        const preview=item.cards[options.pick];
        const c=give(s,p,{...preview});
        detail=describe(c)+" 已入库，下轮生效";
      } else {
        const card=p.library.find(c=>c.id===options.cardId);
        const patch=modEffect(item,options);
        const before=describe(card);
        if (patch.remove) { erase(s,p,card); detail="删除 "+before; }
        else { edit(s,p,card,patch); detail=before+" → "+describe(card); }
      }
      item.sold=true;
      item.locked=false;
      log(s,"shop",`${p.name}花费 ${cost} 金块购买${def.name}${detail?"，"+detail:""}`);
      trigger(s,p,"ON PURCHASE",{item});
      for (const o of p.shop) if (!o.sold && o.kind==="mod") updateTargets(s,p,o);
      return true;
    }
    // AI 只读自己的余牌组成及其他座位公开信息，不预读下一张牌。
    const portrait=c=>["J","Q","K"].includes(c.rank);
    const numeric=c=>!portrait(c) && c.rank!=="A";
    const valueOf=c=>c.pips??pips(c.rank);
    const interference=c=>(c.source||"").includes("玫瑰回应");
    const available=(p,key)=>p.blessings.some(b=>b.key===key &&
      (b.used||0)<(B.blessings[key].limitPerRound??Infinity));
    const liveRivals=(s,p)=>s.players.filter(q=>q.id!==p.id && q.status!=="out" && q.status!=="bust" && q.hp>0);
    const cardsLeft=p=>p.rolling?p.deck.length:Math.max(0,Math.min(p.deck.length,p.handLimit-p.hand.length));
    const order=(s,p)=>(p.id-s.starter+s.players.length)%s.players.length;
    function expectedTotal(p) {
      let total=p.points+p.bonus;
      const d=B.blessings;
      if (has(p,"r23")) total+=Math.floor(p.hand.length/d.r23.step)*d.r23.extraBonus;
      if (has(p,"r26") && p.hand.length===p.handLimit) total+=d.r26.bonus;
      if (has(p,"r41") && p.hand.filter(portrait).length>=d.r41.min) total+=d.r41.bonus;
      if (has(p,"r46") && p.hand.length===3 && ["J","Q","K"].every(rank=>p.hand.some(c=>c.rank===rank)))
        total+=d.r46.score-p.points;
      if (has(p,"r54") && p.points===d.r54.value) total+=p.points*(d.r54.factor-1);
      if (has(p,"r73") && p.hand.length && B.suits.some(suit=>p.hand.every(c=>matches(c,suit)))) total+=d.r73.bonus;
      if (has(p,"r81")) total+=B.suits.filter(suit=>p.hand.some(c=>matches(c,suit))).length*d.r81.bonus;
      return total;
    }
    function aiThreshold(s,id) {
      const p=s.players[id], rules=CONFIG.ai, ai=B.ai;
      const profile=rules.profiles[id-1]||{offset:0,riskCutoff:null};
      const total=expectedTotal(p), risk=bustRisk(p,s);
      let goal=Math.round(rules[s.difficulty].threshold*p.limit/rules.referenceLimit)+profile.offset;
      goal-=Math.round((total-p.points)*ai.bonusWeight);
      if (available(p,"bond")) goal+=ai.shieldGoal;
      if (has(p,"bluff")) goal-=ai.bluffCaution;
      if (has(p,"goliath")) goal-=ai.goliathCaution;
      if (has(p,"grow")) goal+=ai.growGoal;
      if (available(p,"r47") && p.hand.every(portrait)) goal+=ai.growGoal;
      if (available(p,"r55") && p.points<=B.blessings.r55.max) goal+=ai.shieldGoal;
      if (has(p,"r33") && (p.goldLocked || p.gold>=B.blessings.r33.cost)) goal-=ai.handCaution;
      if (cardsLeft(p)===1 && risk>=ai.riskLimit) goal-=ai.handCaution;
      if (profile.riskCutoff!==null && risk>=profile.riskCutoff) goal+=rules.riskOffset;
      if (s.difficulty==="hard") {
        const rivals=liveRivals(s,p);
        const hard=rules.hard;
        const best=Math.max(0,...rivals.map(expectedTotal));
        const bestHp=Math.max(0,...rivals.map(q=>q.hp));
        if (total<best) {
          goal+=hard.chaseBonus;
          if (p.hp<=hard.criticalHp) goal+=hard.criticalBonus;
        } else if (total>best && p.hp-bestHp>=hard.hpLead) goal+=hard.protectOffset;
        // 尚在自己之后、未停牌且有上限优势的座位，仍有反超空间。
        const behind=rivals.filter(q=>order(s,q)>order(s,p) && q.status==="active" && q.choice!=="stand"
          && (q.rolling||q.hand.length<q.handLimit));
        if (behind.some(q=>q.limit+q.bonus>p.limit+p.bonus) && total<=best && risk<ai.riskLimit)
          goal+=ai.seatAdjustment;
        if (has(p,"r22") && total>=best && rivals.some(q=>q.status==="active" && q.choice!=="stand"))
          goal-=ai.interference;
        if (p.deck.some(interference) && risk>=ai.riskLimit) goal-=ai.handCaution;
        if ((has(p,"goliath") || has(p,"bluff")) && risk>=ai.safetyCutoff) goal=Math.min(goal,p.points);
      }
      return Math.max(1,Math.min(goal,p.limit));
    }
    function aiDecision(s,id) {
      const p=s.players[id];
      if (p.status!=="active" || !p.deck.length || (!p.rolling && p.hand.length>=p.handLimit)) return "stand";
      // 裁军会滚动手牌，一即为三会补回牌库。AI 已遍历一副牌后不再反复换同点牌。
      if (p.rolling && has(p,"r24") && p.drawn.length>=p.library.filter(c=>!c.temporary).length+p.handLimit) return "stand";
      return p.points>=aiThreshold(s,id)?"stand":"draw";
    }
    function profileFor(p) {
      const count=condition=>p.library.filter(condition).length;
      const size=Math.max(1,p.library.length);
      const groups=name=>p.blessings.filter(b=>B.blessings[b.key].group===name).length;
      const suitCount=suit=>count(c=>matches(c,suit));
      const suitFocus=suit=>p.blessings.filter(b=>{
        const d=B.blessings[b.key];
        return b.suit===suit || d.fixedSuit===suit || d.suits?.includes(suit);
      }).length;
      const suitWeight=suit=>suitCount(suit)/size*B.ai.suitWeight+suitFocus(suit)*B.ai.pairedWeight;
      return {
        size, suitCount, suitFocus, suitWeight,
        majority:Math.max(...B.suits.map(suitCount))/size,
        portraits:count(portrait)/size, sevens:count(c=>valueOf(c)===B.blessings.r53.value)/size,
        high:count(c=>numeric(c)&&valueOf(c)>=B.ai.highPips)/size,
        portraitFocus:groups("肖像"), sevenFocus:groups("全7"), suitBuild:groups("花色")
      };
    }

    // 困难档衡量新卡对已有构筑的帮助。改造比较同一张牌前后的价值差。
    function cardFit(p,c,a) {
      const ai=B.ai, points=valueOf(c);
      let score=(ai.highPips-(c.rank==="A"?1:points))*ai.lowPipWeight;
      if (portrait(c)) score+=a.portraitFocus*ai.pairedWeight;
      if (points===B.blessings.r53.value) score+=a.sevenFocus*ai.pairedWeight;
      if (numeric(c)) {
        if (has(p,"goliath")) score-=ai.nuisanceWeight;
        if (has(p,"r36") && points>=B.blessings.r36.min) score+=ai.synergyWeight;
        if (has(p,"r27") && !p.goldLocked && points<B.blessings.r27.threshold) score+=ai.synergyWeight;
        if (interference(c) && points>=ai.highPips) score-=ai.nuisanceWeight;
      }
      for (const suit of B.suits) {
        if (!matches(c,suit)) continue;
        score+=a.suitFocus(suit)*ai.pairedWeight;
        if (has(p,"r73") || has(p,"r75") || has(p,"r77")) score+=a.suitCount(suit)/a.size*ai.suitWeight;
      }
      if (c.foil) {
        score+=c.foil==="gold" && p.goldLocked ? 0 : ai.foilValue[c.foil]||0;
        if (c.foil==="wild" && a.suitBuild) score+=ai.foilWeight;
      }
      return score;
    }
    function blessingFit(s,p,key,suit,a) {
      const ai=B.ai, d=B.blessings[key];
      let score=0;
      if (d.group==="肖像") score+=a.portraits*ai.focusWeight+a.portraitFocus*ai.synergyWeight;
      if (d.group==="全7") score+=a.sevens*ai.focusWeight+a.sevenFocus*ai.synergyWeight;
      if (suit || d.fixedSuit) score+=a.suitWeight(suit||d.fixedSuit);
      if (d.suits) score+=p.library.filter(c=>d.suits.some(x=>matches(c,x))).length/a.size*ai.suitWeight;
      if (["r73","r75","r77"].includes(key)) score+=a.majority*ai.focusWeight;
      if (key==="r81") score+=(1-a.majority)*ai.suitWeight;
      if (key==="r56" && !a.sevens) score-=ai.economyPenalty;
      if (key==="r36") score+=a.high*ai.focusWeight;
      if (key==="goliath" && has(p,"r47")) score+=ai.synergyWeight;
      if (key==="mint" && p.visits<ai.earlyVisits) score+=ai.earlyMint;
      if ((key==="r95" && has(p,"r26")) || (key==="r26" && p.rolling)) score+=ai.focusWeight;
      if (key==="r99") score+=p.hp<=CONFIG.ai.hard.criticalHp ? ai.lateLock : -ai.economyPenalty;
      const rivals=s.players.filter(q=>q.id!==p.id && q.hp>0);
      if (key==="r34") {
        // 最大数字牌能稀释肖像、全七构筑，同时避免给夺城或同花构筑送收益。
        const card=p.library.filter(numeric).sort((x,y)=>valueOf(y)-valueOf(x))[0];
        if (card) {
          for (const q of rivals) {
            const helped=has(q,"r36") && valueOf(card)>=B.blessings.r36.min ||
              q.blessings.some(b=>b.suit && matches(card,b.suit)) ||
              (valueOf(card)===B.blessings.r53.value && q.blessings.some(b=>B.blessings[b.key].group==="全7"));
            if (helped) score-=ai.interference;
            else if (valueOf(card)>=ai.highPips || q.blessings.some(b=>B.blessings[b.key].group==="肖像"))
              score+=ai.interference;
          }
        }
      }
      if (key==="r22") {
        const beneficiaries=rivals.filter(q=>q.handLimit>=p.handLimit && q.baseLimit>=p.baseLimit).length;
        score-=beneficiaries*ai.interference;
        if (has(p,"r24") || has(p,"r27")) score+=ai.synergyWeight;
      }
      return score;
    }
    function preference({kind,key}) {
      const ai=B.ai;
      const prefs=kind==="blessing"?ai.preference:ai.preference[kind];
      return prefs?.[key]??ai.defaultPreference;
    }
    function optionValue(s,p,item,o,a) {
      const {key,kind}=item, ai=B.ai, d=definition(kind,key), hard=s.difficulty==="hard";
      let value=preference(item);
      if (kind==="blessing") {
        if (p.goldLocked && ["mint","r33","r94","r52"].includes(key)) return -Infinity;
        if (hard) value+=blessingFit(s,p,key,o.suit,a);
        else if (o.suit) value+=a.suitWeight(o.suit)*ai.packFit;
      } else if (kind==="pack") {
        if (hard && d.suit) value+=a.suitWeight(d.suit);
        if (hard && key==="portrait" && has(p,"goliath")) value+=ai.pairedWeight;
        if (hard && key==="foil" && a.suitBuild) value+=ai.foilWeight;
        value+=ai.packFit*cardFit(p,item.cards[o.pick],a);
        if (!p.library.length) value+=ai.focusWeight;
      } else {
        const card=p.library.find(c=>c.id===o.cardId), patch=modEffect(item,o);
        if ((p.goldLocked && patch.foil==="gold") || (patch.remove && p.library.length<=1)) return -Infinity;
        const after={...card,...patch};
        if (patch.rank) after.pips=pips(patch.rank);
        const benefit=(patch.remove?0:cardFit(p,after,a))-cardFit(p,card,a);
        value+=(hard?ai.changeFit:ai.packFit)*benefit;
      }
      if (hard && s.phase==="shop") value-=price(p,item)*ai.priceWeight;
      return value;
    }

    function plans(s,p,items) {
      const a=profileFor(p), results=[];
      items.forEach((item,index)=>{
        if (item.sold) return;
        const jobs=optionsFor(p,item).map(options=>({
          options,index,cost:s.phase==="draft"?0:price(p,item),value:optionValue(s,p,item,options,a)
        })).filter(j=>Number.isFinite(j.value));
        if (!jobs.length) return;
        const best=s.difficulty==="easy"?pick(s,jobs):jobs.reduce((a,b)=>b.value>a.value?b:a);
        // 普通档只用构筑适配度决定哪张牌或哪种改造，商品之间沿用固定偏好。
        if (s.difficulty==="normal") best.value=preference(item);
        results.push(best);
      });
      return results.sort((a,b)=>b.value-a.value);
    }

    function bestPlan(s,p,items) {
      const jobs=plans(s,p,items).filter(j=>j.cost<=p.gold);
      if (!jobs.length) return null;
      return s.difficulty==="easy"?pick(s,jobs):jobs[0];
    }
    function autoBuild(s) {
      const id=actor(s);
      if (id===null) return false;
      const p=s.players[id];
      if (s.phase==="rewind") return rewind(s,id,p.points>p.limit || discardScore(p)>p.points);
      if (s.phase==="draft") {
        const job=bestPlan(s,p,p.draft);
        return !!job && choose(s,id,job.index,job.options.suit);
      }
      const ai=B.ai, hard=s.difficulty==="hard";
      let rerolls=0, purchased=0;
      while (purchased<ai.purchases[s.difficulty]) {
        const job=bestPlan(s,p,p.shop);
        if (job) {
          if (!buy(s,id,job.index,job.options)) break;
          purchased++;
        } else if (hard && rerolls<ai.refreshes && p.gold>refreshPrice(p) && refresh(s,id)) {
          rerolls++;
        } else break;
      }
      if (hard) {
        const hold=p.goldLocked?null:plans(s,p,p.shop).find(j=>j.value>=ai.lockScore && j.cost>p.gold);
        p.shop.forEach((item,i)=>{
          if (!item.sold && !!item.locked!==(hold?.index===i)) toggleLock(s,id,i);
        });
      }
      return leaveShop(s,id);
    }
    return {visit,makeOffer,refreshPrice,offerError,price,checkBuy,buy,toggleLock,refresh,leaveShop,aiDecision,aiThreshold,autoBuild};
  }

  const store=registerStore({CONFIG,BUILD,log,pick,weighted,sample,actor,advanceRound,nextLimit,choose,
    grantError,acquire,rewind,discardScore,bustRisk,matches,has,label,give,edit,erase,trigger});
  // 仅序列化业务数据。恢复时重新注入钩子，按永久卡 ID 接回未抽牌，保持随机序列连续。
  function serialize(state) {
    const {rng,hooks,...data} = state;
    if (typeof rng.cursor!=="function") throw new Error("存档请使用固定种子或 makeRng 创建的随机源");
    return JSON.stringify({version:3,cursor:rng.cursor(),state:data});
  }
  function restore(text,options={}) {
    const {version,cursor,state} = JSON.parse(text);
    if (version!==3 || !Number.isInteger(cursor) || !state?.build || state.players?.length!==4 ||
      !["draft","shop","choosing","ready","rewind","settling","roundEnd","gameOver"].includes(state.phase))
      throw new Error("存档不完整或版本不兼容");
    state.rng = makeRng(state.seed,cursor);
    state.hooks = options.hooks ?? {};
    for (const p of state.players) {
      const cards = new Map(p.library.map(c=>[c.id,c]));
      p.deck = p.deck.map(c=>{
        if (!cards.has(c.id)) throw new Error("存档牌库不完整");
        return cards.get(c.id);
      });
    }
    return state;
  }

  // 回放只保存初始条件和成功的指令。AI 自行购物只算一条指令，避免重复消费随机数。
  const commands={choose,submit,reveal,rewind,settle,nextRound,buy:store.buy,toggleLock:store.toggleLock,
    refresh:store.refresh,leaveShop:store.leaveShop,autoBuild:store.autoBuild};
  function record(s){
    return copy({mode:s.mode,difficulty:s.difficulty,seed:s.seed,limit:s.limit,commands:s.commands});
  }
  function replay(tape,count=tape.commands.length){
    const s=createGame({mode:tape.mode,difficulty:tape.difficulty,seed:tape.seed,limit:tape.limit});
    for(const [action,...args] of tape.commands.slice(0,count)){
      if(!Object.hasOwn(commands,action)||!api[action](s,...args))throw Error("回放指令与规则不一致");
    }
    return s;
  }
  const api={CONFIG,BUILD,makeRng,createDeck,score,createGame,currentHuman,currentActor,order,actor,
    damageFor,goldFor,nextLimit,discardScore,bustRisk,makeCard,acquire,give,edit,erase,trigger,
    serialize,restore,record,replay,describe,effects,foils,...store};
  for(const [name,run] of Object.entries(commands)){
    api[name]=(s,...args)=>{
      const ok=run(s,...args);
      if(ok)s.commands.push(copy([name,...args]));
      return ok;
    };
  }
  if(node)module.exports=api;
  else root.RadishGame=api;
})(globalThis);
