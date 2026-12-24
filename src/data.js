/* 月兔奇牌社 · 牌包、改造、附术与祝福。
 * config.js 决定参数，本文件将名称、说明和行为挂到相同的对象上。
 * 不复制配置，运行时调整数值会同时更新规则和文案。 */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined" && module.exports;
  const {CONFIG, BUILD} = node ? require("./config.js") : root.MoonConfig;
  const effects = {};

  // 沿用配置表的键顺序，保持相同种子下的商品抽样结果。
  function bindCatalog(entries, definitions) {
    for (const [key, definition] of Object.entries(definitions)) {
      Object.assign(entries[key], definition);
    }
  }

  bindCatalog(BUILD.packs, {
    spade: {name:"黑桃牌包", suit:"♠", desc:"从黑桃牌中选择一张。"},
    heart: {name:"红心牌包", suit:"♥", desc:"从红心牌中选择一张。"},
    club: {name:"梅花牌包", suit:"♣", desc:"从梅花牌中选择一张。"},
    diamond: {name:"方片牌包", suit:"♦", desc:"从方片牌中选择一张。"},
    small: {name:"小牌包", ranks:["2","3","4","5","6"], desc:"从 2 至 6 的数字牌中选择一张。"},
    large: {name:"大牌包", ranks:["7","8","9","10"], desc:"从 7 至 10 的数字牌中选择一张。"},
    portrait: {name:"肖像牌包", ranks:["J","Q","K"], desc:"从 J、Q、K 中选择一张。"},
    foil: {name:"附术牌包", randomFoil:true, desc:"选择一张附有随机附术的牌。"}
  });

  bindCatalog(BUILD.mods, {
    suit: {name:"花色变化", desc:"指定一张牌，改变其花色。"},
    foil: {name:"附术变化", desc:"指定一张牌，设置或更换其附术。"},
    random: {name:"随机变化", desc:"指定一张牌，从随机列出的变化中选择一项。"},
    seven: {name:"变为 7 点", rank:"7", desc:"指定一张牌改为 7，保留花色与附术。"},
    ace: {name:"变为 A", rank:"A", desc:"指定一张牌改为 A，保留花色与附术。"},
    wild: {name:"赋予多彩", foil:"wild", desc:"指定一张牌，永久匹配所有花色。"},
    gold: {name:"赋予黄金", foil:"gold", desc:"指定一张牌，抽到时获得金块并消耗附术。"},
    rewind: {name:"赋予回溯", foil:"rewind", desc:"指定一张牌，以后每次抽到时可弃掉。"},
    kingdom: {name:"赋予王国", foil:"kingdom", desc:"指定一张牌，抽到时提高本轮上限并消耗附术。"},
    remove: {name:"删除卡牌", remove:true, desc:"选择一张牌，从私有牌库永久删除。"}
  });

  // 多彩在花色判定时生效。其余附术在抽牌时执行，回溯的选择由引擎依次处理。
  const foils = {
    wild: {
      name:"多彩", permanent:true, on:"matchSuit",
      apply: () => true
    },
    rewind: {
      name:"回溯", permanent:true, on:"draw",
      apply({result}) { result.rewind = true; }
    },
    kingdom: {
      name:"王国", permanent:false, on:"draw",
      apply({p}) { p.limit += BUILD.kingdomLimit; }
    },
    gold: {
      name:"黄金", permanent:false, on:"draw",
      apply({p, gain}) { gain(p, BUILD.goldFoil); }
    }
  };
  BUILD.foils = Object.fromEntries(Object.entries(foils).map(([key, d]) => [key, d.name]));

  function matches(card, suit) {
    const foil = foils[card.foil];
    return card.suit === suit || (foil?.on === "matchSuit" && foil.apply({card, suit}));
  }

  // card 是本次抽到的牌，可能是用于计算爆牌概率的副本。gain 复用引擎的金块限制。
  // 返回消耗前的附术和是否需要回溯操作。一次性附术同步从抽出牌与持久牌库中移除。
  function applyFoil({p, card, gain}) {
    const result = {drawFoil:card.foil, rewind:false};
    const foil = foils[card.foil];
    if (foil?.on !== "draw") return result;
    foil.apply({p, card, gain, result});
    if (!foil.permanent) {
      card.foil = null;
      const origin = p.library.find(c => c.id === card.id);
      if (origin) origin.foil = null;
    }
    return result;
  }

  // 时机从处理函数的键生成，避免文案与实际触发条件分开维护。
  // effects 可按键替换，非枚举的行为属性不会进入存档或干扰数值校验。
  function boon(key, meta, describe, handlers) {
    const d = BUILD.blessings[key];
    const timing = Object.keys(handlers).filter(k => k !== "scope").join(" · ");
    effects[key] = handlers;
    Object.assign(d, meta, {timing});
    Object.defineProperties(d, {
      desc: {enumerable:true, configurable:true, get() { return describe(this); }},
      effects: {configurable:true, get() { return effects[key]; }},
      scope: {configurable:true, get() { return effects[key].scope; }},
      occupiesSlot: {configurable:true, get() { return !this.extra; }}
    });
  }

  // 每个处理器只运行当前时机、当前目标的一次效果。引擎负责按获得时间调度、
  // 按作用域展开目标、重算点数、写触发链和扣除次数。返回 false 表示条件未满足。
  // 持久牌通过 edit 修改，手牌本轮增量只写快照。
  function registerBoons(B) {
    const draw="AT DRAW", tally="AT TALLY", start="AT ROUND START", visit="AT SHOP VISIT";
    const acquire="WHEN ACQUIRED", bust="ON BUST", gained="ON CARD GAINED", purchase="ON PURCHASE";
    const self = handlers => ({scope:"self",...handlers});
    const on = (timing,fn) => self({[timing]:fn});
    const eachVisit = fn => self({[acquire]:fn,[visit]:fn});
    const raise = x=>{ x.limit(x.t,x.d.limit,true); };
    const permanentBonus = x=>{ x.bonus(x.t,x.d.bonus,true); };
    const randomFoil = x=>x.pick(Object.keys(B.foils));
    const faces = ["J","Q","K"];
    const sameSuit = (x,cards)=>cards.length>0 && B.suits.some(suit=>cards.every(card=>x.matches(card,suit)));
    const isSeven = (x,card)=>x.numeric(card) && card.pips===x.d.value;
    const copies = (x,make)=>{ for(let i=0;i<x.d.count;i++) x.give(x.t,make()); };
    const reward = x=>{
      x.bonus(x.t,x.d.bonus);
      x.gold(x.t,x.d.gold);
    };
    function change(x,cards,patch) {
      if(!cards.length) return false;
      for(const card of x.sample(cards,x.d.count)) x.edit(x.t,card,patch());
    }
    const randomEnchant = x=>change(x,x.t.library,()=>({foil:x.d.foil}));
    const makeSeven = x=>change(x,x.t.library,()=>({rank:String(x.d.value)}));
    function rescue(x,value) {
      x.setScore(x.t,value);
      x.t.savedBust=true;
      x.note(`阻止爆牌，点数改为 ${value}`);
    }
    function suitPair(x) {
      if (!x.d.suits.some(suit=>x.matches(x.card,suit))) return false;
      x.limit(x.t,x.d.limit);
    }
    function suitChain(fn) {
      return self({
        [draw](x) {
          if(!x.matches(x.card,x.d.fixedSuit)) return false;
          x.bonus(x.t,x.d.bonus);
        },
        [tally](x) {
          if(x.t.hand.filter(card=>x.matches(card,x.d.fixedSuit)).length<x.d.min) return false;
          return fn(x);
        }
      });
    }
    function changePips(x,card,delta) {
      const base=x.t.library.find(c=>c.id===card.id) || card;
      x.edit(x.t,base,{pips:base.pips+delta});
    }

    // 基础与通用
    boon("capacity", {id:"BASE1", name:"容器扩张", group:"泛用"},
      d=>`永久上限 +${d.limit}。`,
      on(acquire,raise));

    boon("inflate", {id:"BASE2", name:"数值膨胀", group:"泛用"},
      d=>`每轮结算额外 +${d.bonus} 点，不受上限约束。`,
      self({
        [acquire]:permanentBonus,
        [tally](x){x.note(`额外 +${x.d.bonus} 点已计入本轮加分`);}
      }));

    boon("mint", {id:"BASE3", name:"金块增殖", group:"泛用"},
      d=>`每轮结算获得 ${d.gold} 金块。`,
      on(tally,x=>{x.gold(x.t,x.d.gold);}));

    boon("r21", {id:"R21", name:"众魂", group:"泛用"},
      d=>`手牌至少 ${d.min} 张，结算时给每张手牌赋随机附术。`,
      on(tally,x=>{
        if(x.t.hand.length<x.d.min) return false;
        for(const card of x.t.hand) x.edit(x.t,card,{foil:randomFoil(x)});
      }));

    boon("r22", {id:"R22", name:"忌惮", group:"泛用"},
      d=>`自己永久上限 ${d.limit}。每抽一张，所有人本轮上限 +${d.drawLimit}。`,
      {
        scope:{default:"self",[draw]:"all_players"},
        [acquire]:raise,
        [draw](x){x.limit(x.t,x.d.drawLimit);}
      });

    boon("r23", {id:"R23", name:"簇拥", group:"泛用"},
      d=>`额外 +${d.bonus} 点。结算时每 ${d.step} 张手牌再 +${d.extraBonus} 点、+${d.gold} 金块。`,
      self({
        [acquire]:permanentBonus,
        [tally](x){
          const n=Math.floor(x.t.hand.length/x.d.step);
          if(!n) return false;
          x.bonus(x.t,n*x.d.extraBonus);
          x.gold(x.t,n*x.d.gold);
        }
      }));

    boon("r24", {id:"R24", name:"一即为三", group:"泛用"},
      d=>`每抽一张，洗入 ${d.count} 张带随机附术的临时 ${d.rank}。`,
      on(draw,x=>copies(x,()=>({rank:x.d.rank,foil:randomFoil(x),temporary:true}))));

    boon("r25", {id:"R25", name:"双生子", group:"泛用"},
      d=>`抽到与手牌同点的牌，本轮额外 +${d.bonus} 点。否则本轮上限 +${d.limit}。`,
      on(draw,x=>{
        if (x.t.hand.some(c=>c.id!==x.card.id && c.pips===x.card.pips)) x.bonus(x.t,x.d.bonus);
        else x.limit(x.t,x.d.limit);
      }));

    boon("r26", {id:"R26", name:"末位之金", group:"泛用"},
      d=>`结算时手牌达到张数上限，本轮额外 +${d.bonus} 点。`,
      on(tally,x=>{
        if(x.t.hand.length<x.t.handLimit) return false;
        x.bonus(x.t,x.d.bonus);
      }));

    boon("r27", {id:"R27", name:"换血", group:"泛用"},
      d=>`抽到低于 ${d.threshold} 点的数字牌，+${d.gold} 金块。其余数字牌点数 ${d.delta}。`,
      on(draw,x=>{
        if(!x.numeric(x.card)) return false;
        if(x.card.pips<x.d.threshold) x.gold(x.t,x.d.gold);
        else changePips(x,x.card,x.d.delta);
      }));

    boon("r31", {id:"R31", name:"食腐者", group:"泛用"},
      d=>`获得及每次进店，永久上限 +${d.limit}，获得 ${d.count} 张带随机附术的 ${d.rank}。`,
      eachVisit(x=>{
        raise(x);
        copies(x,()=>({rank:x.d.rank,foil:randomFoil(x)}));
      }));

    boon("goliath", {id:"R32", name:"歌利亚", group:"泛用"},
      d=>`永久上限 +${d.limit}。抽到数字牌时该牌本轮 +${d.points} 点。`,
      self({
        [acquire]:raise,
        [draw](x){
          if(!x.numeric(x.card)) return false;
          x.card.pips+=x.d.points;
          x.note(`${x.label(x.card)} 本轮 +${x.d.points} 点`);
        }
      }));

    boon("r33", {id:"R33", name:"不义之财", group:"泛用"},
      d=>`每轮开始 +${d.gold} 金块，每次抽牌 −${d.cost} 金块。`,
      self({
        [start](x){x.gold(x.t,x.d.gold);},
        [draw](x){x.gold(x.t,-x.d.cost);}
      }));

    boon("r34", {id:"R34", name:"玫瑰回应", group:"花色"},
      d=>`永久上限 +${d.limit}。每轮开始向每位对手复制 ${d.count} 张自己的最大数字牌。`,
      {
        scope:{default:"self",[start]:"other_players"},
        [acquire]:raise,
        [start](x){
          // 同点取牌库原序的第一张，不根据未揭示的抽牌次序挑选。
          const largest=x.p.library.filter(x.numeric).reduce((a,c)=>!a||c.pips>a.pips?c:a,null);
          if(!largest) return false;
          const {rank,suit,foil,pips}=largest;
          copies(x,()=>({rank,suit,foil,pips,source:x.p.name+" · "+x.d.name}));
        }
      });

    boon("bluff", {id:"R35", name:"虚张声势", group:"泛用"},
      d=>`每轮开始上限 +${d.limit}，每次抽牌本轮上限 −${d.cost}。`,
      self({
        [start](x){x.limit(x.t,x.d.limit);},
        [draw](x){x.limit(x.t,-x.d.cost);}
      }));

    boon("r36", {id:"R36", name:"夺城", group:"泛用"},
      d=>`抽到至少 ${d.min} 点的数字牌，本轮上限 +${d.limit}。`,
      on(draw,x=>{
        if(!x.numeric(x.card)||x.card.pips<x.d.min) return false;
        x.limit(x.t,x.d.limit);
      }));

    boon("r37", {id:"R37", name:"复生", group:"泛用"},
      d=>`爆牌时恢复 ${d.hp} 萝卜点，永久上限 +${d.limit}，+${d.gold} 金块。每轮 ${d.limitPerRound} 次。`,
      on(bust,x=>{
        x.hp(x.t,x.d.hp);
        raise(x);
        x.gold(x.t,x.d.gold);
      }));

    // 肖像与暴君
    boon("r41", {id:"R41", name:"联姻", group:"肖像"},
      d=>`结算有 ${d.min} 张以上肖像牌，额外 +${d.bonus} 点、+${d.gold} 金块。否则随机将 ${d.count} 张变为肖像牌。`,
      on(tally,x=>{
        if(x.t.hand.filter(x.portrait).length>=x.d.min) return reward(x);
        return change(x,x.t.library,()=>({rank:x.pick(faces)}));
      }));

    boon("r42", {id:"R42", name:"授勋", group:"肖像"},
      d=>`获得时移除 ${d.count} 张非肖像牌。轮初若牌库全为肖像牌，每张额外 +${d.bonus} 点。`,
      self({
        [acquire](x){
          const toRemove=x.t.library.filter(c=>!x.portrait(c));
          if(!toRemove.length) return false;
          for(const c of x.sample(toRemove,x.d.count)) x.erase(x.t,c);
        },
        [start](x){
          if(!x.t.library.length||!x.t.library.every(x.portrait)) return false;
          x.bonus(x.t,x.t.library.length*x.d.bonus);
        }
      }));

    boon("r43", {id:"R43", name:"众王之礼", group:"肖像"},
      d=>`获得 ${d.count} 张带随机附术的肖像牌。结算时手中每张肖像牌 +${d.gold} 金块。`,
      self({
        [acquire]:x=>copies(x,()=>({rank:x.pick(faces),foil:randomFoil(x)})),
        [tally](x){
          const count=x.t.hand.filter(x.portrait).length;
          if(!count) return false;
          x.gold(x.t,count*x.d.gold);
        }
      }));

    boon("r44", {id:"R44", name:"暴君", group:"泛用"},
      d=>`爆牌超限至少 ${d.min} 点时，本轮上限 +${d.limit}。每轮 ${d.limitPerRound} 次。`,
      on(bust,x=>{
        if(x.t.points-x.t.limit<x.d.min) return false;
        x.limit(x.t,x.d.limit);
      }));

    boon("r45", {id:"R45", name:"传承", group:"肖像"},
      d=>`连续抽到肖像牌，本轮额外 +${d.bonus} 点。后张无附术时赋予黄金。`,
      on(draw,x=>{
        if(!x.previous||!x.portrait(x.previous)||!x.portrait(x.card)) return false;
        x.bonus(x.t,x.d.bonus);
        if(!x.card.foil) x.edit(x.t,x.card,{foil:x.d.foil});
      }));

    boon("r46", {id:"R46", name:"三位魔王", group:"肖像"},
      d=>`结算恰有 J、Q、K 各一张且无其他牌，改为 ${d.score} 点并恢复 ${d.hp} 萝卜点。`,
      on(tally,x=>{
        if(x.t.hand.length!==faces.length || !faces.every(rank=>x.t.hand.some(c=>c.rank===rank))) return false;
        x.setScore(x.t,x.d.score);
        x.hp(x.t,x.d.hp);
      }));

    boon("r47", {id:"R47", name:"列王", group:"肖像"},
      d=>`抽后手牌全是肖像牌，本轮上限 +${d.limit}、+${d.gold} 金块。每轮 ${d.limitPerRound} 次。`,
      on(draw,x=>{
        if(!x.t.hand.length || !x.t.hand.every(x.portrait)) return false;
        x.limit(x.t,x.d.limit);
        x.gold(x.t,x.d.gold);
      }));

    // 全 7
    boon("r51", {id:"R51", name:"7的执着", group:"全7"},
      d=>`结算有 ${d.value}，随机给 ${d.count} 张牌赋回溯。进店随机将 ${d.count} 张牌变为 ${d.value}。`,
      self({
        [tally](x){
          if(!x.t.hand.some(c=>isSeven(x,c))) return false;
          return randomEnchant(x);
        },
        [visit]:makeSeven
      }));

    boon("r52", {id:"R52", name:"7的赠物", group:"全7"},
      d=>`结算有 ${d.value}，+${d.gold} 金块。有至少 ${d.min} 张时给手中所有 ${d.value} 赋黄金。`,
      on(tally,x=>{
        const hits=x.t.hand.filter(c=>isSeven(x,c));
        if(!hits.length) return false;
        x.gold(x.t,x.d.gold);
        if(hits.length>=x.d.min) for(const card of hits) x.edit(x.t,card,{foil:x.d.foil});
      }));

    boon("r53", {id:"R53", name:"7的引力", group:"全7"},
      d=>`获得及每次进店，低于 ${d.value} 的数字牌 +${d.delta} 点，高于 ${d.value} 的 −${d.delta} 点。`,
      eachVisit(x=>{
        const moving=x.t.library.filter(c=>x.numeric(c) && c.pips!==x.d.value);
        if(!moving.length) return false;
        for(const card of moving) {
          const diff=x.d.value-card.pips;
          changePips(x,card,Math.sign(diff)*Math.min(Math.abs(diff),x.d.delta));
        }
      }));

    boon("r54", {id:"R54", name:"7的解放", group:"全7"},
      d=>`结算恰好 ${d.value} 点时，分数乘 ${d.factor}，+${d.gold} 金块。`,
      on(tally,x=>{
        if(x.t.points!==x.d.value) return false;
        x.setScore(x.t,x.t.points*x.d.factor);
        x.gold(x.t,x.d.gold);
      }));

    boon("r55", {id:"R55", name:"7的挽歌", group:"全7"},
      d=>`爆牌且不超 ${d.max} 点，阻止爆牌并设为 ${d.score} 点。随机将 ${d.count} 张牌变为 ${d.value}，每轮 ${d.limitPerRound} 次。`,
      on(bust,x=>{
        if(x.t.points>x.d.max) return false;
        rescue(x,x.d.score);
        makeSeven(x);
      }));

    boon("r56", {id:"R56", name:"7的膨胀", group:"全7"},
      d=>`手牌全为 ${d.value} 时，获得 ${d.count} 张带随机附术的 ${d.value}。否则删除牌库中不是 ${d.value} 点的牌。`,
      on(tally,x=>{
        if(x.t.hand.length && x.t.hand.every(c=>isSeven(x,c))){
          copies(x,()=>({rank:String(x.d.value),foil:randomFoil(x)}));
        } else {
          const toRemove=x.t.library.filter(c=>!isSeven(x,c));
          if(!toRemove.length) return false;
          for(const card of toRemove) x.erase(x.t,card);
        }
      }));

    // 花色
    boon("transform", {id:"R71", name:"变形", group:"花色", suit:true},
      d=>`获得及每次进店，随机将 ${d.count} 张牌改为选定花色，永久上限 +${d.limit}。`,
      eachVisit(x=>{
        const targets=x.t.library.filter(c=>c.suit!==x.b.suit);
        change(x,targets,()=>({suit:x.b.suit}));
        raise(x);
      }));

    boon("r72", {id:"R72", name:"汇聚", group:"花色", suit:true},
      d=>`每获得一张选定花色的牌，永久上限 +${d.limit}、+${d.gold} 金块。`,
      on(gained,x=>{
        if(!x.matches(x.card,x.b.suit)) return false;
        raise(x);
        x.gold(x.t,x.d.gold);
      }));

    boon("r73", {id:"R73", name:"集群", group:"花色"},
      d=>`结算时手牌同花，额外 +${d.bonus} 点、+${d.gold} 金块。`,
      on(tally,x=>{
        if(!sameSuit(x,x.t.hand)) return false;
        reward(x);
      }));

    boon("grow", {id:"R74", name:"壮大", group:"花色", suit:true},
      d=>`抽到选定花色，本轮上限 +${d.limit}、+${d.gold} 金块。`,
      on(draw,x=>{
        if(!x.matches(x.card,x.b.suit)) return false;
        x.limit(x.t,x.d.limit);
        x.gold(x.t,x.d.gold);
      }));

    boon("r75", {id:"R75", name:"同化", group:"花色"},
      d=>`轮初牌库同花，本轮额外 +${d.bonus} 点。`,
      on(start,x=>{
        if(!sameSuit(x,x.t.library)) return false;
        x.bonus(x.t,x.d.bonus);
      }));

    boon("r76", {id:"R76", name:"分支", group:"花色", suit:true},
      d=>`轮初牌库中每有 ${d.step} 张选定花色，本轮上限 +${d.limit}、额外 +${d.bonus} 点。`,
      on(start,x=>{
        const count=Math.floor(x.t.library.filter(c=>x.matches(c,x.b.suit)).length/x.d.step);
        if(!count) return false;
        x.limit(x.t,count*x.d.limit);
        x.bonus(x.t,count*x.d.bonus);
      }));

    boon("r77", {id:"R77", name:"积累", group:"花色"},
      d=>`连续抽到同花色牌，本轮额外 +${d.bonus} 点、+${d.gold} 金块。`,
      on(draw,x=>{
        if(!x.previous || !sameSuit(x,[x.previous,x.card])) return false;
        reward(x);
      }));

    boon("r81", {id:"R81", name:"花车游行", group:"花色"},
      d=>`结算时手牌每种花色额外 +${d.bonus} 点。每次进店随机给 ${d.count} 张牌赋多彩。`,
      self({
        [tally](x){
          const count=B.suits.filter(suit=>x.t.hand.some(c=>x.matches(c,suit))).length;
          if(!count) return false;
          x.bonus(x.t,count*x.d.bonus);
        },
        [visit]:randomEnchant
      }));

    boon("r82", {id:"R82", name:"绯色之形", group:"花色"},
      d=>`抽到 ${d.suits.join(" 或 ")}，本轮上限 +${d.limit}。`,
      on(draw,suitPair));

    boon("r83", {id:"R83", name:"黑色幽默", group:"花色"},
      d=>`抽到 ${d.suits.join(" 或 ")}，本轮上限 +${d.limit}。`,
      on(draw,suitPair));

    boon("r84", {id:"R84", name:"昭示赤诚", group:"花色"},
      d=>`抽到 ${d.fixedSuit} 额外 +${d.bonus} 点。结算至少 ${d.min} 张 ${d.fixedSuit}，随机给 ${d.count} 张牌赋多彩。`,
      suitChain(randomEnchant));

    boon("r85", {id:"R85", name:"哀悼", group:"花色"},
      d=>`抽到 ${d.fixedSuit} 额外 +${d.bonus} 点。结算至少 ${d.min} 张 ${d.fixedSuit}，随机 ${d.count} 张数字牌点数 ${d.delta}。`,
      suitChain(x=>{
        const targets=x.t.library.filter(x.numeric);
        if(!targets.length) return false;
        for(const card of x.sample(targets,x.d.count)) changePips(x,card,x.d.delta);
      }));

    boon("r86", {id:"R86", name:"规则", group:"花色"},
      d=>`抽到 ${d.fixedSuit} 额外 +${d.bonus} 点。结算至少 ${d.min} 张 ${d.fixedSuit}，永久上限 +${d.limit}。`,
      suitChain(raise));

    boon("r87", {id:"R87", name:"奔放", group:"花色"},
      d=>`抽到 ${d.fixedSuit} 额外 +${d.bonus} 点。结算至少 ${d.min} 张 ${d.fixedSuit}，获得 ${d.count} 张多彩 ${d.rank}。`,
      suitChain(x=>copies(x,()=>({rank:x.d.rank,foil:x.d.foil}))));

    // 永续支票与附加祝福
    boon("r94", {id:"R94", name:"永续支票", group:"泛用"},
      d=>`获得及每次进店，随机给 ${d.count} 张牌赋黄金。`,
      eachVisit(randomEnchant));

    boon("r95", {id:"R95", name:"裁军", group:"附加", extra:true},
      d=>`手牌仅保留最新的 ${d.handLimit} 张，抽满后继续抽牌会丢弃最早的一张。`,
      on(acquire,x=>{
        x.t.handLimit=x.d.handLimit;
        x.t.rolling=true;
        x.note(`手牌保留最近 ${x.d.handLimit} 张`);
      }));

    boon("bond", {id:"R96", name:"命结", group:"附加", extra:true, countAt:bust},
      d=>`永久上限 +${d.limit}。爆牌时保留超出上限的点数，每轮 ${d.limitPerRound} 次。`,
      self({
        [acquire]:raise,
        [bust](x){rescue(x,x.t.points-x.t.limit);}
      }));

    boon("r98", {id:"R98", name:"消费主义", group:"附加", extra:true},
      d=>`每次购买商品有 ${d.probability*100}% 概率永久额外 +${d.bonus} 点。`,
      on(purchase,x=>{
        if(x.random()>=x.d.probability){
          x.note("本次购买未获得额外点数");
          return;
        }
        permanentBonus(x);
      }));

    boon("r99", {id:"R99", name:"孤注一掷", group:"附加", extra:true},
      d=>`永久上限 +${d.limit}，额外 +${d.bonus} 点，之后不能获得金块。`,
      on(acquire,x=>{
        raise(x);
        permanentBonus(x);
        x.t.goldLocked=true;
        x.note("此后无法获得金块");
      }));
  }

  registerBoons(BUILD);
  const data = {CONFIG, BUILD, effects, foils, applyFoil, matches};
  if (node) module.exports = data;
  else root.MoonData = data;
})(globalThis);
