/* 《月兔奇牌社》规则、商品、祝福、AI 与动画参数。3.0 近似值，待替换（非官方数值）。
 * 时间单位为毫秒，decisionSeconds 使用秒。商品内容和祝福效果见 data.js。 */
(function(root){
  "use strict";
  const CONFIG = {
    limit: 21,
    initialHp: 10,
    deckSize: 10,
    handLimit: 15,
    triggerOrder: "acquired", // 同时触发按获得序号排序，可设为 reverse 验证顺序
    temporaryCleanup: "roundEnd", // 若设为 beforeShop，改为入店前清除
    pace: {
      replay: 750, aiFirst: 450, aiGap: 360, handoff: 300, reveal: 320, showCards: 540, showLast: 900,
      dealStart: 135, dealGap: 55, dealFlight: 305, drawFlight: 640
    },
    names: {
      training: ["你", "小葵", "阿栗", "月白"],
      hotseat: ["玩家一", "玩家二", "玩家三", "玩家四"]
    },

    // 3.0 近似值，待替换。每名人类独立计时，超时由界面提交停牌。
    decisionSeconds: 20,
    skipTiedPlaces: true, // 同分并列，后续跳号，例如 1、1、3、4。
    // 3.0 近似值，待替换。沿用原有扣点表，与金块发放完全无关。
    damage: {
      baseByRound: [1, 2, 3, 4], // 首项为第 1 轮，末项延用到之后各轮。
      rankOffset: [0, 0, 1, 2]   // 第 1 名另行免扣。爆牌按本轮参赛人数取末位。
    },
    ai: {
      referenceLimit: 21,
      easy: { threshold: 13 },
      normal: { threshold: 16 },
      hard: {
        threshold: 18,
        chaseBonus: 1,       // 落后于未爆牌的对手时提高目标。
        criticalHp: 3,
        criticalBonus: 1,    // 自己血量低且仍落后时再提高目标。
        hpLead: 3,
        protectOffset: -1    // 萝卜点与手牌均领先时保守一些。
      },
      // 座位固定。null 表示该座位不做通用的爆牌风险判断。
      profiles: [
        { offset: -1, riskCutoff: 0.55 },
        { offset:  0, riskCutoff: null },
        { offset:  1, riskCutoff: null }
      ],
      riskOffset: -1
    }
  };

  // 3.0 近似值，待替换。单价、权重、效果参数与花色映射按祝福键配置。
  // limit 是点数上限的变化量，limitPerRound 是单轮触发次数上限。
  const BOONS = {
    capacity: {price:5, weight:1, limit:4}, // BASE1 容器扩张
    inflate: {price:5, weight:1, bonus:3}, // BASE2 数值膨胀
    mint: {price:4, weight:1, gold:3}, // BASE3 金块增殖
    r21: {price:5, weight:1, min:4}, // R21 众魂
    r22: {price:5, weight:1, limit:-5, drawLimit:2}, // R22 忌惮
    r23: {price:5, weight:1, bonus:2, step:5, extraBonus:2, gold:2}, // R23 簇拥
    r24: {price:5, weight:1, count:1, rank:"3"}, // R24 一即为三
    r25: {price:5, weight:1, bonus:1, limit:1}, // R25 双生子
    r26: {price:5, weight:1, bonus:10}, // R26 末位之金
    r27: {price:5, weight:1, threshold:5, gold:1, delta:-1}, // R27 换血
    r31: {price:6, weight:1, limit:2, rank:"10", count:1}, // R31 食腐者
    goliath: {price:5, weight:1, limit:5, points:10}, // R32 歌利亚
    r33: {price:5, weight:1, gold:9, cost:2}, // R33 不义之财
    r34: {price:6, weight:1, limit:3, count:1}, // R34 玫瑰回应
    bluff: {price:6, weight:1, limit:25, cost:5}, // R35 虚张声势
    r36: {price:5, weight:1, min:8, limit:4}, // R36 夺城
    r37: {price:6, weight:1, hp:1, limit:2, gold:3, limitPerRound:1}, // R37 复生
    r41: {price:5, weight:1, min:2, bonus:3, gold:3, count:1}, // R41 联姻
    r42: {price:6, weight:1, count:2, bonus:1}, // R42 授勋
    r43: {price:5, weight:1, count:2, gold:2}, // R43 众王之礼
    r44: {price:6, weight:1, min:9, limit:10, limitPerRound:1}, // R44 暴君
    r45: {price:5, weight:1, bonus:3, foil:"gold"}, // R45 传承
    r46: {price:6, weight:1, score:66, hp:2}, // R46 三位魔王
    r47: {price:5, weight:1, limit:3, gold:1, limitPerRound:3}, // R47 列王
    r51: {price:5, weight:1, value:7, foil:"rewind", count:1}, // R51 7的执着
    r52: {price:5, weight:1, value:7, min:2, foil:"gold", gold:2}, // R52 7的赠物
    r53: {price:5, weight:1, value:7, delta:1}, // R53 7的引力
    r54: {price:6, weight:1, value:21, factor:2, gold:3}, // R54 7的解放
    r55: {price:6, weight:1, max:24, score:21, value:7, count:1, limitPerRound:1}, // R55 7的挽歌
    r56: {price:5, weight:1, value:7, count:2}, // R56 7的膨胀
    transform: {price:5, weight:1, count:1, limit:1}, // R71 变形
    r72: {price:5, weight:1, limit:1, gold:1}, // R72 汇聚
    r73: {price:5, weight:1, bonus:6, gold:4}, // R73 集群
    grow: {price:5, weight:1, limit:1, gold:1}, // R74 壮大
    r75: {price:5, weight:1, bonus:8}, // R75 同化
    r76: {price:5, weight:1, step:2, limit:1, bonus:1}, // R76 分支
    r77: {price:5, weight:1, bonus:1, gold:1}, // R77 积累
    r81: {price:5, weight:1, bonus:1, foil:"wild", count:1}, // R81 花车游行
    r82: {price:5, weight:1, suits:["♥","♦"], limit:1}, // R82 绯色之形
    r83: {price:5, weight:1, suits:["♠","♣"], limit:1}, // R83 黑色幽默
    r84: {price:5, weight:1, fixedSuit:"♥", bonus:1, min:3, foil:"wild", count:1}, // R84 昭示赤诚
    r85: {price:5, weight:1, fixedSuit:"♠", bonus:1, min:3, delta:-1, count:2}, // R85 哀悼
    r86: {price:5, weight:1, fixedSuit:"♦", bonus:1, min:3, limit:1}, // R86 规则
    r87: {price:5, weight:1, fixedSuit:"♣", bonus:1, min:3, rank:"A", foil:"wild", count:1}, // R87 奔放
    r94: {price:5, weight:1, count:1, foil:"gold"}, // R94 永续支票
    r95: {price:6, weight:1, handLimit:3}, // R95 裁军
    bond: {price:7, weight:1, limit:3, limitPerRound:1}, // R96 命结
    r98: {price:6, weight:1, probability:0.5, bonus:1}, // R98 消费主义
    r99: {price:7, weight:1, limit:6, bonus:6}, // R99 孤注一掷
  };

  const BUILD = {
    suits: ["♠","♥","♦","♣"],
    ranks: ["A","2","3","4","5","6","7","8","9","10","J","Q","K"],
    kingdomLimit: 3, goldFoil: 5,

    slots: 4, draftSize: 3, initialGold: 0,
    goldByRound: [[5,4,3,2],[6,5,4,3],[7,6,5,4],[8,7,6,5]],
    blessings: BOONS,
    // 3.0 近似值，待替换。每名玩家每局首次刷新免费，其余每次付费。
    shopSize:5, packSlots:3, packChoices:3, modChoices:7, randomChoices:4,
    refreshCost:2, freeRefreshes:1, discountPrice:1,
    discountChance:.15, discountRate:.5, minDiscountPrice:1,
    // 同一类候选池里每件商品的权重为类别倍率 × 单品权重，默认等权。
    categoryWeights:{blessing:1, pack:1, mod:1},
    packs: {
      spade: {price:3, weight:1},
      heart: {price:3, weight:1},
      club: {price:3, weight:1},
      diamond: {price:3, weight:1},
      small: {price:3, weight:1},
      large: {price:3, weight:1},
      portrait: {price:3, weight:1},
      foil: {price:4, weight:1}
    },
    mods: {
      suit: {price:2, weight:1},
      foil: {price:3, weight:1},
      random: {price:2, weight:1},
      seven: {price:3, weight:1},
      ace: {price:3, weight:1},
      wild: {price:3, weight:1},
      gold: {price:2, weight:1},
      rewind: {price:3, weight:1},
      kingdom: {price:2, weight:1},
      remove: {price:2, weight:1}
    },
    // 3.0 近似值，待替换。随机变化只抽以下效果。花色使用同名牌包的花色，其他项复用改造定义。
    randomPool:["seven","ace","spade","heart","club","diamond","wild","gold","rewind","kingdom","remove"],
    ai:{
      // 普通档的购买偏好，困难档会再叠加牌库、技能、其他座位与可用资源的影响。
      preference:{
        capacity:9,inflate:10,mint:7,transform:5,grow:8,bluff:6,goliath:4,bond:11,
        r21:5,r22:4,r23:8,r24:7,r25:7,r26:2,r27:6,r31:7,r33:6,r36:7,r37:8,r44:6,r94:5,
        r41:5,r42:3,r43:5,r45:5,r46:3,r47:6,
        r51:5,r52:5,r53:5,r54:7,r55:9,r56:3,r72:6,r73:5,r75:4,r76:7,r77:5,r81:7,
        r82:6,r83:6,r84:6,r85:6,r86:6,r87:6,r34:5,r95:5,r98:8,r99:4,
        pack:{small:5,large:3,portrait:4,spade:4,heart:4,club:4,diamond:4,foil:6},
        mod:{suit:4,foil:6,random:2,seven:3,ace:6,wild:4,gold:4,rewind:5,kingdom:5,remove:3}
      },
      defaultPreference:4, purchases:{easy:1,normal:2,hard:3}, refreshes:1, lockScore:8,
      foilValue:{wild:1,kingdom:2,rewind:1.8,gold:1}, lowPipWeight:.1,
      suitWeight:4, pairedWeight:4, earlyMint:2, foilWeight:3,
      focusWeight:6, synergyWeight:2, packFit:.25, changeFit:.55, priceWeight:.15,
      interference:2, economyPenalty:6, lateLock:6, highPips:8, nuisanceWeight:2,
      bonusWeight:.65, shieldGoal:2, bluffCaution:3, goliathCaution:3, growGoal:1,
      safetyCutoff:.8, earlyVisits:2, seatAdjustment:1, handCaution:1, riskLimit:.75
    },
  };
  const config = {CONFIG, BUILD};
  if (typeof module!=="undefined" && module.exports) module.exports=config;
  else root.MoonConfig=config;
})(globalThis);
