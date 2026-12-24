/* 月兔奇牌社 · 规则自测
 * 浏览器调用 SelfTest.run()，或在仓库根目录运行 node tests/selftest.js。
 * 每项使用新建的独立牌局。指定牌面、货架和临时配置仅用于测试，不接触玩家存档。
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const G = node ? require('../src/engine.js') : root.RadishGame;
  const B = G.BUILD;

  function check(value, message) {
    if (!value) throw new Error(message);
  }

  function equal(actual, expected, label) {
    const a = JSON.stringify(actual), b = JSON.stringify(expected);
    if (a === b) return;
    const brief = v => v?.length > 120 ? v.slice(0, 120) + '…' : String(v);
    throw new Error(label + '，预期 ' + brief(b) + '，得到 ' + brief(a));
  }

  // 两个入口共用同一个执行顺序和结果数组，单项失败后继续检查其余规则。
  function run() {
    const results = [];
    function test(name, execute) {
      try {
        execute();
        results.push({ name, ok: true });
      } catch (error) {
        results.push({ name, ok: false, error: error?.message || String(error) });
      }
    }

    testTable(test);
    testBuilds(test);
    testEffectsAndReplay(test);
    return results;
  }

  // 基础牌局、座位顺序、计分、胜负和抽停策略。
  function testTable(test) {
    // 牌桌回归统一选择仅影响金块的祝福，轮间不购买，排除其他构筑效果。
    function game(options) {
      const s = G.createGame({ mode: 'hotseat', seed: '自测', ...options });
      for (const id of G.order(s)) {
        const p = s.players[id];
        p.draft[0] = { kind: 'blessing', key: 'mint' };
        check(G.choose(s, p.id, 0), '初选失败');
      }
      return s;
    }
    function continueMatch(s) {
      check(G.nextRound(s), '未能进入商店');
      for (const id of G.order(s)) check(G.leaveShop(s, id), '轮间离店失败');
      equal(s.phase, 'choosing', '未能进入下一轮');
    }
    const cards = (...ranks) => ranks.map((rank, i) => ({ rank, suit: '♠♥♦♣'[i % 4], pips: rank === 'A' ? 11 : Number(rank) || 10 }));
    const key = card => card.suit + card.rank;
    const decks = s => s.players.map(p => p.deck.map(key));
    const ring = s => s.players.map((_, i) => (s.starter + i) % s.players.length);
    const active = s => ring(s).map(i => s.players[i]).filter(p => p.status === 'active');

    // 指定每人将抽到的牌。仍从同一副牌取出，保留未抽的个人牌库。
    function arrange(s, hands) {
      const pool = G.createDeck();
      const stacks = hands.map(hand => hand.map(rank => {
        const index = pool.findIndex(c => c.rank === rank);
        check(index >= 0, '牌例无效，缺少 ' + rank);
        return pool.splice(index, 1)[0];
      }));
      for (const p of active(s)) {
        const top = stacks[p.id];
        const order = pool.splice(0, G.CONFIG.deckSize - top.length).concat(top.reverse());
        order.forEach(({ rank, suit }, i) => G.edit(s, p, p.deck[i], { rank, suit }));
      }
    }

    function turn(s, choose) {
      for (const p of active(s)) {
        equal(G.currentActor(s), p.id, '标识位开始顺时针决策');
        equal(G.currentHuman(s), p.human ? p.id : null, '轮到的座位');
        check(G.submit(s, p.id, choose(p)), '无法提交座位 ' + p.id);
      }
      equal(s.phase, 'ready', '全员完成决定');
      check(G.reveal(s), '无法开牌');
    }

    function playHands(s, hands) {
      arrange(s, hands);
      for (let n = 0; n <= G.CONFIG.deckSize && s.phase === 'choosing'; n++) {
        turn(s, p => p.hand.length < hands[p.id].length ? 'draw' : 'stand');
      }
      equal(s.phase, 'settling', '全员停牌');
    }

    function playMatch(mode, difficulty, seed) {
      const s = game({ mode, difficulty, seed });
      let lastDeal;
      for (let round = 1; round <= 60; round++) {
        equal(s.round, round, '轮次');
        equal(s.turn, 1, '每轮从首回合开始');
        const deal = JSON.stringify(decks(s));
        check(lastDeal !== deal, '新一轮没有重新发牌');
        lastDeal = deal;
        for (const p of s.players) {
          if (p.hp === 0) equal(p.status, 'out', '淘汰不复活');
          else equal([p.status, p.deck.length, p.hand.length, p.points],
            ['active', G.CONFIG.deckSize, 0, 0], '重置牌库、手牌和点数');
        }
        for (let n = 0; n <= G.CONFIG.deckSize && s.phase === 'choosing'; n++) {
          turn(s, p => {
            if (mode === 'training' && p.id !== 0) return G.aiDecision(s, p.id);
            equal(G.currentHuman(s), p.id, '本次操作的人类玩家');
            return p.points < 15 + p.id ? 'draw' : 'stand';
          });
        }
        check(G.settle(s), '多轮对局结算失败');
        if (s.phase === 'gameOver') {
          check(round > 1 && s.winners.length > 0, '应有多轮对决和最终胜者');
          equal(s.finalRanks.map(r => r.id).sort(), [0, 1, 2, 3], '最终名次包含全部座位');
          equal(s.finalRanks.filter(r => r.rank === 1).map(r => r.id).sort(),
            s.winners.slice().sort(), '最终第一名与胜者一致');
          check(!G.nextRound(s), '终局不可继续发牌');
          return;
        }
        continueMatch(s);
      }
      throw new Error('固定种子对局在 60 轮内未结束');
    }

    test('面值、肖像牌和多张 A 逐张降级', () => {
      for (let n = 2; n <= 10; n++) equal(G.score(cards(String(n))), n, '数字牌');
      for (const rank of ['J', 'Q', 'K']) equal(G.score(cards(rank)), 10, '肖像牌');
      equal(G.score(cards('A', 'K')), 21, 'A 作 11');
      equal(G.score(cards('A', 'K', '3')), 14, 'A 改作 1');
      equal(G.score(cards('A', 'A', 'A', '8')), 21, '保留一张 11');
      equal(G.score(cards('A', 'A', 'A', '9')), 12, '全部改作 1');
      equal(G.score(cards('A', 'A', 'A', '9', 'K')), 22, '降级后仍爆牌');
      equal(G.score(cards('A', 'A', 'A'), 23), 23, '上限变化时可保留两张 11');
    });

    test('一副 52 张牌分成四个私有牌库', () => {
      const deck = G.createDeck(), all = new Set(deck.map(key));
      equal([deck.length, all.size], [52, 52], '完整无重复');
      for (const suit of '♠♥♦♣') {
        for (const rank of 'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ')) {
          check(all.has(suit + rank), '少牌 ' + suit + rank);
        }
      }
      const s = game(), dealt = decks(s).flat();
      equal(s.players.map(p => [p.hp, p.deck.length]), Array(4).fill([10, 10]), '起始配置');
      equal(new Set(dealt).size, 40, '个人牌库互不重复');
      check(dealt.every(c => all.has(c)), '个人牌库含无效牌');
    });

    test('固定种子和外部随机源可复现发牌', () => {
      equal(decks(game()), decks(game()), '固定种子');
      const a = game({ seed: '甲', rng: G.makeRng('注入') });
      const b = game({ seed: '乙', rng: G.makeRng('注入') });
      equal(decks(a), decks(b), '使用外部随机源');
      check(JSON.stringify(decks(a)) !== JSON.stringify(decks(game())), '不同种子应改变发牌');
    });

    test('热座按序提交，全员决定后统一开牌', () => {
      const s = game(), before = decks(s);
      const [first, ...rest] = ring(s);
      check(!G.submit(s, rest[0], 'draw'), '禁止抢先提交');
      check(G.submit(s, first, 'stand'), '首个座位提交失败');
      check(!G.submit(s, first, 'draw') && !G.reveal(s), '禁止改选或提前开牌');
      for (const id of rest) check(G.submit(s, id, 'draw'), '提交失败');
      equal(decks(s), before, '开牌前不移走牌');
      check(s.players.every(p => !p.hand.length && !p.points), '开牌前提前计点');
      check(G.reveal(s), '开牌失败');
      for (const id of rest) equal(s.players[id].hand.map(key), before[id].slice(-1), '私有抽牌');
      equal([s.turn, G.currentHuman(s), s.players[first].status], [2, rest[0], 'stood'], '跳过停牌者');
      check(!G.submit(s, first, 'draw') && !G.reveal(s), '禁止停后再抽或重复开牌');
    });

    test('超过 21 点自动停牌，爆牌者同列末位', () => {
      const s = game();
      arrange(s, [['K', 'Q', '2'], ['J', '10', '5'], ['4', '5', '6'], ['7', '8', '3']]);
      for (let n = 0; n < 3; n++) turn(s, () => 'draw');
      equal(s.players.slice(0, 2).map(p => p.status), ['bust', 'bust'], '爆牌状态');
      check(!G.submit(s, 0, 'draw'), '爆牌者不能再抽');
      turn(s, () => 'stand');
      G.settle(s);
      const busted = s.lastResults.filter(r => r.bust);
      check(busted.length === 2 && busted.every(r => r.rank === 4 && r.loss > 0), '爆牌应同列末位并扣点');
      equal(s.lastResults[0].id, 3, '合法最高点获胜');
    });

    test('并列第一免扣，后续名次按轮次扣点', () => {
      const s = game();
      for (let round = 1; round <= 2; round++) {
        playHands(s, [['A', 'K'], ['A', 'Q'], ['10', '9'], ['8', '4']]);
        G.settle(s);
        equal(s.lastResults.map(r => r.rank), [1, 1, 3, 4], '并列跳名次');
        const table = G.CONFIG.damage, base = table.baseByRound[round - 1];
        equal(s.lastResults.map(r => r.loss), [0, 0, base + table.rankOffset[2], base + table.rankOffset[3]], '扣点');
        equal(s.players.slice(0, 2).map(p => p.hp), [10, 10], '并列第一保留生命');
        if (round === 1) continueMatch(s);
      }
    });

    test('十张牌抽空自动停牌', () => {
      const s = game();
      arrange(s, [['A', 'A', 'A', 'A', '2', '2', '2', '2', '3', '3'], [], [], []]);
      for (let n = 0; n < 10; n++) turn(s, p => p.id === 0 ? 'draw' : 'stand');
      const p = s.players[0];
      equal([p.hand.length, p.deck.length, p.points, p.status, s.phase],
        [10, 0, 18, 'stood', 'settling'], '抽空即停');
    });

    test('起始标识顺延，结算钩子跳过淘汰者', () => {
      const before = [], payout = [];
      const s = game({ hooks: {
        beforeScore: (_, p) => before.push(p.id),
        payout: (_, r) => payout.push(r.id)
      } });
      const [a, b, c, d] = ring(s);
      s.players[b].hp = 1;
      const hands = [];
      for (const [i, rank] of [[a, 'K'], [b, '2'], [c, '4'], [d, '6']]) hands[i] = [rank];
      playHands(s, hands);
      G.settle(s);
      equal(before, [a, b, c, d], '首轮优先顺序');
      equal(payout, [a, d, c, b], '排名发放钩子');
      equal(s.players[b].status, 'out', '归零淘汰');
      before.length = payout.length = 0;
      continueMatch(s);
      equal(s.starter, c, '起始标识跳过淘汰者');
      playHands(s, hands);
      G.settle(s);
      equal(before, [c, d, a], '按标识顺序处理');
      equal(payout, [a, d, c], '淘汰者不参与后续结算');
    });

    test('萝卜点归零淘汰，唯一存活者胜出', () => {
      const s = game();
      for (const p of s.players) p.hp = 1;
      playHands(s, [['9'], ['J'], ['2'], ['7']]);
      G.settle(s);
      equal(s.players.map(p => p.hp), [0, 1, 0, 0], '扣点下限');
      equal([s.phase, s.winners], ['gameOver', [1]], '最后存活者');
    });

    test('全员爆牌同时归零并列获胜', () => {
      const s = game();
      for (const p of s.players) p.hp = 1;
      playHands(s, ['2', '3', '4', '5'].map(rank => ['K', 'Q', rank]));
      G.settle(s);
      check(s.players.every(p => p.hp === 0), '全爆时仍需扣点');
      equal([s.phase, s.winners.slice().sort()], ['gameOver', [0, 1, 2, 3]], '同归零并列');
      check(s.finalRanks.length === 4 && s.finalRanks.every(r => r.rank === 1), '最终并列名次');
    });

    test('三档 AI 和同档个体的实际抽停差异', () => {
      const stops = ['easy', 'normal', 'hard'].map(difficulty => {
        const values = [1, 2, 3].map(id => {
          const s = game({ mode: 'training', difficulty });
          const p = s.players[id];
          for (let points = 12; points <= 20; points++) {
            p.points = points;
            p.hand = cards('10', String(points - 10));
            if (G.aiDecision(s, id) === 'stand') return points;
          }
          throw new Error(difficulty + ' 未到停牌阈值');
        });
        check(new Set(values).size > 1, difficulty + ' 个体抽停完全相同');
        return values[1];
      });
      check(stops[0] < stops[1] && stops[1] < stops[2], '三档停牌点数应递增，实际为 ' + stops.join('、'));
    });

    test('困难 AI 结合对手点数、萝卜点与爆牌风险', () => {
      const s = game({ mode: 'training', difficulty: 'hard' });
      function setHand(id, ...ranks) {
        const p = s.players[id];
        p.hand = cards(...ranks);
        p.points = G.score(p.hand);
      }
      setHand(2, '10', '8');
      equal(G.aiDecision(s, 2), 'stand', '18 点领先时停牌');
      setHand(0, 'K', 'Q');
      equal(G.aiDecision(s, 2), 'draw', '对手有 20 点时追分');
      setHand(2, '10', '9');
      equal(G.aiDecision(s, 2), 'stand', '正常血量达到追分阈值');
      s.players[2].hp = G.CONFIG.ai.hard.criticalHp;
      equal(G.aiDecision(s, 2), 'draw', '低血量且落后时继续追分');
      setHand(0);
      setHand(2);
      // 所有剩余牌在硬 16 时都会爆牌，在有 A 可降级时都安全。
      s.players[1].deck = cards('6', '7', '8', '9', '10', 'J', 'Q', 'K');
      setHand(1, '10', '6');
      equal(G.aiDecision(s, 1), 'stand', '16 点且爆牌风险高时停牌');
      setHand(1, 'A', '5');
      equal(G.aiDecision(s, 1), 'draw', '同为 16 点，有 A 可降级时抽牌');
    });

    test('热座四人多轮重发牌并决出胜者', () => playMatch('hotseat', 'normal', '四人'));
    test('训练三档均可自动完成多轮对局', () => {
      for (const level of ['easy', 'normal', 'hard']) playMatch('training', level, level);
    });
  }

  // 牌库构筑、祝福、商店、附术、概率与存档。
  function testBuilds(test) {
    const create = options => G.createGame({ build: true, mode: 'hotseat', seed: '四方牌局', ...options });
    const item = (kind, key) => ({ kind, key, locked: false, sold: false });
    const ids = cards => cards.map(c => c.id).sort((a, b) => a - b);

    function start(keys = [], options = {}) {
      const s = create(options);
      for (const id of G.order(s)) {
        const p = s.players[id];
        const key = keys[p.id] || 'mint';
        p.draft[0] = item('blessing', key);
        check(G.choose(s, p.id, 0, B.blessings[key].suit ? B.suits[p.id] : undefined), '初始祝福 ' + key);
      }
      equal(s.phase, 'choosing', '选择完毕进入首轮');
      return s;
    }

    // 保留原卡 ID 和持久牌库中的同一张牌，依次指定从牌顶抽到的牌。
    function stack(p, ...draws) {
      draws.forEach(([rank, suit = '♠', foil = null], i) => {
        Object.assign(p.deck[p.deck.length - 1 - i], { rank: String(rank), suit, foil, pips: rank === 'A' ? 11 : Number(rank) || 10 });
      });
    }
    function turn(s, ...drawing) {
      for (const id of G.order(s)) {
        const p = s.players[id];
        if (p.status !== 'active') continue;
        check(G.submit(s, p.id, drawing.includes(p.id) ? 'draw' : 'stand'), '提交座位 ' + p.id);
      }
      equal(s.phase, 'ready', '等待统一开牌');
      check(G.reveal(s), '开牌失败');
    }
    function settle(s) {
      if (s.phase === 'choosing') turn(s);
      equal(s.phase, 'settling', '应等待结算');
      check(G.settle(s), '本轮无法结算');
    }
    function visit(s, owner = 0) {
      settle(s);
      check(G.nextRound(s), '无法进店');
      equal(s.phase, 'shop', '轮间进入商店');
      for (const id of G.order(s)) {
        equal(G.actor(s), id, '热座进店顺序');
        if (id === owner) return;
        check(G.leaveShop(s, id), '交接给下一位');
      }
      throw new Error('该座位未轮到购物');
    }
    function leaveAll(s) {
      const queue = G.order(s);
      for (const id of queue.slice(queue.indexOf(G.actor(s)))) {
        equal(G.actor(s), id, '热座交接顺序');
        check(G.leaveShop(s, id), '离开商店');
      }
      equal(s.phase, 'choosing', '最后一人离店后进入新轮');
    }
    function secondShop() {
      const s = start();
      visit(s);
      leaveAll(s);
      visit(s);
      s.players[0].gold = 200;
      return s;
    }
    function buy(s, kind, key, options = {}, offer = null) {
      const p = s.players[0];
      const product = p.shop[0] = offer || G.makeOffer(s, p, kind, key);
      if (kind === 'pack') options = {pick: 0, ...options};
      const [hp, gold] = [p.hp, p.gold - G.price(p, product)];
      equal(G.checkBuy(s, 0, 0, options), '', '应可购买 ' + key);
      check(G.buy(s, 0, 0, options), '购买失败 ' + key);
      equal([p.hp, p.gold], [hp, gold], '按标价扣金块且生命值不变');
      check(p.shop[0].sold && !p.shop[0].locked, '已售商品必须解除锁定');
      check(!G.buy(s, 0, 0, options), '同一商品不可重复购买');
    }

    function playMatch(level) {
      const hotseat = level === 'hotseat';
      const s = create({ mode: hotseat ? 'hotseat' : 'training', difficulty: hotseat ? 'normal' : level, seed: '构筑-' + level });
      let aiBuys = 0;
      for (let step = 0; step < 1000 && s.phase !== 'gameOver'; step++) {
        if (['draft', 'shop', 'rewind'].includes(s.phase)) {
          const id = G.actor(s), p = s.players[id];
          check(p.hp > 0, '淘汰者不能再次行动');
          if (!p.human) {
            const shop = s.phase === 'shop', before = p.gold;
            check(G.autoBuild(s), 'AI 行动失败 ' + level);
            if (shop && p.gold < before) ++aiBuys;
          } else if (s.phase === 'draft') {
            const key = p.draft[0].key;
            check(G.choose(s, id, 0, B.blessings[key].suit ? '♣' : undefined), '热座选择失败');
          } else if (s.phase === 'rewind') {
            check(G.rewind(s, id, p.points > p.limit), '回溯选择失败');
          } else {
            const opts = { pick:0, suit: '♣', foil: 'wild', cardId: p.library[0]?.id };
            const index = p.shop.findIndex((_, i) => !G.checkBuy(s, id, i, opts));
            if (index >= 0) check(G.buy(s, id, index, opts), '热座购买失败');
            check(G.leaveShop(s, id), '热座离店失败');
          }
        } else if (s.phase === 'choosing') {
          for (const id of G.order(s)) {
            const p = s.players[id];
            if (p.status !== 'active') continue;
            const human = p.points < p.limit * 0.72 ? 'draw' : 'stand';
            check(G.submit(s, p.id, p.human ? human : G.aiDecision(s, p.id)), '抽停失败');
          }
          check(G.reveal(s), '统一开牌失败');
        } else if (s.phase === 'settling') {
          check(G.settle(s), '多轮结算失败');
        } else if (s.phase === 'roundEnd') {
          check(G.nextRound(s), '轮间商店失败');
        } else throw new Error('意外阶段 ' + s.phase);
      }
      check(s.phase === 'gameOver' && s.round > 1 && s.winners.length > 0, '对局未正常结束 ' + level);
      check(s.players.every(p => p.visits > 0 && p.gold >= 0 && p.hp >= 0), '未进店或余额异常 ' + level);
      if (!hotseat) check(aiBuys > 0, 'AI 没有使用金块 ' + level);
    }

    test('开局三选一，四人按序从同一副牌开始构筑', () => {
      const s = create();
      equal(s.phase, 'draft', '首阶段');
      const initial = s.players.flatMap(p => p.library);
      equal(new Set(initial.map(c => c.suit + c.rank)).size, 40, '初始牌应无重复');
      check(!G.choose(s, (s.starter+1)%4, 0, '♠') && !G.choose(s, s.starter, 3), '不能越序或选择第四项');
      check(!G.submit(s, 0, 'draw'), '未选完祝福不能提前抽牌');
      for (const id of G.order(s)) {
        const p = s.players[id];
        equal(G.actor(s), p.id, '当前选择者');
        equal(p.library.length, 10, '初选前十张牌');
        equal(p.draft.length, 3, '可选祝福数');
        equal(new Set(p.draft.map(b => b.key)).size, 3, '三项祝福应互不重复');
        p.draft[0] = item('blessing', 'mint');
        const def = B.blessings[p.draft[0].key];
        check(G.choose(s, p.id, 0, def.suit ? '♥' : undefined), '初选失败');
        equal([p.blessings.length, p.discount], [1, true], '初选不消耗折扣');
      }
      for (const p of s.players) {
        equal(p.deck.length, 10, '每人十张');
        equal(ids(p.deck), ids(p.library), '首轮私有牌库');
      }
    });

    test('四槽满后禁止替换，附加祝福仍可购买', () => {
      const s = start(['capacity']), p = s.players[0];
      visit(s);
      p.gold = 100;
      for (const key of ['inflate', 'mint', 'bluff']) buy(s, 'blessing', key);
      const original = p.blessings.map(b => b.key), gold = p.gold;
      equal(original.length, 4, '常规槽位数');
      p.shop[0] = item('blessing', 'goliath');
      check(!G.buy(s, 0, 0), '不可覆盖已有祝福');
      equal([p.blessings.map(b => b.key), p.gold], [original, gold], '满槽拒绝且不收费');
      buy(s, 'blessing', 'bond');
      equal(p.blessings.map(b => b.key).sort(), [...original, 'bond'].sort(), '四常规加一附加');
      check(!G.acquire(s, p, 'bond'), '禁止重复获取命结');
    });

    test('首店及首店刷新仅售祝福，首购折扣只生效一次', () => {
      const s = start(), p = s.players[0];
      visit(s);
      check(!G.leaveShop(s, 1) && !G.refresh(s, 1), '不能替别人操作');
      p.gold = 100;
      for (let j = 0; j < 3; ++j) {
        equal(p.shop.length, B.shopSize, '货架长度');
        check(p.shop.every(o => o.kind === 'blessing' && G.price(p, o) === B.discountPrice), '首次货架和标价');
        check(G.refresh(s, 0), '首店刷新');
      }
      const before = p.gold;
      buy(s, 'blessing', 'capacity');
      equal([p.discount, before - p.gold], [false, B.discountPrice], '首购实扣');
      equal(G.price(p, item('blessing', 'inflate')), B.blessings.inflate.price, '后续祝福恢复原价');
    });

    test('刷新扣费、余额不足、锁定商品跨轮保留和解锁', () => {
      const s = start(), p = s.players[0];
      visit(s);
      const hp = p.hp;
      check(G.toggleLock(s, 0, 0), '锁定失败');
      const kept = p.shop[0].key;
      p.gold = 0;
      check(G.refresh(s, 0), '首次刷新免费');
      equal([p.gold, p.shop[0].locked], [0, true], '免费刷新保留锁定');
      const prior = JSON.stringify(p.shop);
      check(!G.refresh(s, 0) && !G.buy(s, 0, 0, { suit: '♠' }), '余额不足应拒绝');
      equal([JSON.stringify(p.shop), p.hp, p.gold], [prior, hp, 0], '失败后货架与余额不变');
      p.gold = B.refreshCost + 1;
      check(G.refresh(s, 0), '付费刷新失败');
      equal([p.hp, p.gold, p.shop[0].key, p.shop[0].locked], [hp, 1, kept, true], '刷新只扣金块，保留锁定');
      leaveAll(s);
      visit(s);
      equal([p.visits, p.shop[0].key, p.shop[0].locked, p.discount], [2, kept, true, true], '锁定和未用折扣跨访问');
      check(G.toggleLock(s, 0, 0) && !p.shop[0].locked, '解锁失败');
      check(G.toggleLock(s, 0, 0) && G.buy(s, 0, 0, { suit: '♠' }), '可购买锁定的祝福');
      check(!p.shop[0].locked && !G.toggleLock(s, 0, 0), '售出后自动解锁，不能再锁定');
    });

    test('四花色壮大按实际花色判定，多彩牌永久适配', () => {
      const s = start(['grow', 'grow', 'grow', 'grow']);
      for (const p of s.players) {
        const suit = B.suits[p.id], other = B.suits[(p.id + 1) % 4];
        stack(p, [2, other], [3, suit], [4, other, 'wild']);
      }
      for (let i = 0; i < 3; ++i) {
        turn(s, 0, 1, 2, 3);
        for (const p of s.players) equal([p.limit, p.gold], [21 + i, i], '壮大触发 ' + p.id);
      }
      visit(s);
      leaveAll(s);
      for (const p of s.players) {
        equal(p.limit, 21, '壮大临时上限应重置');
        equal(p.deck.filter(c => c.foil === 'wild').length, 1, '多彩应跨轮保留');
      }
    });

    test('同一张多彩可触发多个不同花色的壮大', () => {
      const s = start(['grow']), p = s.players[0];
      check(!G.acquire(s, p, 'grow', B.suits[0]), '不可重复同花色祝福');
      for (const suit of B.suits.slice(1)) check(G.acquire(s, p, 'grow', suit), '不同花色可共存');
      stack(p, [3, '♥'], [4, '♣', 'wild']);
      turn(s, 0);
      equal([p.limit, p.gold], [22, 1], '普通牌只触发匹配项');
      turn(s, 0);
      equal([p.limit, p.gold], [26, 5], '多彩每种触发一次');
    });

    test('变形获得时和进店时生效，改色和上限跨轮保留', () => {
      const s = start(), p = s.players[0];
      for (const c of p.library) c.suit = '♥';
      const changed = () => p.library.filter(c => c.suit === '♠').length;
      check(G.acquire(s, p, 'transform', '♠'), '获得变形');
      equal([changed(), p.baseLimit], [1, 22], '获得即触发');
      visit(s);
      equal([changed(), p.baseLimit], [2, 23], '首次进店');
      check(G.refresh(s, 0), '变形后刷新');
      equal([changed(), p.baseLimit], [2, 23], '刷新不触发进店效果');
      leaveAll(s);
      equal([p.deck.filter(c => c.suit === '♠').length, p.limit], [2, 23], '新轮改色生效');
      visit(s);
      equal(p.baseLimit, 24, '第二次进店继续累加');
    });

    test('回溯按座位选择，弃牌可避免爆牌且保留附术', () => {
      const s = start();
      const [first, second] = G.order(s).filter(id => id < 2);
      for (const p of s.players.slice(0, 2)) stack(p, ['K'], [10], [7, '♣', 'rewind']);
      for (let i = 0; i < 3; ++i) turn(s, 0, 1);
      equal([s.phase, G.actor(s)], ['rewind', first], '回溯应优先于爆牌');
      check(!G.rewind(s, second, true) && !G.settle(s), '回溯不能抢先或提前结算');
      const loaded = G.restore(G.serialize(s));
      const [a, b] = [loaded.players[first], loaded.players[second]];
      equal(G.discardScore(a), 20, '弃牌预览点数');
      check(G.rewind(loaded, first, true), '选择弃牌');
      equal(G.actor(loaded), second, '第二位回溯者');
      check(G.rewind(loaded, second, false), '选择保留');
      equal([a.hand.length, a.points, a.status, b.points, b.status], [2, 20, 'active', 27, 'bust'], '弃牌和保留的区别');
      visit(loaded);
      leaveAll(loaded);
      for (const p of [a, b]) equal(p.deck.filter(c => c.foil === 'rewind').length, 1, '回溯附术永久保留');
    });

    test('王国先提升上限，黄金只给金块，一次性附术跨轮失效', () => {
      const setup = start();
      stack(setup.players[0], ['K'], [10], [3, '♦', 'kingdom']);
      stack(setup.players[1], [4, '♥', 'gold']);
      // 读档后再抽，验证牌库中的原卡也确实消耗了附术。
      const s = G.restore(G.serialize(setup)), [a, b] = s.players;
      const kingdom = a.deck.at(-3).id, gold = b.deck.at(-1).id;
      turn(s, 0, 1);
      equal([b.gold, b.hp, b.limit], [5, 10, 21], '黄金收益');
      turn(s, 0);
      turn(s, 0);
      equal([a.limit, a.points, a.status], [24, 23, 'active'], '王国应先于爆牌判定');
      for (const [p, id] of [[a, kingdom], [b, gold]]) {
        check(!p.library.find(c => c.id === id).foil, '永久牌库应清除一次性附术');
        check(!p.hand.find(c => c.id === id).foil, '已抽牌应清除一次性附术');
      }
      visit(s);
      leaveAll(s);
      equal(a.limit, 21, '王国上限只在本轮生效');
      const prev = b.gold;
      for (const [p, id] of [[a, kingdom], [b, gold]]) {
        const pos = p.deck.findIndex(c => c.id === id);
        check(pos >= 0 && !p.deck[pos].foil, '次轮牌仍在且无附术');
        p.deck.push(p.deck.splice(pos, 1)[0]);
      }
      turn(s, 0, 1);
      equal([a.limit, b.gold], [21, prev], '再次抽到不重复触发');
    });

    test('虚张声势每抽减五，命结每轮只能阻止一次爆牌', () => {
      const s = start(['bluff', 'bond']), [a, b] = s.players;
      stack(a, [10], ['J'], ['Q'], [2]);
      stack(b, [10], ['K'], [7], [8], [10], [7]);
      equal([a.limit, b.limit], [46, 24], '起始上限');
      for (const limit of [41, 36, 31]) {
        turn(s, 0, 1);
        equal(a.limit, limit, '每次抽牌降低上限');
      }
      equal([b.status, b.blessings[0].used, b.points], ['active', 1, 3], '命结改写为溢出点数');
      turn(s, 0, 1);
      equal([b.status,b.points], ['active', 11], '从溢出点数继续累加');
      turn(s, 1);
      turn(s, 1);
      equal([a.limit, a.status, b.status], [26, 'bust', 'bust'], '新上限判爆与命结耗尽');
      visit(s);
      leaveAll(s);
      equal([a.limit, b.limit, b.blessings[0].used], [46, 24, 0], '跨轮恢复上限和命结次数');
    });

    test('先回溯弃牌可保留命结，最后一张触发命结后自动停牌', () => {
      const s = start(['bond']), p = s.players[0];
      stack(p, ...Array.from({ length: 8 }, () => [2]), [9, '♠', 'rewind'], [9]);
      for (let i = 0; i < 9; ++i) turn(s, 0);
      check(G.rewind(s, 0, true), '第九张回溯');
      equal([p.points, p.blessings[0].used, p.deck.length], [16, 0, 1], '弃牌后仍保留保护');
      turn(s, 0);
      equal([p.points, p.blessings[0].used, p.deck.length, p.status, s.phase], [1, 1, 0, 'stood', 'settling'], '牌库抽空应结算');
    });

    test('容器扩张与歌利亚的数字牌加成均参与 A 自适应', () => {
      const s = start(['capacity', 'goliath']), [a, b] = s.players;
      stack(a, ['A'], ['K'], [4]);
      stack(b, ['A'], [5], ['Q'], [2]);
      equal([a.limit, b.limit], [25, 26], '各自提升上限');
      turn(s, 0, 1);
      equal(b.points, 11, 'A 不加十');
      turn(s, 0, 1);
      equal(b.points, 26, '数字牌额外加十');
      turn(s, 0, 1);
      equal([a.points, b.points], [25, 26], 'A 按各自上限重算，肖像牌不加十');
      turn(s, 1);
      equal(b.status, 'bust', '数字牌加成受上限约束');
      settle(s);
      equal(s.lastResults.find(r=>r.id===a.id).values,[11,10,4],'明细中的 A 保持 11');
      equal(s.lastResults.find(r=>r.id===b.id).values,[1,15,10,12],'明细应显示降级 A 和每张数字牌的实际点数');
    });

    test('爆牌概率按剩余牌逐张计数，正确降级 A，且不读取牌序或改变对局', () => {
      const s = start(['inflate']), p = s.players[0];
      stack(p, ['A'], [9], [8], [4], [4], ['A'], [3], [2], [10], [5]);
      turn(s, 0);
      turn(s, 0);
      equal([p.points, G.bustRisk(p)], [20, 0], 'A 可降为 1，结算加分不影响抽牌');
      turn(s, 0);
      const before = G.serialize(s);
      equal([p.points, G.bustRisk(p)], [18, 4 / 7], '余牌中两张 4、10 和 5 都会爆牌');
      equal(G.serialize(s), before, '计算概率不改变手牌、牌库、日志或随机状态');
      p.deck.reverse();
      equal(G.bustRisk(p), 4 / 7, '逆转余牌顺序后概率不变');
    });

    test('爆牌概率计入虚张声势、王国、回溯、多彩壮大和命结剩余次数', () => {
      const s = start(['bluff', 'bond', 'grow']), [a, b, c] = s.players;
      stack(a, [10], [9], [5], ['K', '♠', 'rewind'], [5, '♠', 'kingdom'],
        [6, '♠', 'kingdom'], [3], [2], ['A'], [4, '♠', 'gold']);
      stack(b, [10], [10], ...Array.from({length:8}, () => [8]));
      stack(c, [9], [6], [3], [4, '♦'], [4, '♣', 'wild'], [4, '♣'], [3], [4], ['A'], [2]);
      turn(s, 0, 1, 2);
      turn(s, 0, 1, 2);
      equal(G.bustRisk(b), 0, '命结可挡住下一次爆牌');
      turn(s, 0, 1, 2);
      const before = G.serialize(s);
      equal([a.points, a.limit, G.bustRisk(a)], [24, 31, 3 / 7], '下抽降到 26，王国可提至 29，回溯可弃');
      equal([b.blessings[0].used, b.points, G.bustRisk(b)], [1, 4, 0], '命结改为溢出点数后应安全');
      equal(G.bustRisk(c), 2 / 7, '方块和多彩 4 均可触发壮大，另外两张 4 会爆牌');
      equal(G.serialize(s), before, '试算不消耗附术，也不实际发放金块');
      turn(s, 1);
      turn(s, 1);
      equal(G.bustRisk(b), 1, '命结用尽后余牌必爆');
    });

    test('额外点数可越上限，先按起始位结算再排最终名次', () => {
      const order = [];
      const s = start(['inflate', 'capacity', 'mint', 'inflate'], {
        hooks: { beforeScore: (_, p) => order.push(p.id) }
      });
      s.starter = 2;
      const scores = [[10, 6, 5], [10, 7, 5], [9, 4, 3], [10, 9, 3]];
      for (const p of s.players) stack(p, ...scores[p.id].map(r => [r]));
      for (let i = 0; i < 3; ++i) turn(s, 0, 1, 2, 3);
      equal([s.players[0].points, s.players[0].status], [21, 'active'], '结算前不计额外分');
      settle(s);
      equal(order, [2, 3, 0, 1], '结算顺序');
      const [a, b, c, d] = s.lastResults;
      equal([a.id, a.points, a.bonus, a.total, a.rank, a.loss], [0, 21, 3, 24, 1, 0], '24 分不爆牌');
      equal([b.id, b.total, d.id, d.bust, d.rank], [1, 22, 3, true, 4], '真实爆牌不能靠额外分翻盘');
      equal(c.gold, c.income + 3, '金块增殖');
      for (const r of s.lastResults) {
        equal(r.income, G.goldFor(1, r.rank), '按轮次和排名发金块');
        equal([r.hp, s.players[r.id].gold], [10 - G.damageFor(1, r.rank), r.gold], '生命与金块独立核算');
      }
    });

    test('加分后并列第一按同名次获奖，跨轮扣点与金块分别查表', () => {
      const s = start(['inflate']);
      for (let round = 1; round <= 2; ++round) {
        const startHp = s.players.map(p => p.hp);
        const startGold = s.players.map(p => p.gold);
        const hands = [[10, 4, 4], [10, 8, 3], [8, 6, 3], [10, 9, 3]];
        for (const p of s.players) stack(p, ...hands[p.id].map(r => [r]));
        for (let t = 0; t < 3; ++t) turn(s, 0, 1, 2, 3);
        settle(s);
        equal(s.lastResults.map(r => r.rank), [1, 1, 3, 4], '按含额外点数的得分并列');
        for (const r of s.lastResults) {
          const p = s.players[r.id], payout = B.goldByRound[round - 1][r.rank - 1];
          const penalty = G.damageFor(round, r.rank);
          equal([p.hp, r.loss], [startHp[p.id] - penalty, penalty], '扣点记录');
          equal([p.gold - startGold[p.id], r.income], [payout + (p.id ? 3 : 0), payout], '金块增殖与排名奖励各入账一次');
        }
        if (round === 1) {
          check(G.nextRound(s), '首轮结束后进入商店');
          leaveAll(s);
        }
      }
    });

    test('各类牌包三选一，只增补永久牌库，新轮完整洗回', () => {
      const s = secondShop(), p = s.players[0];
      const existing = ids(p.deck);
      const match = {
        small: c => +c.rank >= 2 && +c.rank <= 6,
        large: c => +c.rank >= 7 && +c.rank <= 10,
        portrait: c => ['J', 'Q', 'K'].includes(c.rank) && G.score([c]) === 10,
        foil: c => Object.hasOwn(B.foils, c.foil),
        spade: c => c.suit === '♠', club: c => c.suit === '♣',
        heart: c => c.suit === '♥', diamond: c => c.suit === '♦'
      };
      for (const key of Object.keys(match)) {
        const previous = new Set(ids(p.library));
        const offer = G.makeOffer(s,p,'pack',key);
        equal(offer.cards.length, 3, '候选数量');
        check(offer.cards.every(match[key]), '候选范围错误 ' + key);
        buy(s, 'pack', key, {pick: 1}, offer);
        const added = p.library.filter(c => !previous.has(c.id));
        check(added.length === 1 && added.every(match[key]), '牌包不符合范围 ' + key);
        const selected = offer.cards[1];
        equal([added[0].suit, added[0].rank, added[0].foil], [selected.suit, selected.rank, selected.foil], '必须加入指定候选');
        equal(ids(p.deck), existing, '购牌不能修改已结束轮次');
      }
      equal(new Set(ids(p.library)).size, p.library.length, '同名同花色也须有不同 ID');
      leaveAll(s);
      equal(ids(p.deck), ids(p.library), '新轮完整私人牌库');
      for (const other of s.players.slice(1)) equal(other.deck.length, 10, '不能串入其他座位');
    });

    test('指定卡牌改色、改附术和随机变化，非法选择不收费', () => {
      const s = secondShop(), p = s.players[0];
      const offer = key => G.makeOffer(s,p,'mod',key);
      const a = p.shop[0] = offer('suit');
      const b = offer('foil'), c = offer('random');
      const id = a.cardIds.find(i => b.cardIds.includes(i) && c.cardIds.includes(i));
      check(id !== undefined, '三个七选一候选至少有一张共同的牌');
      const card = () => p.library.find(c => c.id === id);
      const rest = () => p.library.filter(c => c.id !== id);
      const suit = B.suits.find(x => x !== card().suit);
      const before = JSON.stringify(rest()), gold = p.gold;
      check(!G.buy(s, 0, 0, { cardId: -1, suit }), '无效目标卡');
      check(!G.buy(s, 0, 0, { cardId: s.players[1].library[0].id, suit }), '不可改造其他玩家的牌');
      check(!G.buy(s, 0, 0, { cardId: id, suit: '?' }), '无效花色');
      p.shop[0] = b;
      check(!G.buy(s, 0, 0, { cardId: id, foil: '?' }), '无效附术');
      equal(p.gold, gold, '无效购买不扣金块');
      buy(s, 'mod', 'suit', { cardId: id, suit }, a);
      buy(s, 'mod', 'foil', { cardId: id, foil: 'wild' }, b);
      equal([card().suit, card().foil], [suit, 'wild'], '改造指定卡');
      p.shop[0] = c;
      const job = c.effects.find(x => !x.remove && !G.checkBuy(s, 0, 0, { cardId: id, effect:x.key }));
      check(job, '四个随机选项中至少一个可选变化');
      buy(s, 'mod', 'random', { cardId: id, effect: job.key }, c);
      for (const field of ['rank','suit','foil']) if (job[field]) equal(card()[field], job[field], '随机改造 ' + field);
      equal(JSON.stringify(rest()), before, '其他卡不变');
      leaveAll(s);
      const now = p.deck.find(c => c.id === id);
      equal([now.suit, now.rank, now.foil], [card().suit, card().rank, card().foil], '改造跨轮生效');
    });

    test('存档恢复余额、锁定、卡牌、祝福和后续随机序列', () => {
      const s = secondShop();
      buy(s, 'pack', 'foil');
      buy(s, 'blessing', 'grow', { suit: '♣' });
      check(G.toggleLock(s, 0, 1), '锁住未售商品');
      const saved = G.serialize(s), copy = G.restore(saved);
      equal(G.serialize(copy), saved, '读档后状态一致');
      for (const state of [s, copy]) {
        check(G.refresh(state, 0), '载入后刷新');
        leaveAll(state);
        turn(state, 0, 1, 2, 3);
      }
      equal(G.serialize(copy), G.serialize(s), '继续操作后商店、发牌和余额一致');
      const fresh = create();
      equal(G.serialize(create()), G.serialize(fresh), '同种子重开初始状态一致');
      check(fresh.players.every(p => p.blessings.length === 0 && p.library.length === 10), '重开不能继承上一局构筑');
      const replay = secondShop();
      buy(replay, 'pack', 'foil');
      buy(replay, 'blessing', 'grow', { suit: '♣' });
      check(G.toggleLock(replay, 0, 1), '重开后锁定');
      equal(G.serialize(replay), saved, '同种子重演同一组操作应得到相同构筑');
    });

    test('相同手牌下，AI 会按个人上限和额外点数改变抽停', () => {
      function decide(key, last) {
        const s = start(['mint', 'mint', key], { mode: 'training', difficulty: 'normal' });
        const p = s.players[2];
        stack(p, [10], [last]);
        turn(s, 2);
        turn(s, 2);
        const action = G.aiDecision(s, 2);
        p.deck.reverse();
        equal(G.aiDecision(s, 2), action, '换牌序不应改变抽停决策');
        return action;
      }
      equal([decide('mint', 6), decide('capacity', 6)], ['stand', 'draw'], '上限抬高后继续抽牌');
      equal([decide('mint', 5), decide('inflate', 5)], ['draw', 'stand'], '预计结算加分后提前停牌');
    });

    test('商店 AI 分别按随机、固定偏好、牌库和祝福搭配选购', () => {
      function shop(difficulty, key, seed = 0, modify = false) {
        const s = start(['mint', key], { mode: 'training', difficulty, seed });
        const p = s.players[1]; // 该座位的壮大目标为红心。
        visit(s);
        leaveAll(s);
        visit(s, 1);
        check(G.actor(s) === 1, '交给 AI 选购');
        p.library.forEach((c, i) => { c.suit = i < 6 ? '♠' : '♥'; });
        // 只够买一件。普通偏好小牌包，困难会权衡多数花色和已有祝福。
        const products = modify ? ['random', 'suit'] : ['small', 'spade', 'heart'];
        p.shop = products.map(key => ({...G.makeOffer(s,p,modify ? 'mod' : 'pack',key), discounted:false}));
        p.gold = G.price(p, p.shop[1]);
        check(G.autoBuild(s) && G.actor(s) !== 1, 'AI 购买并让出座位');
        equal(p.shop.filter(o => o.sold).length, 1, 'AI 只购买可负担的商品');
        return p;
      }
      const choices = new Set();
      for (let seed = 0; seed < 16; ++seed) choices.add(shop('easy', 'grow', seed).shop.find(o => o.sold).key);
      check(choices.size > 1, '简单档应有不同选择');
      check(shop('normal', 'grow').shop[0].sold, '普通档优先小牌包');
      for (const [key, suit] of [['mint', '♠'], ['grow', '♥']]) {
        const p = shop('hard', key);
        check(p.shop.some(it => it.sold && B.packs[it.key].suit === suit) && p.library.length===11 && p.library[10].suit===suit, '困难档花色包应选 ' + suit);
      }
      const p = shop('hard', 'grow', 0, true);
      equal(p.library.filter(c => c.suit === '♥').length, 5, '困难档按壮大改造一张黑桃为红心');
    });

    test('四人热座按序完成初选、购物和多轮决胜', () => playMatch('hotseat'));
    test('训练三档 AI 均能完成初选、购物和多轮决胜', () => {
      for (const level of ['easy', 'normal', 'hard']) playMatch(level);
    });
  }

  // 触发链、跨座位效果、参数替换、流派整局与指令回放。
  function testEffectsAndReplay(test) {
    const D = B.blessings;
    const ring = s => Array.from({length:4}, (_, i) => (s.starter + i) % 4).filter(id => s.players[id].hp > 0);
    const raw = (options = {}) => G.createGame({mode:'hotseat', seed:'月夜自检', ...options});
    const boon = (p,key) => p.blessings.find(b => b.key === key);
    const result = (s,id=0) => s.lastResults.find(r => r.id === id);
    const chains = (s,timing,id=0) => s.events.filter(e => e.type === 'chain' && e.timing === timing && e.ownerId === id);
    const face = c => ['J','Q','K'].includes(c.rank);
    const sum = values => values.reduce((a,b) => a + b, 0);
    function withValue(object,key,value,body) {
      const old = object[key], own = Object.hasOwn(object,key);
      try { object[key] = value; return body(); }
      finally { if (own) object[key] = old; else delete object[key]; }
    }
    function game(first='mint', prepare, options) {
      const s = raw(options);
      prepare?.(s, s.players[0]);
      for (const id of ring(s)) {
        const key = id === 0 ? first : 'mint';
        const p = s.players[id];
        p.draft[0] = {kind:'blessing', key};
        check(G.choose(s,id,0,D[key].suit ? '♥' : undefined), '初选 '+key);
      }
      return s;
    }
    function add(s, ...keys) {
      for (const key of keys) check(G.acquire(s,s.players[0],key,D[key].suit?'♥':undefined), '获取 '+key);
    }
    function set(s,p,card,rank,suit='♥',foil=null) {
      G.edit(s,p,card,{rank:String(rank),suit,foil});
    }
    function stack(s,...ranks) {
      const p = s.players[0];
      ranks.forEach((value,i) => set(s,p,p.deck.at(-1-i),...(Array.isArray(value)?value:[value])));
    }
    function turn(s,players=[0]) {
      for (const id of ring(s)) {
        const p = s.players[id];
        if (p.status !== 'active') continue;
        equal(G.currentActor(s),id,'顺时针行动者');
        check(G.submit(s,id,players.includes(id)?'draw':'stand'), '提交 '+id);
      }
      check(G.reveal(s),'统一翻牌');
    }
    function draws(s,count) { for(let i=0;i<count;i++) turn(s); }
    function settle(s) {
      if (s.phase === 'choosing') turn(s,[]);
      check(G.settle(s),'轮末结算');
    }
    function shop(s) {
      if (s.phase !== 'roundEnd') settle(s);
      check(G.nextRound(s),'开启商店');
      for (const id of ring(s)) {
        equal(G.actor(s),id,'商店顺序');
        if (id === 0) return s.players[id];
        check(G.leaveShop(s,id),'交接商店');
      }
      throw new Error('首座已淘汰');
    }
    function leave(s) {
      const order = ring(s);
      for (const id of order.slice(order.indexOf(G.actor(s)))) check(G.leaveShop(s,id),'离开商店');
    }
    function offer(s,kind,key) {
      const p=s.players[0];
      return (p.shop[0]=G.makeOffer(s,p,kind,key));
    }

    test('首轮种子随机选座，行动、结算和交接按标识顺时针推进',()=>{
      const marked=new Set();
      for (let n=0;n<24;n++) {
        const list=[];
        const s=game('mint',null,{seed:'座位'+n,hooks:{beforeScore:(_,p)=>list.push(p.id)}});
        marked.add(s.starter);
        const first=s.starter;
        equal(raw({seed:'座位'+n}).starter,first,'同种子标识');
        for (let j=0;j<2;j++) {
          const order=ring(s);
          equal(G.currentActor(s),order[0],'先行动');
          check(!G.submit(s,order[1],'draw'),'不能抢先提交');
          turn(s,[]);
          settle(s);
          equal(list.splice(0),order,'先结算');
          if (!j) { shop(s); leave(s); equal(s.starter,(first+1)%4,'标识传递'); }
        }
      }
      equal(marked.size,4,'不同种子能覆盖四座');
    });
    test('同一时机按祝福获得先后结算，触发链可按种子复现',()=>{
      function collect(reverse) {
        const s=game('grow'), p=s.players[0];
        add(s,'r36','r82');
        if (reverse) p.blessings.reverse();
        stack(s,8);
        turn(s);
        const chain = chains(s,'AT DRAW');
        equal(chain.map(e=>e.key),['grow','r36','r82'],'按获得顺序执行');
        check(chain.every(e=>e.scope==='self' && e.targetId===0 && e.text && e.changes),'触发时机与目标');
        equal(p.limit,27,'三项加成');
        return chain;
      }
      equal(collect(false),collect(false),'同种子同一触发链');
      equal(collect(true),collect(false),'容器遍历顺序不影响触发');
    });
    test('默认满 15 张即停，末位之金按满手牌发分，裁军仅保留后三张',()=>{
      const s=game('r26'), p=s.players[0];
      equal(p.handLimit,15,'默认上限');
      for(let i=0;i<6;i++) G.give(s,p,{rank:'A',suit:'♥',source:'测试'});
      equal(p.deck.length,16,'可抽区扩充');
      stack(s,...Array(16).fill('A'));
      draws(s,15);
      equal([p.hand.length,p.drawn.length,p.deck.length,p.status],[15,15,1,'stood'],'满手牌停牌');
      settle(s);
      equal(result(s).bonus,10,'满手牌额外分');
      const t=game('r95'), a=t.players[0];
      stack(t,8,2,3,4);
      draws(t,4);
      equal([a.handLimit,a.hand.length,a.drawn.length,a.discarded.length,a.points,a.status],[3,3,4,1,9,'active'],'滚动上限');
      equal(a.hand.map(c=>c.rank),['2','3','4'],'留下后三张');
      equal(a.discarded[0].id,a.drawn[0].id,'丢弃第一张');
    });
    test('爆牌概率按临时牌花色与附术分支计算，并计入已公布的忌惮',()=>{
      const s=game('r24'), p=s.players[0], t=s.players[1];
      add(s,'r72');
      p.hand=['10','10'].map(rank=>G.makeCard(s,{rank}));
      p.points=20;
      p.deck=[G.makeCard(s,{rank:'2'})];
      const saved=G.serialize(s);
      // 16 个等可能分支中 4 个多彩、3 个非多彩红心能把上限提高至 22。
      equal(G.bustRisk(p,s),9/16,'临时牌可通过汇聚避免爆牌');
      equal(G.serialize(s),saved,'预演不能消耗随机数或改变构筑');
      check(G.acquire(s,t,'r22'),'第二座获得忌惮');
      equal(G.bustRisk(p,s),9/16,'未知选择不影响风险');
      t.choice='draw';
      equal(G.bustRisk(p,s),0,'已选抽牌时本回合上限增加');
    });
    test('商店预计上限计入分支和虚张声势，预览不修改牌局',()=>{
      const s=game('r76'), p=s.players[0];
      add(s,'bluff');
      for(const c of p.library)G.edit(s,p,c,{suit:'♥'});
      const saved=G.serialize(s);
      equal(G.nextLimit(p),21+5+25,'红心十张提供五组加成');
      equal(G.serialize(s),saved,'预览应保持幂等');
    });
    test('临时牌会触发汇聚，轮末清除，下一轮重新发永久牌',()=>{
      const s=game('r24'), p=s.players[0];
      add(s,'r72');
      stack(s,2);
      turn(s);
      const card=p.deck.find(c=>c.temporary);
      check(card && card.pips===3 && B.foils[card.foil],'抽后临时 3 点附术牌已洗入');
      const limit=p.baseLimit,gold=p.gold;
      G.give(s,p,{rank:'3',suit:'♥',temporary:true,source:'临时测试'});
      equal([p.baseLimit-limit,p.gold-gold],[1,1],'获得牌时触发汇聚');
      check(chains(s,'ON CARD GAINED').some(e=>e.key==='r72'),'获得牌触发链');
      settle(s);
      check([...p.library,...p.deck].every(c=>!c.temporary),'轮末清除临时牌');
      shop(s); leave(s);
      equal([p.deck.length,p.drawn.length,p.discarded.length],[10,0,0],'新轮分区重置');
    });

    test('忌惮同时作用全员，玫瑰回应只复制给对手并标明来源',()=>{
      const s=game('r22');
      stack(s,2); turn(s);
      equal(s.players.map(p=>p.limit),[18,23,23,23],'全员本轮加二');
      equal(s.players.map(p=>p.baseLimit),[16,21,21,21],'永久调整只针对本人');
      equal(chains(s,'AT DRAW').filter(e=>e.scope==='all_players').map(e=>e.targetId).sort(),[0,1,2,3],'全员触发链');
      const t=game('r34',(state,p)=>{
        p.library.forEach((c,i)=>set(state,p,c,i===0?9:'K','♦','gold'));
      });
      equal(t.players.map(p=>p.deck.length),[10,11,11,11],'仅向其余三家送牌');
      const all=t.players.flatMap(p=>p.library);
      equal(new Set(all.map(c=>c.id)).size,43,'复制不共享身份');
      for (const p of t.players.slice(1)) {
        const sent=p.library.find(c=>c.source.includes('玫瑰回应'));
        equal([sent.rank,sent.suit,sent.foil,sent.pips],['9','♦','gold',9],'复制最大数字牌');
      }
    });
    test('复生、暴君、命结、7 的挽歌按条件独立拦截，剩余次数跨轮重置',()=>{
      const cases=[
        ['r37', [10,10,2],22,23,7,3],
        ['r44', [10,10,10],30,31,6,0],
        ['bond',[10,10,9],5,24,6,0],
        ['r55', [10,10,4],21,21,6,0]
      ];
      for (const [key,cards,score,limit,hp,gold] of cases) {
        const s=game(key),p=s.players[0];
        p.hp=6;
        stack(s,...cards);
        draws(s,3);
        equal([p.points,p.limit,p.hp,p.gold,boon(p,key).used],[score,limit,hp,gold,1],key+' 拦截结果');
        check(p.status!=='bust',key+' 不应爆牌');
        if(key==='r55')check(p.library.some(c=>c.rank==='7'),'挽歌转 7');
        shop(s); leave(s);
        equal(boon(p,key).used,0,key+' 次数重置');
      }
      const s=game('r37'),p=s.players[0];
      add(s,'r55','bond');
      stack(s,10,10,6);
      draws(s,3);
      equal([p.points,boon(p,'r37').used,boon(p,'r55').used,boon(p,'bond').used],[26,1,0,0],'复生救下后，未发动的拦截不扣次数');
      const t=game('r44');
      stack(t,10,10,9);
      draws(t,3);
      equal([t.players[0].status,boon(t.players[0],'r44').used],['bust',0],'未超出九点不触发暴君');
    });
    test('列王每轮最多三次，三位魔王恰好 J、Q、K 时改为 66 点并回复生命',()=>{
      const s=game('r47'),p=s.players[0];
      add(s,'r46');
      p.hp=5;
      stack(s,'J','K','Q');
      draws(s,3);
      equal([p.limit,p.gold,boon(p,'r47').used],[30,3,3],'列王累计三次');
      settle(s);
      equal([result(s).points,result(s).total,p.hp],[66,66,7],'三位魔王');
      shop(s);leave(s);
      equal(boon(p,'r47').used,0,'列王重置');
      const t=game('r47',null,{limit:50}),a=t.players[0];
      stack(t,'Q','K','J','K');draws(t,4);
      equal([a.limit,a.gold,boon(a,'r47').used],[59,3,3],'第 4 张肖像牌不再获益');
    });
    test('直接定向修改牌面与实际点值，附术和 ID 保留，多张 A 可依次降级',()=>{
      const s=game(),p=s.players[0],c=p.deck.at(-1);
      const id=c.id;
      set(s,p,c,7,'♣','wild');
      equal([c.pips,c.suit,c.foil],[7,'♣','wild'],'变 7');
      G.edit(s,p,c,{pips:8});
      equal(G.score([c]),8,'独立加一点');
      G.edit(s,p,c,{pips:7});
      equal(G.score([c]),7,'独立减一点');
      G.edit(s,p,c,{rank:'A'});
      equal([c.pips,c.id,c.foil],[11,id,'wild'],'变 A 后重置基础分值');
      const a=G.makeCard(s,{rank:'A',suit:'♣'});
      const k=G.makeCard(s,{rank:'K',suit:'♥'});
      equal([G.score([c,a],22),G.score([c,a,k],21)],[22,12],'根据上限重新降级');
      G.erase(s,p,c);
      check(![...p.library,...p.deck].some(x=>x.id===id),'删除后不可再抽中');
    });

    test('众魂、簇拥、双生子与不义之财按牌数、点数、阶段分别生效',()=>{
      const s=game('r33'),p=s.players[0];
      add(s,'r21','r23','r25');
      equal(p.gold,9,'轮初资金');
      stack(s,2,3,2,3,4);
      draws(s,5);
      equal([p.limit,p.gold],[24,0],'三个首次点数抬限，扣费不为负');
      settle(s);
      equal([result(s).bonus,p.gold],[6,result(s).income+2],'簇拥基础及五张加分，双生子两次');
      check(p.hand.every(card=>B.foils[p.library.find(c=>c.id===card.id).foil]),'众魂逐张赋附术');
    });
    test('换血按数字牌分档，夺城只加大数字牌，食腐者和永续支票入店重复',()=>{
      const s=game('r27'),p=s.players[0];
      add(s,'r36');
      stack(s,4,5,9,'J');
      draws(s,4);
      equal([p.gold,p.limit,p.points],[1,25,26],'4 得金、5 和 9 改点、肖像不触发');
      const t=game('r31'),a=t.players[0];
      equal([a.library.length,a.baseLimit],[11,23],'获得食腐者');
      check(a.library.some(c=>c.rank==='10' && B.foils[c.foil]),'附术 10');
      add(t,'r94');
      check(a.library.some(c=>c.foil==='gold'),'获得时赋黄金');
      for (const c of a.library) G.edit(t,a,c,{foil:null});
      shop(t);
      equal([a.library.length,a.baseLimit],[12,25],'进店重复食腐');
      check(a.library.some(c=>c.foil==='gold'),'进店重复赋黄金');
    });
    test('授勋定向删除，两种联姻分支、众王之礼与传承均按肖像判定',()=>{
      const s=game('r42',(s,p)=>p.library.forEach((c,i)=>set(s,p,c,i<2?5:'K')));
      const p=s.players[0];
      equal([p.deck.length,p.deck.every(face),p.bonus],[8,true,8],'两张非肖像牌删除后全库加分');
      add(s,'r41','r43','r45');
      equal(p.library.filter(c=>face(c)&&!!c.foil).length,2,'获得两张附术肖像');
      stack(s,'K','J');
      draws(s,2);
      equal(p.gold,0,'新赋黄金不在同次抽取中消耗');
      check(p.library.find(c=>c.id===p.hand[1].id).foil==='gold','传承赋黄金');
      settle(s);
      equal([result(s).bonus,p.gold-result(s).income],[14,7],'授勋、传承、联姻、众王之礼收益');
      const t=game('r41',(s,p)=>p.library.forEach(c=>set(s,p,c,3)));
      turn(t); settle(t);
      equal(t.players[0].library.filter(face).length,1,'联姻不达标时转肖像');
    });
    test('7 的引力逐次趋近，7 的执着、赠物与解放跨结算及商店生效',()=>{
      const s=game('r53',(s,p)=>p.library.forEach((c,i)=>set(s,p,c,[5,7,9,'A','J'][i%5])));
      const values=()=>s.players[0].library.slice(0,5).map(c=>c.pips);
      equal(values(),[6,7,8,11,10],'首次引力');
      shop(s);
      equal(values(),[7,7,7,11,10],'第二次引力');
      const t=game('r52'),p=t.players[0];
      add(t,'r54');stack(t,7,7,7);draws(t,3);settle(t);
      equal([result(t).points,p.gold-result(t).income,p.library.filter(c=>c.foil==='gold').length],[42,5,3],'全 7 结算');
      const u=game('r51'),a=u.players[0];
      stack(u,7);turn(u);settle(u);
      equal(a.library.filter(c=>c.foil==='rewind').length,1,'执着赋附术');
      a.library.forEach(c=>set(u,a,c,2));
      shop(u);
      equal(a.library.filter(c=>c.rank==='7').length,1,'入店随机变 7');
    });
    test('7 的膨胀根据手牌决定新增附术 7 或删除非 7',()=>{
      const s=game('r56'),p=s.players[0];
      stack(s,7,7);draws(s,2);settle(s);
      equal([p.library.length,p.library.filter(c=>c.pips===7 && c.foil).length],[12,2],'增加两张附术 7');
      const t=game('r56',(s,p)=>p.library.forEach(c=>set(s,p,c,2))),a=t.players[0];
      stack(t,7,2);draws(t,2);settle(t);
      equal(a.library.map(c=>c.pips),[7],'去除非 7');
    });

    test('同化、分支、积累、集群和花车游行区分整库、连续与手牌花色',()=>{
      const mono=(s,p)=>p.library.forEach(c=>set(s,p,c,2));
      const s=game('r75',mono),p=s.players[0];
      add(s,'r73','r77','r81');
      stack(s,2,3,4);
      draws(s,3);settle(s);
      equal([result(s).bonus,p.gold-result(s).income],[17,6],'轮初 8、同花 6、连续 2、花车 1');
      shop(s);
      equal(p.library.filter(c=>c.foil==='wild').length,1,'入店赋多彩');
      const t=game('r76',mono),a=t.players[0];
      equal([a.limit,a.bonus],[26,5],'每两张目标花色增加上限与分数');
    });
    test('红黑花色组合、四种固定花色判定及结算分支',()=>{
      const t=game('r82');
      add(t,'r83');
      stack(t,[2,'♥'],[3,'♠'],[4,'♦'],[5,'♣'],[2,'♠','wild']);
      draws(t,5);
      equal(t.players[0].limit,27,'四花色各一次，多彩匹配两组');
      for (const key of ['r84','r85','r86','r87']) {
        const s=game(key,(s,p)=>p.library.forEach(c=>set(s,p,c,5,D[key].fixedSuit))),p=s.players[0];
        draws(s,3);settle(s);
        equal(result(s).bonus,3,key+' 三次加分');
        if (key==='r84') equal(p.library.filter(c=>c.foil==='wild').length,1,'赋多彩');
        if (key==='r85') equal(p.library.filter(c=>c.pips===4).length,2,'两张数字牌各减一点');
        if (key==='r86') equal(p.baseLimit,22,'永久上限');
        if (key==='r87') check(p.library.some(c=>c.rank==='A' && c.foil==='wild'),'多彩 A');
      }
    });
    test('孤注一掷锁定黄金、祝福和排名收益，不阻止生命结算',()=>{
      const s=game('mint'),p=s.players[0];
      p.gold=4;
      add(s,'r99');
      stack(s,[2,'♥','gold']);turn(s);settle(s);
      equal([p.goldLocked,p.baseLimit,result(s).bonus,p.gold,result(s).gold],[true,27,6,4,0],'持有金块不变，后续来源都被锁住');
    });
    test('首刷免费、首购折扣、跨轮锁定及三包两效果货架',()=>{
      const s=game(),p=shop(s);
      const initial=p.gold;
      equal([G.refreshPrice(p),p.shop.length],[0,5],'首店');
      check(G.refresh(s,0),'首刷');
      equal([p.gold,G.refreshPrice(p)],[initial,B.refreshCost],'首刷只耗次数');
      check(p.shop.every(item=>item.kind==='blessing' && G.price(p,item)===B.discountPrice),'首店限定');
      check(G.toggleLock(s,0,2),'锁第三格');
      const locked=JSON.stringify(p.shop[2]);
      leave(s);shop(s);
      equal(JSON.stringify(p.shop[2]),locked,'锁定商品跨店不变');
      equal([p.shop.filter(x=>x.kind==='pack').length,p.shop.length],[3,5],'固定货架');
      check(G.refresh(s,0),'再次刷新');
      equal(JSON.stringify(p.shop[2]),locked,'刷新保留锁定与折扣');
    });
    test('全部牌包候选三选一，全部改造七选一，随机变化额外四选一',()=>{
      const s=game();shop(s);leave(s);const p=shop(s);
      p.gold=999;
      for (const key of Object.keys(B.packs)) {
        const item=offer(s,'pack',key),size=p.library.length;
        equal(item.cards.length,3,'候选 '+key);
        check(!G.buy(s,0,0,{}) && !G.buy(s,0,0,{pick:3}),'必须指定有效候选');
        check(G.buy(s,0,0,{pick:2}),'确定购买 '+key);
        equal(p.library.length,size+1,'只加入一张');
        const c=p.library.at(-1),target=item.cards[2];
        equal([c.rank,c.suit,c.foil],[target.rank,target.suit,target.foil],'加入选定牌');
      }
      for (const [key,d] of Object.entries(B.mods)) {
        const item=offer(s,'mod',key);
        equal(new Set(item.cardIds).size,7,key+' 候选必须互异');
        const cardId=item.cardIds[0],c=p.library.find(x=>x.id===cardId);
        set(s,p,c,2);
        const pick={cardId,suit:'♠',foil:'gold'};
        const outsider=p.library.find(c=>!item.cardIds.includes(c.id));
        check(!G.buy(s,0,0,{...pick,cardId:outsider.id}),'禁止改造候选外的卡牌');
        if (key==='random') {
          equal(new Set(item.effects.map(e=>e.key)).size,4,'随机四选一');
          check(!G.buy(s,0,0,pick),'随机变化必须选效果');
          pick.effect=item.effects.find(x=>!G.checkBuy(s,0,0,{...pick,effect:x.key})).key;
        }
        check(G.buy(s,0,0,pick),'确认改造 '+key);
        if(d.rank) equal(c.rank,d.rank,'改牌面');
        if(d.foil) equal(c.foil,d.foil,'改附术');
        if(d.remove) check(!p.library.some(c=>c.id===cardId),'从库内删除');
      }
    });

    test('四个常规槽满后四项附加祝福仍可获得，不能覆盖或重复',()=>{
      const s=game(),p=shop(s);
      p.gold=200;
      add(s,'capacity','inflate','grow');
      const old=JSON.stringify(p.blessings);
      offer(s,'blessing','r21');
      check(!G.buy(s,0,0),'已满拒绝购买');
      equal([p.gold,JSON.stringify(p.blessings)],[200,old],'满槽不收费、不替换');
      for (const key of ['r95','bond','r98','r99']) {
        offer(s,'blessing',key);
        check(G.buy(s,0,0),'购买附加 '+key);
        check(!G.acquire(s,p,key),'不可再次获得 '+key);
      }
      equal([p.blessings.length,p.blessings.filter(b=>!D[b.key].extra).length],[8,4],'附加不占槽');
    });
    test('作用域可定向指定座位，获得祝福事件只触发一次',()=>{
      const s=game(), owner=s.players[0], target=s.players[2];
      // 测试现有字段的可扩展性。临时监听器随同步测试结束还原。
      const data={scope:'specific_player','ON BOON ACQUIRED':x=>x.note('捕获 '+x.gainedBoon.key)};
      withValue(G.effects,'mint',data,()=>{
        boon(owner,'mint').targetId=target.id;
        add(s,'capacity');
        const calls=chains(s,'ON BOON ACQUIRED');
        equal(calls.map(e=>[e.targetId,e.scope,e.changes[0]]),[[2,'specific_player','捕获 capacity']],'定向触发');
      });
    });
    test('独立改动扣点、排名奖励、上限、清理与触发顺序配置会即时生效',()=>{
      const C=G.CONFIG;
      const loss=G.damageFor(1,2),gold=G.goldFor(1,2);
      withValue(C.damage.baseByRound,0,loss+7,()=>{
        equal([G.damageFor(1,2),G.goldFor(1,2)],[loss+7,gold],'改扣点不影响金块');
      });
      withValue(B.goldByRound[0],1,gold+8,()=>{
        equal([G.damageFor(1,2),G.goldFor(1,2)],[loss,gold+8],'改金块不影响扣点');
      });
      withValue(C,'handLimit',2,()=>{
        const s=game();stack(s,2,3);draws(s,2);
        equal(s.players[0].status,'stood','上限改为两张时自动停牌');
      });
      withValue(C,'temporaryCleanup','beforeShop',()=>{
        const s=game('r24'), p=s.players[0];
        turn(s);settle(s);
        check(p.library.some(c=>c.temporary),'延后清理时结算后保留');
        shop(s);check(!p.library.some(c=>c.temporary),'商店开始前清除');
      });
      withValue(C,'triggerOrder','reverse',()=>{
        const s=game('r82');
        add(s,'grow');stack(s,2);turn(s);
        equal(chains(s,'AT DRAW').map(e=>e.key),['grow','r82'],'逆序开关');
      });
      withValue(D.r47,'limitPerRound',1,()=>{
        const s=game('r47');stack(s,'J','K');draws(s,2);
        equal([s.players[0].limit,s.players[0].gold],[24,1],'限次参数');
      });
      withValue(D.r36,'limit',7,()=>{
        const s=game('r36');stack(s,9);turn(s);
        equal(s.players[0].limit,28,'单项祝福增量');
      });
    });
    test('修改刷新费、商品定价、权重、折扣、候选数量和消费主义概率不污染其他牌局',()=>{
      const s=game('r98'),p=shop(s);
      p.gold=100;
      withValue(B,'freeRefreshes',0,()=>withValue(B,'refreshCost',7,()=>{
        check(G.refresh(s,0),'改价后刷新');
        equal(p.gold,93,'禁用免费次数后扣费');
      }));
      withValue(B,'discountPrice',2,()=>{
        const item=offer(s,'blessing','capacity');item.discounted=false;
        equal(G.price(p,item),2,'首购价格');
      });
      leave(s);shop(s);
      withValue(B,'discountChance',1,()=>withValue(B,'discountRate',0.4,()=>withValue(B.packs.foil,'price',10,()=>{
        const item=offer(s,'pack','foil');
        equal([item.discounted,G.price(p,item)],[true,4],'原价和折扣系数');
      })));
      withValue(B,'packChoices',2,()=>equal(offer(s,'pack','small').cards.length,2,'候选张数'));
      withValue(B,'modChoices',4,()=>equal(offer(s,'mod','suit').cardIds.length,4,'改造候选'));
      withValue(B,'randomChoices',3,()=>equal(offer(s,'mod','random').effects.length,3,'随机变化候选'));
      withValue(B.categoryWeights,'blessing',0,()=>{
        check(G.refresh(s,0),'权重调整后刷新');
        check(p.shop.every(it=>it.kind!=='blessing'),'剔除零权重的类别');
      });
      // 逐项检查每种商品的价格与权重。用零权重排除其他项，消除概率断言的偶然性。
      const other=game('capacity'); shop(other);
      const first=game('mint'); shop(first);
      for (const [kind,defs] of [['pack',B.packs],['mod',B.mods],['blessing',D]]) {
        const entries=Object.entries(defs), original=entries.map(([,d])=>d.weight);
        const skip=kind==='mod'?B.categoryWeights.blessing:null;
        try {
          if (kind==='mod') B.categoryWeights.blessing=0;
          for(const [,d] of entries) d.weight=0;
          for(const [key,d] of entries) {
            const item={kind,key,discounted:false};
            withValue(d,'price',d.price+7,()=>equal(G.price({discount:false},item),d.price,'单品改价 '+key));
            d.weight=1;
            const state=kind!=='blessing'?s:key==='mint'?other:first;
            const buyer=state.players[0];
            buyer.gold=999;
            check(G.refresh(state,0),'按权重刷新 '+key);
            const shown=buyer.shop.filter(o=>o.kind===kind);
            check(shown.length && shown.every(o=>o.key===key),'单品权重 '+key);
            d.weight=0;
          }
        } finally {
          entries.forEach(([,d],i)=>d.weight=original[i]);
          if(kind==='mod') B.categoryWeights.blessing=skip;
        }
      }
      for(const n of [0,1]) {
        const last=p.baseBonus;
        withValue(D.r98,'probability',n,()=>{
          offer(s,'pack','small');
          check(G.buy(s,0,0,{pick:1}),'购买商品');
          equal(p.baseBonus-last,n,'消费主义触发概率 '+n);
        });
      }
    });

    test('逐项修改全部祝福数值，效果随之变化，恢复后牌局和其他配置不变',()=>{
      // 每次只改一个数值。在相同的牌面与时机下比较实际玩家状态，排除日志、文案和配置本身。
      const original=JSON.stringify([G.CONFIG,B]);
      function trial(key,alt){
        const s=raw(), p=s.players[0], d=D[key];
        const faces=['J','Q','K'];
        const ranks=['r41','r42'].includes(key)?(alt?[2,4,6]:faces)
          :['r43','r45','r46','r47'].includes(key)?faces
          :key==='r56'?[7,7,7]:key==='r25'?(alt?[3,6,9]:[3,6,3])
          :key==='r27'?(alt?[3,4,9]:[4,6,3])
          :[7,7,3,4,9];
        const suit=d.fixedSuit||d.suits?.[0]||'♥';
        s.rng=()=>0.25;
        p.gold=50;
        p.library.forEach((c,i)=>set(s,p,c,ranks[i%ranks.length],key==='transform'?'♣':suit));
        check(G.acquire(s,p,key,d.suit?suit:undefined),'配置试验 '+key);
        G.trigger(s,p,'AT ROUND START');
        p.hand=p.library.slice(0,ranks.length).map(c=>({...c}));
        p.handLimit=key==='r26'?p.hand.length:p.handLimit;
        const card=p.hand.at(-1),args={card,previous:p.hand.at(-2)};
        G.trigger(s,p,'ON CARD GAINED',args);
        G.trigger(s,p,'AT DRAW',args);
        p.points=p.limit+(key==='r44'?9:1);
        G.trigger(s,p,'ON BUST',args);
        p.points=21;
        G.trigger(s,p,'AT TALLY');
        G.trigger(s,p,'AT SHOP VISIT');
        G.trigger(s,p,'ON PURCHASE');
        return JSON.stringify(s.players);
      }
      const changes={min:99,max:1,threshold:99,limitPerRound:0,probability:0};
      for(const [key,d] of Object.entries(D)){
        const baseline=[trial(key,false),trial(key,true)];
        for(const [param,value] of Object.entries(d)){
          if(typeof value!=='number'||param==='price'||param==='weight')continue;
          withValue(d,param,changes[param]??value+1,()=>{
            check([false,true].some((alt,i)=>trial(key,alt)!==baseline[i]),d.id+' 参数未改变结果 '+param);
          });
        }
        equal(trial(key,false)===baseline[0],true,d.id+' 恢复原值后重放');
      }
      check(JSON.stringify([G.CONFIG,B])===original,'自测不改变任何正式配置');
    });

    // 每种流派只在第一轮初选前构造牌库和授予策略所需的祝福，之后走正常抽牌、商店与结算。
    const builds = [
      ['肖像', ['r47','r41','r45'], ['J','Q','K']],
      ['全 7', ['r52','r54','r56'], [7]],
      ['花色', ['grow','r73','r75'], [3,4,5,6]],
      ['塞牌干扰', ['r34','r22'], [3,5,10]]
    ];
    function play(s) {
      for (let step=0;step<1000 && s.phase!=='gameOver';step++) {
        let ok;
        if (G.actor(s)!==null) {
          const id=G.actor(s),p=s.players[id];
          if (s.phase==='shop' && p.human) {
            if (!p.refreshes) {
              check(G.toggleLock(s,id,1) && G.refresh(s,id),'锁定与刷新');
            }
            const pick={pick:0,suit:'♥'};
            const i=p.shop.findIndex((_,i)=>!G.checkBuy(s,id,i,pick));
            if (i!==-1) check(G.buy(s,id,i,pick),'购买');
            ok=G.leaveShop(s,id);
          } else ok=G.autoBuild(s);
        } else if (s.phase==='choosing') {
          const id=G.currentActor(s),p=s.players[id];
          equal(G.currentHuman(s),p.human?id:null,'AI 与热座依次行动');
          ok=G.submit(s,id,p.human?(p.points<Math.floor(p.limit*.72)?'draw':'stand'):G.aiDecision(s,id));
        } else if (s.phase==='ready') ok=G.reveal(s);
        else if (s.phase==='settling') ok=G.settle(s);
        else if (s.phase==='roundEnd') ok=G.nextRound(s);
        check(ok,'未能完成 '+s.phase);
      }
      check(s.phase==='gameOver' && s.round>1 && s.winners.length>0,'正常决出整局名次');
      equal(s.history.length,s.round,'每轮一份快照');
      for (const h of s.history) {
        equal(h.order[0],h.starter,'复盘中的先手');
        for (const r of h.results) {
          const p=h.players[r.id];
          equal([r.points,r.limit,r.bonus,r.hp],[p.points,p.limit,p.bonus,p.hp],'复盘与结算一致');
          equal(r.total,r.points+r.bonus,'决算总分');
          if (r.rewrite===null) equal(sum(r.values),r.points,'明细之和');
          check(p.hp>=0 && p.gold>=0,'余额不为负');
        }
      }
    }
    for(const [name,keys,ranks] of builds) test(name+' 构筑跨轮完成整局并核对复盘',()=>{
      const s=game(keys[0],(state,p)=>{
        p.library.forEach((c,i)=>set(state,p,c,ranks[i%ranks.length]));
        add(state,...keys.slice(1));
      },{mode:'training',difficulty:'hard',seed:'整局-'+name});
      play(s);
      check(s.events.some(e=>e.type==='chain' && e.ownerId===0 && e.key===keys[0]),'首项祝福未实际触发');
    });
    for (const mode of ['training','hotseat']) test((mode==='training'?'训练':'热座')+'同种子指令回放、快照与终局一致',()=>{
      const s=raw({mode,difficulty:'hard',seed:'命令回放-'+mode});
      play(s);
      const tape=JSON.parse(JSON.stringify(G.record(s)));
      const copy=G.replay(tape);
      check(G.serialize(copy)===G.serialize(s),'全量回放必须包含相同牌序、发放、商店及日志');
      const half=Math.floor(tape.commands.length/2);
      const partial=G.replay(tape,half);
      equal(partial.commands.length,half,'按指定步数回放');
      equal(partial.history,s.history.slice(0,partial.history.length).map((h,i)=>{
        if(partial.history[i].shop) return h;
        const {shop,...other}=h;
        return other;
      }),'前段回放快照');
    });
  }

  const api = { run };
  if (node) {
    module.exports = api;
    if (require.main === module) {
      const results = run();
      for (const r of results) console.log(r.ok ? '✓' : '✗', r.name, r.error || '');
      const passed = results.filter(r => r.ok).length;
      const failed = results.length - passed;
      console.log(passed + ' 项通过，' + failed + ' 项失败');
      if (failed) process.exitCode = 1;
    }
  } else root.SelfTest = api;
})(globalThis);
