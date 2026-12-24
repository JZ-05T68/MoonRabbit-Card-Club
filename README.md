<p align="center"><img src="assets/title.svg" width="340" alt="月兔奇牌社"></p>

# 月兔奇牌社 3.0 · 最终版

中文四人纸牌游戏。在个人上限内决定抽牌或停牌，用每轮获得的金块购买祝福、扩充牌库和改造卡牌。最后留在牌桌上的玩家获胜。

**下载或克隆完整仓库，解压后直接双击 [index.html](index.html) 即可离线游玩。** 保留 `assets/`、`src/` 和 `tests/` 的相对位置。无需安装依赖、构建或启动本地服务器。

| 模式 | 玩家 | 操作方式 |
| --- | --- | --- |
| 训练模式 | 1 人和 3 名电脑 | 开局选择简单、普通、困难。三名电脑使用同一档基准，按座位调整决策。 |
| 好友同乐 | 本地 4 人 | 共用一块屏幕，按顺时针顺序公开选祝福、抽停、回溯和购物。 |

[复盘与存档](#replay) · [运行自测](#tests) · [祝福清单](#boons) · [牌包与改造](#shop) · [附术](#foils) · [配置与近似值](#config)

## 项目范围

本项目为玩法规则的独立实现练习，不使用《明日方舟：终末地》官方素材、美术与文案。编号与玩法术语用于对照整理的规则，界面、图标与效果说明由本项目独立制作。项目与游戏官方无关联。

| 阶段 | 实现边界 |
| --- | --- |
| 1.0 基础对局 | 52 张牌、每人 10 张私有牌、A 的 1 / 11 自适应、限时抽停、爆牌、排名扣点、多轮淘汰、两种本地模式。每轮重新发放初始牌库。 |
| 2.0 持续构筑 | 改为开局分配一次私有牌库，之后每轮重洗并保留永久改造。加入金块、商店、普通祝福与不占槽的附加祝福、附术、花色和额外点数。 |
| **3.0 最终版** | 延续前两阶段的对局与构筑规则。加入起始标识传递、触发顺序、跨座位效果、临时牌、分区、限次与拦截，完善选牌购物、电脑策略、逐轮快照和指令回放。 |

仓库只提供 3.0。未实现活动奖励层（萝卜大钞、纪念品兑换处、游乐挑战、蚀刻章与镀层）、环带斗牌、线上匹配、房间、好友邀请及服务端。

## 牌桌与一轮的顺序

1. 开局从一副不含大小王的 52 张牌中发给每人 10 张，形成独立的私有牌库。每人从三个祝福中选择一个。每轮重洗自己的牌库，永久改造和新增牌跨轮保留。
2. 第一轮随机产生起始标识。下方、左方、上方、右方为顺时针座次。之后每轮传给下一名在场玩家。起始位先行动、先结算，轮间商店沿用刚结束那一轮的顺序。
3. 每个回合依次选择抽牌或停牌。每人默认 20 秒，超时停牌。全员决定后一起开牌。停牌后本轮无法再抽。私有牌堆在各座位右侧，只有正在决策的人会在自己的右下角看到爆牌概率。
4. 数字牌按实际点数计算，J、Q、K 初始为 10。A 优先按 11 计，超限时逐张降为 1。王国使本轮上限 +3，黄金获得 5 金块，两者触发后失去附术。多彩永久匹配任意花色，回溯每次抽到都能选择弃置。
5. 全部抽牌效果和回溯完成后，按座次检查超限。能挽救时先执行爆牌拦截，仍然爆牌则停牌并输掉本轮。抽空或手牌达到上限也会停牌。裁军是例外，可以继续抽，抽第 4 张时弃第 1 张。
6. 全员停止后按起始位顺序结算祝福。加上不受上限限制的额外点数，再排名、发金块、扣萝卜点、淘汰。并列第一均免扣，爆牌同列本轮参赛者末位。只剩一人或无人存活时给出整局名次和胜者。
7. 还有多名玩家在场就轮流进商店。下轮重置手牌、已抽出、已弃置及每项祝福的本轮次数。临时牌不会进入新一轮。

<a id="replay"></a>
## 固定种子、复盘与存档

1. 在主菜单点击 **随机种子**，输入 `MoonMarket-20` 并确定。留空会自动生成种子。
2. 选择模式与难度。种子确定起始局面，同一版本、配置和操作顺序可复现整局。想复看已经打过的局，使用保存的回放即可，不必手动重走操作。
3. 对局中点击底部 **复盘**，或在终局点击 **整局复盘**。返回主菜单后可从 **上局复盘** 查看最近完成的一局。

- **牌库与祝福**按座位展示持有牌、剩余可抽数、手牌、已抽出、已弃置、淘汰状态及祝福剩余次数。已抽出是过程记录，包含后来弃掉的牌。唯一编号能区分同花色同点数的不同牌。临时牌和其他座位送来的牌带有标记或来源。
- **对局记录**中展开祝福条目，可追踪时机、获得序号、作用域、目标、相关牌和变化。子效果紧跟触发它的事件。
- **复盘 → 轮次复盘**查看已结算轮次的起始位、点数、上限、额外点、生命、金块与构筑。**种子回放**按初始条件和已执行的指令重算，可播放、暂停和拖动进度，电脑的一次自动购物作为一条指令。回放使用独立牌局，不会写入正在玩的存档。
- 浏览器允许本地保存时，主菜单可点 **继续对局** 或 **上局复盘**。当前存档键为 `moon-rabbit.v3`，最近完局的指令记录为 `moon-rabbit.v3.last`。建议用相同浏览器、相同文件路径和相同配置。移动文件、禁用本地存储或清除浏览器数据会影响存取。旧版存档不自动迁移，3.0 不覆盖旧版存档键。

<a id="tests"></a>
## 运行自测

**在浏览器中**，打开 `index.html`，点击右上角书本图标 **玩法说明**，滚到末尾点 **运行规则自测**。测试创建独立牌局，运行时临时修改的配置会在结束后恢复。

**在 Node.js 中**，进入仓库根目录执行同一套测试。无需安装任何包。

```sh
node tests/selftest.js
```

默认配置应输出 `68 项通过，0 项失败`。有失败时进程返回非零退出码。基础 14 项、构筑 23 项、3.0 新增 31 项，覆盖两种模式、四种典型构筑、触发链、商店、存档与回放。参数测试逐项改变 49 个祝福的 106 个数值，验证效果与还原结果。商品价格与权重另行逐项核验。

<a id="foils"></a>
## 四种附术

| 键 | 附术 | 生效时机 | 效果与保留规则 |
| --- | --- | --- | --- |
| `wild` | 多彩 | 花色判定 | 可匹配任一花色，永久保留。 |
| `rewind` | 回溯 | 抽到该牌 | 可以把它放入本轮弃置区。下轮回到牌库，附术保留。 |
| `kingdom` | 王国 | 抽到该牌 | 本轮上限 +3。移除附术，保留牌。 |
| `gold` | 黄金 | 抽到该牌 | 获得 5 金块。移除附术，保留牌。孤注一掷仍会拦截金块。 |

<a id="shop"></a>
## 商店

下表的商品名链接到配置中的单价和权重。原价按金块计，AI 偏好是电脑选购时的基础分。

首次访问只出现祝福，刷新后也一样。首次购买祝福享受折扣。普通祝福最多 4 项，购入后不能丢弃、替换。附加祝福另列，不占普通槽。相同祝福不能重复，需选花色的祝福可按不同花色分别获得。

常规货架有 3 个牌包和 2 个效果类商品，效果类从可用祝福与改造项中抽取。锁定项跨刷新和访问保留，直到购买或解锁。关闭购买面板再打开，候选不变。确认购买才扣款。预计上限按自己当前构筑预演，其他玩家在下一轮前产生的影响尚未计入。

### 牌包 · 8 类

每包随机展示 3 张，选 1 张加入自己的永久牌库，下一轮可抽。原清单标为 9 类牌包，其中只明确了以下 8 类。第 9 类的名称与可抽范围没有资料，仓库未添加推测牌包。

| 商品 | 配置键 | 原价 | AI 偏好 | 作用 |
| --- | --- | ---: | ---: | --- |
| [黑桃牌包](src/config.js#L120) | `spade` | 3 | 4 | 从黑桃牌中选择一张。 |
| [红心牌包](src/config.js#L121) | `heart` | 3 | 4 | 从红心牌中选择一张。 |
| [梅花牌包](src/config.js#L122) | `club` | 3 | 4 | 从梅花牌中选择一张。 |
| [方片牌包](src/config.js#L123) | `diamond` | 3 | 4 | 从方片牌中选择一张。 |
| [小牌包](src/config.js#L124) | `small` | 3 | 5 | 从 2 至 6 的数字牌中选择一张。 |
| [大牌包](src/config.js#L125) | `large` | 3 | 3 | 从 7 至 10 的数字牌中选择一张。 |
| [肖像牌包](src/config.js#L126) | `portrait` | 3 | 4 | 从 J、Q、K 中选择一张。 |
| [附术牌包](src/config.js#L127) | `foil` | 4 | 6 | 选择一张附有随机附术的牌。 |

### 改造 · 10 项

随机展示 7 张私有牌，牌库不足时全部展示。选定一张后应用一种改造。随机变化会从变 7、变 A、四花色、四附术、删除共 11 种结果中列出 4 项，再选 1 项。卡牌原有编号保持不变，删除后无法继续选择该牌。

| 商品 | 配置键 | 原价 | AI 偏好 | 作用 |
| --- | --- | ---: | ---: | --- |
| [花色变化](src/config.js#L130) | `suit` | 2 | 4 | 指定一张牌，改变其花色。 |
| [附术变化](src/config.js#L131) | `foil` | 3 | 6 | 指定一张牌，设置或更换其附术。 |
| [随机变化](src/config.js#L132) | `random` | 2 | 2 | 指定一张牌，从随机列出的变化中选择一项。 |
| [变为 7 点](src/config.js#L133) | `seven` | 3 | 3 | 指定一张牌改为 7，保留花色与附术。 |
| [变为 A](src/config.js#L134) | `ace` | 3 | 6 | 指定一张牌改为 A，保留花色与附术。 |
| [赋予多彩](src/config.js#L135) | `wild` | 3 | 4 | 指定一张牌，永久匹配所有花色。 |
| [赋予黄金](src/config.js#L136) | `gold` | 2 | 4 | 指定一张牌，抽到时获得金块并消耗附术。 |
| [赋予回溯](src/config.js#L137) | `rewind` | 3 | 5 | 指定一张牌，以后每次抽到时可弃掉。 |
| [赋予王国](src/config.js#L138) | `kingdom` | 2 | 5 | 指定一张牌，抽到时提高本轮上限并消耗附术。 |
| [删除卡牌](src/config.js#L139) | `remove` | 2 | 3 | 选择一张牌，从私有牌库永久删除。 |

<a id="boons"></a>
## 祝福清单 · 49 项

R21 至 R99 沿用清单中实际列出的编号，编号不连续。BASE1 至 BASE3 是基础祝福的项目内编号。点击 ID 可跳至 [配置表](src/config.js#L53) 的对应行，查阅价格、权重、阈值、概率和每轮次数。每项默认权重均为 1。原价以金块计，AI 偏好为 `BUILD.ai.preference` 中的基础分。

普通祝福每项占 1 槽。附加组的 4 项不占槽。除 R22 抽牌作用于全体在场者和 R34 轮初作用于其他在场者外，效果作用于持有人。触发时机见表，运行时处理函数和作用域见 [src/data.js](src/data.js)。

### 泛用 · 18 项

| ID | 祝福 | 原价 | AI 偏好 | 时机 | 默认效果 |
| --- | --- | ---: | ---: | --- | --- |
| [BASE1](src/config.js#L54) | 容器扩张 | 5 | 9 | WHEN ACQUIRED | 永久上限 +4。 |
| [BASE2](src/config.js#L55) | 数值膨胀 | 5 | 10 | WHEN ACQUIRED · AT TALLY | 每轮结算额外 +3 点，不受上限约束。 |
| [BASE3](src/config.js#L56) | 金块增殖 | 4 | 7 | AT TALLY | 每轮结算获得 3 金块。 |
| [R21](src/config.js#L57) | 众魂 | 5 | 5 | AT TALLY | 手牌至少 4 张，结算时给每张手牌赋随机附术。 |
| [R22](src/config.js#L58) | 忌惮 | 5 | 4 | WHEN ACQUIRED · AT DRAW | 自己永久上限 -5。每抽一张，所有人本轮上限 +2。 |
| [R23](src/config.js#L59) | 簇拥 | 5 | 8 | WHEN ACQUIRED · AT TALLY | 额外 +2 点。结算时每 5 张手牌再 +2 点、+2 金块。 |
| [R24](src/config.js#L60) | 一即为三 | 5 | 7 | AT DRAW | 每抽一张，洗入 1 张带随机附术的临时 3。 |
| [R25](src/config.js#L61) | 双生子 | 5 | 7 | AT DRAW | 抽到与手牌同点的牌，本轮额外 +1 点。否则本轮上限 +1。 |
| [R26](src/config.js#L62) | 末位之金 | 5 | 2 | AT TALLY | 结算时手牌达到张数上限，本轮额外 +10 点。 |
| [R27](src/config.js#L63) | 换血 | 5 | 6 | AT DRAW | 抽到低于 5 点的数字牌，+1 金块。其余数字牌点数 -1。 |
| [R31](src/config.js#L64) | 食腐者 | 6 | 7 | WHEN ACQUIRED · AT SHOP VISIT | 获得及每次进店，永久上限 +2，获得 1 张带随机附术的 10。 |
| [R32](src/config.js#L65) | 歌利亚 | 5 | 4 | WHEN ACQUIRED · AT DRAW | 永久上限 +5。抽到数字牌时该牌本轮 +10 点。 |
| [R33](src/config.js#L66) | 不义之财 | 5 | 6 | AT ROUND START · AT DRAW | 每轮开始 +9 金块，每次抽牌 −2 金块。 |
| [R35](src/config.js#L68) | 虚张声势 | 6 | 6 | AT ROUND START · AT DRAW | 每轮开始上限 +25，每次抽牌本轮上限 −5。 |
| [R36](src/config.js#L69) | 夺城 | 5 | 7 | AT DRAW | 抽到至少 8 点的数字牌，本轮上限 +4。 |
| [R37](src/config.js#L70) | 复生 | 6 | 8 | ON BUST | 爆牌时恢复 1 萝卜点，永久上限 +2，+3 金块。每轮 1 次。 |
| [R44](src/config.js#L74) | 暴君 | 6 | 6 | ON BUST | 爆牌超限至少 9 点时，本轮上限 +10。每轮 1 次。 |
| [R94](src/config.js#L98) | 永续支票 | 5 | 5 | WHEN ACQUIRED · AT SHOP VISIT | 获得及每次进店，随机给 1 张牌赋黄金。 |

### 肖像 · 6 项

| ID | 祝福 | 原价 | AI 偏好 | 时机 | 默认效果 |
| --- | --- | ---: | ---: | --- | --- |
| [R41](src/config.js#L71) | 联姻 | 5 | 5 | AT TALLY | 结算有 2 张以上肖像牌，额外 +3 点、+3 金块。否则随机将 1 张变为肖像牌。 |
| [R42](src/config.js#L72) | 授勋 | 6 | 3 | WHEN ACQUIRED · AT ROUND START | 获得时移除 2 张非肖像牌。轮初若牌库全为肖像牌，每张额外 +1 点。 |
| [R43](src/config.js#L73) | 众王之礼 | 5 | 5 | WHEN ACQUIRED · AT TALLY | 获得 2 张带随机附术的肖像牌。结算时手中每张肖像牌 +2 金块。 |
| [R45](src/config.js#L75) | 传承 | 5 | 5 | AT DRAW | 连续抽到肖像牌，本轮额外 +3 点。后张无附术时赋予黄金。 |
| [R46](src/config.js#L76) | 三位魔王 | 6 | 3 | AT TALLY | 结算恰有 J、Q、K 各一张且无其他牌，改为 66 点并恢复 2 萝卜点。 |
| [R47](src/config.js#L77) | 列王 | 5 | 6 | AT DRAW | 抽后手牌全是肖像牌，本轮上限 +3、+1 金块。每轮 3 次。 |

### 全7 · 6 项

| ID | 祝福 | 原价 | AI 偏好 | 时机 | 默认效果 |
| --- | --- | ---: | ---: | --- | --- |
| [R51](src/config.js#L78) | 7的执着 | 5 | 5 | AT TALLY · AT SHOP VISIT | 结算有 7，随机给 1 张牌赋回溯。进店随机将 1 张牌变为 7。 |
| [R52](src/config.js#L79) | 7的赠物 | 5 | 5 | AT TALLY | 结算有 7，+2 金块。有至少 2 张时给手中所有 7 赋黄金。 |
| [R53](src/config.js#L80) | 7的引力 | 5 | 5 | WHEN ACQUIRED · AT SHOP VISIT | 获得及每次进店，低于 7 的数字牌 +1 点，高于 7 的 −1 点。 |
| [R54](src/config.js#L81) | 7的解放 | 6 | 7 | AT TALLY | 结算恰好 21 点时，分数乘 2，+3 金块。 |
| [R55](src/config.js#L82) | 7的挽歌 | 6 | 9 | ON BUST | 爆牌且不超 24 点，阻止爆牌并设为 21 点。随机将 1 张牌变为 7，每轮 1 次。 |
| [R56](src/config.js#L83) | 7的膨胀 | 5 | 3 | AT TALLY | 手牌全为 7 时，获得 2 张带随机附术的 7。否则删除牌库中不是 7 点的牌。 |

### 花色 · 15 项

| ID | 祝福 | 原价 | AI 偏好 | 时机 | 默认效果 |
| --- | --- | ---: | ---: | --- | --- |
| [R34](src/config.js#L67) | 玫瑰回应 | 6 | 5 | WHEN ACQUIRED · AT ROUND START | 永久上限 +3。每轮开始向每位对手复制 1 张自己的最大数字牌。 |
| [R71](src/config.js#L84) | 变形 | 5 | 5 | WHEN ACQUIRED · AT SHOP VISIT | 获得及每次进店，随机将 1 张牌改为选定花色，永久上限 +1。 |
| [R72](src/config.js#L85) | 汇聚 | 5 | 6 | ON CARD GAINED | 每获得一张选定花色的牌，永久上限 +1、+1 金块。 |
| [R73](src/config.js#L86) | 集群 | 5 | 5 | AT TALLY | 结算时手牌同花，额外 +6 点、+4 金块。 |
| [R74](src/config.js#L87) | 壮大 | 5 | 8 | AT DRAW | 抽到选定花色，本轮上限 +1、+1 金块。 |
| [R75](src/config.js#L88) | 同化 | 5 | 4 | AT ROUND START | 轮初牌库同花，本轮额外 +8 点。 |
| [R76](src/config.js#L89) | 分支 | 5 | 7 | AT ROUND START | 轮初牌库中每有 2 张选定花色，本轮上限 +1、额外 +1 点。 |
| [R77](src/config.js#L90) | 积累 | 5 | 5 | AT DRAW | 连续抽到同花色牌，本轮额外 +1 点、+1 金块。 |
| [R81](src/config.js#L91) | 花车游行 | 5 | 7 | AT TALLY · AT SHOP VISIT | 结算时手牌每种花色额外 +1 点。每次进店随机给 1 张牌赋多彩。 |
| [R82](src/config.js#L92) | 绯色之形 | 5 | 6 | AT DRAW | 抽到 ♥ 或 ♦，本轮上限 +1。 |
| [R83](src/config.js#L93) | 黑色幽默 | 5 | 6 | AT DRAW | 抽到 ♠ 或 ♣，本轮上限 +1。 |
| [R84](src/config.js#L94) | 昭示赤诚 | 5 | 6 | AT DRAW · AT TALLY | 抽到 ♥ 额外 +1 点。结算至少 3 张 ♥，随机给 1 张牌赋多彩。 |
| [R85](src/config.js#L95) | 哀悼 | 5 | 6 | AT DRAW · AT TALLY | 抽到 ♠ 额外 +1 点。结算至少 3 张 ♠，随机 2 张数字牌点数 -1。 |
| [R86](src/config.js#L96) | 规则 | 5 | 6 | AT DRAW · AT TALLY | 抽到 ♦ 额外 +1 点。结算至少 3 张 ♦，永久上限 +1。 |
| [R87](src/config.js#L97) | 奔放 | 5 | 6 | AT DRAW · AT TALLY | 抽到 ♣ 额外 +1 点。结算至少 3 张 ♣，获得 1 张多彩 A。 |

### 附加 · 4 项

| ID | 祝福 | 原价 | AI 偏好 | 时机 | 默认效果 |
| --- | --- | ---: | ---: | --- | --- |
| [R95](src/config.js#L99) | 裁军 | 6 | 5 | WHEN ACQUIRED | 手牌仅保留最新的 3 张，抽满后继续抽牌会丢弃最早的一张。 |
| [R96](src/config.js#L100) | 命结 | 7 | 11 | WHEN ACQUIRED · ON BUST | 永久上限 +3。爆牌时保留超出上限的点数，每轮 1 次。 |
| [R98](src/config.js#L101) | 消费主义 | 6 | 8 | ON PURCHASE | 每次购买商品有 50% 概率永久额外 +1 点。 |
| [R99](src/config.js#L102) | 孤注一掷 | 7 | 4 | WHEN ACQUIRED | 永久上限 +6，额外 +6 点，之后不能获得金块。 |

<a id="config"></a>
## 近似值清单与配置位置

**非官方数值，待替换。** 下列数值是本项目的默认参数，包括依据规则说明设置的值和缺少明确资料时的近似值。调整时直接编辑 [src/config.js](src/config.js)，刷新页面后开新局。回放依赖记录时的规则和配置。

### 排名、扣点与金块

[`CONFIG.damage`](src/config.js#L25-L28) 的 `baseByRound` 为 1、2、3、4，`rankOffset` 为 0、0、1、2。第一名免扣，其余取轮次基础值加名次偏移，扣到 0 为止。[`BUILD.goldByRound`](src/config.js#L111) 独立发放金块。两张表都沿用最后一行处理第 5 轮及以后。

| 轮次 | 第一名扣点 | 第二名扣点 | 第三名扣点 | 第四名扣点 | 第 1 至 4 名分别获得金块 |
| --- | ---: | ---: | ---: | ---: | --- |
| 1 | 0 | 1 | 2 | 3 | 5 / 4 / 3 / 2 |
| 2 | 0 | 2 | 3 | 4 | 6 / 5 / 4 / 3 |
| 3 | 0 | 3 | 4 | 5 | 7 / 6 / 5 / 4 |
| 4 及以后 | 0 | 4 | 5 | 6 | 8 / 7 / 6 / 5 |

### 对局、商店与祝福

| 配置位置 | 字段与默认值 |
| --- | --- |
| [CONFIG 基础](src/config.js#L5-L11) | `limit` 21、`initialHp` 10、`deckSize` 10、`handLimit` 15。 |
| [CONFIG 时序](src/config.js#L10-L11) | `triggerOrder` 默认 `acquired`，同一时机按获得序号递增，`reverse` 供测试。`temporaryCleanup` 默认 `roundEnd`，保存本轮快照后清除临时牌。`beforeShop` 延至进店前，终局仍清除。 |
| [CONFIG 计时和名次](src/config.js#L21-L23) | `decisionSeconds` 20 秒，`skipTiedPlaces` 为 `true`，同分后跳号，如 1、1、3、4。 |
| [BUILD 牌和附术](src/config.js#L105-L108) | `suits` 四花色，`ranks` 13 种牌面，`kingdomLimit` 3，`goldFoil` 5。 |
| [BUILD 开局](src/config.js#L110) | `slots` 4、`draftSize` 3、`initialGold` 0。 |
| [BUILD 货架](src/config.js#L114) | `shopSize` 5、`packSlots` 3、`packChoices` 3、`modChoices` 7、`randomChoices` 4。首店锁定超过 2 项祝福时优先保留锁定项，剩余位置补牌包。 |
| [BUILD 刷新及首购](src/config.js#L115) | 每人每局 `freeRefreshes` 1 次，之后 `refreshCost` 2 金块。首次购入祝福 `discountPrice` 1 金块，初选不消耗首购。 |
| [BUILD 随机折扣](src/config.js#L116) | `discountChance` 0.15，`discountRate` 0.5，`minDiscountPrice` 1 金块，折后向下取整。 |
| [BUILD 权重](src/config.js#L118-L140) | `categoryWeights` 中 `blessing`、`pack`、`mod` 均为 1。单项 `weight` 均为 1，按类别倍率乘单品权重抽取，同页尽量避免重复。各项 `price` 和位置见[商店清单](#shop)。 |
| [BUILD.randomPool](src/config.js#L142) | `seven`、`ace`、`spade`、`heart`、`club`、`diamond`、`wild`、`gold`、`rewind`、`kingdom`、`remove`。 |
| [BOONS](src/config.js#L53-L103) | 对应 `BUILD.blessings`。逐项价格与数值见[祝福清单](#boons)。`limit` 为上限增量，`limitPerRound` 为单轮触发次数。R84 至 R87 的 `fixedSuit` 分别采用 ♥、♠、♦、♣。 |

<details>
<summary>电脑决策、购买偏好与动画节奏的全部默认参数</summary>

下表中字段相对于首列标注的位置。电脑的基础购买偏好随各项祝福、牌包和改造列在上面的清单中。

| 配置位置 | 字段与默认值 |
| --- | --- |
| [CONFIG.ai](src/config.js#L29-L40) | `referenceLimit` 21，`easy.threshold` 13，`normal.threshold` 16，`hard.threshold` 18。困难档 `chaseBonus` 1、`criticalHp` 3、`criticalBonus` 1、`hpLead` 3、`protectOffset` −1。 |
| [CONFIG.ai.profiles](src/config.js#L41-L47) | 三座 `offset` 分别 −1、0、1，`riskCutoff` 分别 0.55、`null`、`null`。`CONFIG.ai.riskOffset` 为 −1。 |
| [BUILD.ai.preference](src/config.js#L145-L153) | 49 项祝福、`pack` 下 8 种牌包与 `mod` 下 10 种改造分别使用清单中的 AI 偏好。 |
| [BUILD.ai 购物](src/config.js#L154) | `defaultPreference` 4，`purchases` 简单 1、普通 2、困难 3，`refreshes` 1、`lockScore` 8。 |
| [BUILD.ai 选牌](src/config.js#L155-L156) | `foilValue` 多彩 1、王国 2、回溯 1.8、黄金 1。`lowPipWeight` 0.1、`suitWeight` 4、`pairedWeight` 4、`earlyMint` 2、`foilWeight` 3。 |
| [BUILD.ai 构筑](src/config.js#L157) | `focusWeight` 6、`synergyWeight` 2、`packFit` 0.25、`changeFit` 0.55、`priceWeight` 0.15。 |
| [BUILD.ai 干扰和经济](src/config.js#L158) | `interference` 2、`economyPenalty` 6、`lateLock` 6、`highPips` 8、`nuisanceWeight` 2。 |
| [BUILD.ai 抽停](src/config.js#L159-L160) | `bonusWeight` 0.65、`shieldGoal` 2、`bluffCaution` 3、`goliathCaution` 3、`growGoal` 1、`safetyCutoff` 0.8、`earlyVisits` 2、`seatAdjustment` 1、`handCaution` 1、`riskLimit` 0.75。 |
| [CONFIG.pace](src/config.js#L12-L15) | 单位为毫秒。`replay` 750、`aiFirst` 450、`aiGap` 360、`handoff` 300、`reveal` 320、`showCards` 540、`showLast` 900、`dealStart` 135、`dealGap` 55、`dealFlight` 305、`drawFlight` 640。 |

</details>

### 需要留意的解释

- 爆牌概率按剩余牌逐张模拟，考虑已公布的抽牌、回溯可安全弃牌的选择、限次拦截、临时牌的随机花色和附术。不推测尚未决策的座位，不读取下一张牌，也不消耗实际牌局的随机序列。
- `ON BUST` 在抽牌后即时执行以决定是否还能继续抽，轮末不重复。按获得先后处理，成功拦截或已不超限时停止。复生和暴君只在提高上限后足以覆盖点数时救下该次爆牌。命结和 7 的挽歌直接改写点数，保留手牌，之后新抽的牌从改写值继续累加。
- 全部爆牌时全员按末位扣点。最后在场者同时归零时按最后轮的名次并列判胜。整局排名先看出局轮次，同轮再看本轮名次。恢复萝卜点没有额外封顶。
- R84 至 R87 的花色依次采用 ♥、♠、♦、♣。多彩可在花车游行中匹配四种花色。玫瑰回应并列最大时取牌库原序中最早的一张。7 的膨胀按数字牌实际点数判断，条件不满足时删除全部非 7，空库自动停牌。
- 消费主义的永久加分从购买该祝福本身开始判定。孤注一掷保留原有余额，拦截此后所有正向金块收入。

## 文件与接口

| 文件 | 用途 |
| --- | --- |
| [index.html](index.html) | 唯一页面入口，按顺序加载本地脚本。 |
| [src/config.js](src/config.js) | `CONFIG`、`BOONS` 和 `BUILD`，集中管理数值、价格、表格和策略。 |
| [src/data.js](src/data.js) | 祝福、牌包、改造项和四种附术。祝福按 ID 关联触发时机、作用域、处理函数、占槽规则及每轮限次。 |
| [src/engine.js](src/engine.js) | 牌对象、抽停、结算、商店、AI、存档和回放。纯逻辑，无 DOM 依赖。 |
| [src/ui.js](src/ui.js) | 牌桌渲染、交互、图标、动画、商店、复盘与页面自测。 |
| [assets/](assets/) | 本地样式、标题、头像和背景。 |
| [tests/selftest.js](tests/selftest.js) | 浏览器和 Node.js 共用的纯逻辑测试。 |

卡牌保存 `rank`、`suit`、`foil`、`pips`、`temporary`、`id`、`source`。变更牌面时重置基础点数，调整点值保留牌面。A 降级时计入点数修正。

引擎支持 `WHEN ACQUIRED`、`ON BOON ACQUIRED`、`ON CARD GAINED`、`AT ROUND START`、`AT DRAW`、`ON BUST`、`AT TALLY`、`AT SHOP VISIT` 以及 `ON PURCHASE`。作用域包括 `self`、`all_players`、`other_players`、`specific_player`。

`createGame({seed})` 使用内置可恢复随机源，也可传入 `rng` 做逻辑测试。使用内置随机源时，`record(state)` 返回初始条件与操作序列，`replay(tape, count)` 可重放前若干条指令。自定义随机函数和回调不会写入存档。

## 权利声明和美术来源

本版本未授予开源许可，详见[权利声明](LICENSE)。标题、头像、牌面和祝福图标在本项目中绘制。背景 `assets/night.png` 是为本项目生成的原创插画。
