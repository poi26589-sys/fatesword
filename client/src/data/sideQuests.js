/**
 * v1.0 新增奇遇支線 (14 則；與經典 5 則 + 古代骰子自動販賣機 = 20 則抽卡池).
 * Declarative: every choice carries an `outcome` (or a dice `check` with
 * pass / fail outcomes) that systems/roadEventEngine.js resolves:
 *   gold, hp (+heal / −damage), shield, attack, empower, affinity, items,
 *   achievements, message ({hero} = the adventurer's name).
 * `cost` is gold paid up front (the choice is disabled without it).
 */
const q = event =>
  Object.freeze({
    ...event,
    chapters: Object.freeze(event.chapters),
    choices: Object.freeze(event.choices.map(c => Object.freeze(c))),
  });

export const SIDE_QUESTS = Object.freeze([
  q({
    id: "staffTrip",
    chapters: [2],
    title: "魔王城員工旅遊團",
    icon: "bag",
    line: "這次員工旅遊是撒旦大人自掏腰包！條件只有一個：每人要交一張『別西卜可愛瞬間』心得報告……",
    note: "一整團戴著遮陽帽的魔物排隊下溫泉，導遊旗上寫著「戀愛腦觀光局」。",
    choices: [
      {
        id: "guide",
        label: "混進去當臨時導遊",
        effect: "+30 金幣・撒旦 +1",
        outcome: { gold: 30, affinity: { satan: 1 }, message: "{hero} 一路講解「別西卜的一百種睡姿」，魔物們聽得熱淚盈眶。撒旦透過傳令官賞你 30 金幣。" },
      },
      {
        id: "report",
        label: "向莉莉絲舉報他們翹班",
        effect: "+15 金幣・莉莉絲 +1",
        risky: true,
        outcome: { gold: 15, affinity: { lilith: 1 }, message: "莉莉絲回了一個「讚」的貼圖，順手把檢舉獎金 15 金匯給 {hero}。" },
      },
    ],
  }),
  q({
    id: "ledger",
    chapters: [2, 3],
    title: "莉莉絲秘密財務報表",
    icon: "book",
    line: "這份報表要是被父王看到……算了，他根本不會看。{hero}，幫本宮對一下帳。",
    note: "一本燙金帳簿從天而降，封面寫著「王室機密：繼承後預算（草案）」。",
    choices: [
      {
        id: "audit",
        label: "認真對帳（擲骰 ≥ 7）",
        effect: "成功：+20 金幣・莉莉絲 +2／失敗：莉莉絲 -1",
        risky: true,
        check: {
          target: 7,
          pass: { gold: 20, affinity: { lilith: 2 }, message: "帳目分毫不差！莉莉絲：「哼，算你有點用。」+20 金幣。" },
          fail: { affinity: { lilith: -1 }, message: "你把小數點點錯了一位。莉莉絲的微笑變得非常、非常和善。" },
        },
      },
      {
        id: "peek",
        label: "偷看別西卜的零用錢欄",
        effect: "+25 金幣封口費・別西卜 -1",
        outcome: { gold: 25, affinity: { beelzebub: -1 }, message: "別西卜的零用錢只有 3 銅板！他塞給你 25 金叫你閉嘴，然後默默記仇。" },
      },
    ],
  }),
  q({
    id: "witchPot",
    chapters: [1],
    title: "見習女巫機率魔藥鍋",
    icon: "jelly",
    line: "這位叫{hero}的客人！這鍋魔藥有 3/7 的機率讓你變強、4/7 的機率讓你拉肚子！要喝喝看嗎？",
    note: "森林裡一個戴歪帽子的見習女巫正在攪一鍋會冒愛心泡泡的藥。",
    choices: [
      {
        id: "drink",
        label: "一口乾了（擲骰 ≥ 6）",
        effect: "成功：回復 30 HP＋下場攻擊 +20%／失敗：-10 HP",
        risky: true,
        check: {
          target: 6,
          pass: { hp: 30, attack: 0.2, message: "魔藥化成一股暖流！回復 30 HP，下場戰鬥攻擊 +20%。" },
          fail: { hp: -10, message: "你跑了三趟草叢。-10 HP，女巫在筆記本上記下「失敗樣本 +1」。" },
        },
      },
      {
        id: "calc",
        label: "幫她把機率算清楚",
        effect: "回復 10 HP・下場戰鬥護盾 +12",
        outcome: { hp: 10, shield: 12, message: "你教她期望值的寫法，她感動地送你一瓶「穩定版」：回復 10 HP，下場開場護盾 +12。" },
      },
    ],
  }),
  q({
    id: "lostCourier",
    chapters: [1],
    title: "迷路魔王軍快遞員",
    icon: "mail",
    line: "{hero}大人，請問魔王城怎麼走？這個包裹寫著『極機密・別西卜專用』，晚到會被撒旦大人燒成灰……",
    note: "一隻背著大紙箱的小惡魔蹲在路邊哭，箱子還在微微發出呼嚕聲。",
    choices: [
      {
        id: "deliver",
        label: "幫忙指路，保證準時送達",
        effect: "+15 金幣・撒旦 +1",
        outcome: { gold: 15, affinity: { satan: 1 }, message: "包裹準時送達！撒旦的感謝函附上 15 金幣與一枚愛心貼紙。" },
      },
      {
        id: "open",
        label: "偷偷拆開看看",
        effect: "下場護盾 +15・別西卜 +1・撒旦 -1",
        risky: true,
        outcome: { shield: 15, affinity: { beelzebub: 1, satan: -1 }, message: "裡面是別西卜的備用貓咪頸枕！你幫他先拿去曬太陽（別西卜 +1），撒旦知道後很不爽（撒旦 -1）。" },
      },
    ],
  }),
  q({
    id: "peepBarrier",
    chapters: [2],
    title: "露天混浴偷窺結界",
    icon: "glasses",
    line: "這道結界是撒旦大人親手架的，誰敢偷看別西卜泡湯，眼睛就會變成愛心形狀！",
    note: "溫泉邊豎著一塊牌子：「狗仔與單身魔物禁止進入」。結界有一道小裂縫。",
    choices: [
      {
        id: "fix",
        label: "幫忙補好結界",
        effect: "-5 HP・別西卜 +1・撒旦 +1",
        outcome: { hp: -5, affinity: { beelzebub: 1, satan: 1 }, message: "你被結界電了一下（-5 HP），但兩位都對你點頭致謝。" },
      },
      {
        id: "sell",
        label: "把裂縫位置賣給狗仔",
        effect: "+35 金幣・撒旦 -2・別西卜 -1",
        risky: true,
        outcome: { gold: 35, affinity: { satan: -2, beelzebub: -1 }, message: "狗仔付了 35 金。你聽見遠方傳來撒旦的咆哮……" },
      },
    ],
  }),
  q({
    id: "herald",
    chapters: [2, 3],
    title: "撒旦傳令官秘密交接",
    icon: "crown",
    line: "噓……{hero}，撒旦大人最近吃醋吃到睡不著，聽說有本《愛妻解鎖 108 姿勢（？）全圖鑑》能救他……你有嗎？",
    note: "一隻戴單片眼鏡的蝙蝠傳令官在樹蔭下壓低聲音，翅膀裡夾著一張皺巴巴的情書草稿。",
    choices: [
      {
        id: "deliver",
        label: "交付《愛妻解鎖 108 姿勢（？）全圖鑑》",
        effect: "撒旦好感暴升 MAX・解除魔物傷害加倍・魔物改用愛心閃光攻擊",
      },
      {
        id: "letter",
        label: "幫傳令官修改情書",
        effect: "撒旦 +1・回復 10 HP",
        outcome: { hp: 10, affinity: { satan: 1 }, message: "你把「我愛你」改成「本王的全世界」，傳令官感動到倒掛著哭。撒旦 +1，回復 10 HP。" },
      },
    ],
  }),
  q({
    id: "coinStall",
    chapters: [2, 3],
    title: "阿財雙面撒旦硬幣攤",
    icon: "dice",
    line: "{hero}，猜正反面！猜中兩倍奉還！（小聲：兩面都印撒旦大人，P(反面) = 0）",
    note: "阿財在路邊擺了一張小桌子，桌上一枚閃閃發亮的硬幣，兩面都是撒旦的帥臉。",
    choices: [
      {
        id: "heads",
        label: "花 20 金押正面",
        effect: "必勝：拿回 40 金・撒旦 +1（他很喜歡自己的臉）",
        cost: 20,
        outcome: { gold: 40, affinity: { satan: 1 }, message: "正面！又是正面！你看穿了期望值，淨賺 20 金。撒旦覺得你品味很好。" },
      },
      {
        id: "expose",
        label: "當場揭穿雙面硬幣",
        effect: "+10 金幣・解鎖【高中數學學霸】",
        risky: true,
        outcome: { gold: 10, achievements: ["mathWhiz"], message: "「這枚硬幣兩面都是正面，P(反面) = 0！」阿財塞給你 10 金叫你小聲點。" },
      },
    ],
  }),
  q({
    id: "runawayPillow",
    chapters: [1, 2],
    title: "離家出走貓咪頸枕",
    icon: "bag",
    line: "喵……（頸枕上貼著紙條：『別西卜每天流口水在我身上，我要去流浪。』）",
    note: "一顆紫色貓咪頸枕在路邊滾來滾去，看起來很有個性。",
    choices: [
      {
        id: "return",
        label: "把它抱回去還給別西卜",
        effect: "別西卜 +2・解鎖【貓咪頸枕的真正主人】",
        outcome: { affinity: { beelzebub: 2 }, achievements: ["pillowOwner"], message: "別西卜一把抱住頸枕蹭蹭：「{hero}，你是本王的恩人！」" },
      },
      {
        id: "nap",
        label: "自己拿來睡個午覺",
        effect: "回復 30 HP・別西卜 -1",
        risky: true,
        outcome: { hp: 30, affinity: { beelzebub: -1 }, message: "好軟……你睡到流口水，回復 30 HP。別西卜在遠方打了個噴嚏。" },
      },
    ],
  }),
  q({
    id: "monkeyGamble",
    chapters: [2],
    title: "溫泉猴子大數法則賭局",
    icon: "cards",
    line: "{hero}！賭一把就是運氣，賭一千把就是數學！要玩一把還是十把？吱吱！",
    note: "一群泡湯泡到滿臉通紅的猴子，圍著木桶擲骰子賭溫泉饅頭。",
    choices: [
      {
        id: "many",
        label: "連賭十把（大數法則）",
        effect: "穩定回歸期望值：+10 金・解鎖【高中數學學霸】",
        outcome: { gold: 10, achievements: ["mathWhiz"], message: "十把下來剛好回歸期望值，淨賺 10 金。猴子們崇拜地看著你的計算紙。" },
      },
      {
        id: "once",
        label: "梭哈一把（擲骰 ≥ 8）",
        effect: "成功：+40 金幣／失敗：-15 金幣",
        risky: true,
        check: {
          target: 8,
          pass: { gold: 40, message: "梭哈成功！猴子們把 40 金幣跟一顆饅頭推給你。" },
          fail: { gold: -15, message: "猴子們歡呼著搶走你 15 金幣。這就是小樣本的殘酷。" },
        },
      },
    ],
  }),
  q({
    id: "videoCall",
    chapters: [2, 3],
    title: "莉莉絲遠端視訊查勤",
    icon: "mail",
    line: "{hero}，進度報告呢？父王的簽名呢？本宮看你在溫泉裡泡得很開心嘛～",
    note: "一顆水晶球浮在半空，莉莉絲的臉占滿整個畫面，背景是堆成山的公文。",
    choices: [
      {
        id: "report",
        label: "立正站好認真匯報",
        effect: "莉莉絲 +1・下場攻擊 +10%",
        outcome: { attack: 0.1, affinity: { lilith: 1 }, message: "莉莉絲滿意地點頭：「很好，加班費照算。」你幹勁滿滿，下場攻擊 +10%。" },
      },
      {
        id: "lag",
        label: "「喂？訊號不好……」",
        effect: "回復 20 HP・莉莉絲 -1",
        risky: true,
        outcome: { hp: 20, affinity: { lilith: -1 }, message: "你掛斷視訊，悠哉泡湯回復 20 HP。水晶球裂了一條縫——莉莉絲記住你了。" },
      },
    ],
  }),
  q({
    id: "bayesBath",
    chapters: [2],
    title: "混浴貝葉斯湯藥",
    icon: "jelly",
    line: "本湯驗出『戀愛腦陽性』準確率 90%！但全村只有 1% 的人真的戀愛腦喔～",
    note: "溫泉旅館的櫃台擺著一瓶試紙，泡過的人試紙全變粉紅色。你的也是。",
    choices: [
      {
        id: "bayes",
        label: "用貝氏定理冷靜計算",
        effect: "P(真戀愛腦 | 陽性) ≈ 8%・回復 20 HP・解鎖【條件機率大師】",
        outcome: { hp: 20, achievements: ["conditional"], message: "0.9×0.01 ÷ (0.9×0.01 + 0.1×0.99) ≈ 8%！你鬆了一口氣，回復 20 HP。真正 100% 陽性的只有撒旦。" },
      },
      {
        id: "drink",
        label: "管他的直接喝解藥（擲骰 ≥ 6）",
        effect: "成功：回復 35 HP／失敗：-8 HP",
        risky: true,
        check: {
          target: 6,
          pass: { hp: 35, message: "解藥意外好喝，回復 35 HP！" },
          fail: { hp: -8, message: "那是洗澡水。-8 HP。" },
        },
      },
    ],
  }),
  q({
    id: "seating",
    chapters: [3],
    title: "女僕長婚禮座位表難題",
    icon: "book",
    line: "婚禮主桌只剩一個位子……莉莉絲殿下、阿財、還是{hero}大人？排錯了撒旦大人會暴走的！",
    note: "骷髏女僕長抱著一疊座位表，眼窩裡的火焰快熄滅了。",
    choices: [
      {
        id: "lilith",
        label: "把莉莉絲排進主桌",
        effect: "莉莉絲 +1・撒旦 -1",
        outcome: { affinity: { lilith: 1, satan: -1 }, message: "莉莉絲很滿意能坐在父王旁邊監督簽名。撒旦嘟囔：「那是本王的位子。」" },
      },
      {
        id: "self",
        label: "把自己排在別西卜旁邊",
        effect: "別西卜 +1・撒旦 -2・成為全場電燈泡",
        risky: true,
        outcome: { affinity: { beelzebub: 1, satan: -2 }, message: "別西卜開心地拍拍旁邊的椅子。撒旦的眼神可以把你烤成棉花糖。" },
      },
    ],
  }),
  q({
    id: "macaron",
    chapters: [3],
    title: "寢宮草莓馬卡龍誘惑",
    icon: "jelly",
    line: "這盤是撒旦大人親手烤給別西卜的，偷吃一顆……應該不會被發現吧？",
    note: "寢宮外的小桌上擺著一座粉紅馬卡龍塔，旁邊寫著「♡ 給親愛的 ♡」。",
    choices: [
      {
        id: "resist",
        label: "忍住，替撒旦守住馬卡龍",
        effect: "撒旦 +1・下場戰鬥護盾 +20",
        outcome: { shield: 20, affinity: { satan: 1 }, message: "你像門神一樣站好。撒旦經過時拍拍你：「不錯。」下場開場護盾 +20。" },
      },
      {
        id: "eat",
        label: "偷吃一顆",
        effect: "回復 30 HP・撒旦 -1",
        risky: true,
        outcome: { hp: 30, affinity: { satan: -1 }, message: "好吃到靈魂出竅，回復 30 HP！塔少了一層，撒旦數得出來。" },
      },
    ],
  }),
  q({
    id: "bobaGoddess",
    chapters: [2, 3],
    title: "罷工中的珍奶機率女神",
    icon: "dice",
    line: "{hero}！本女神罷工中！除非有人請我喝珍奶，不然今天的骰子都不擲了！（躺平）",
    note: "機率女神穿著睡衣躺在雲朵上，舉著「調漲珍奶預算」的抗議牌。",
    choices: [
      {
        id: "bribe",
        label: "花 15 金買珍奶賄賂神明",
        effect: "下場第一招 ×2 強效＋攻擊 +15%・解鎖【珍奶賄賂神明】",
        cost: 15,
        outcome: { empower: true, attack: 0.15, achievements: ["bobaBribe"], message: "女神吸了一大口珍珠：「好，本女神復工！」下場第一招 ×2 強效，攻擊 +15%。" },
      },
      {
        id: "strike",
        label: "跟女神一起躺平",
        effect: "回復 25 HP",
        outcome: { hp: 25, message: "你們一起看雲。你回復 25 HP，女神說你是她的罷工好夥伴。" },
      },
    ],
  }),
]);
