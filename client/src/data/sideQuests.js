/**
 * v7「1_奇遇支線總表(39則)」— every side event, declarative.
 *
 * `code` is the sheet's id (SQ-01…SQ-36, WD-01…WD-03). A choice carries one of
 *   outcome                          always happens
 *   check { target, pass, fail }     two dice ≥ target
 *   random [a, b]                    50 / 50
 *   ifItem { key, yes, no }          depends on the bag
 * plus `cost` (gold paid up front). systems/roadEventEngine.js resolves the
 * outcome keys:
 *   gold, hp, hurt, maxHp, fullHeal, flatAttack, armor, affinity, items,
 *   randomItem, achievements, message ({hero} = the adventurer's name)
 *   buffs      one-shot buffs for the next battle (combatEngine applyEventBuffs)
 *   flags      run flags written on the player (honoredGuest, loanDue …)
 *   loot       { flat, pct } extra gold on the next victory
 *   fate       forced next rolls ("high" / "low" / "zero")
 *   longBuff   a damage bonus that lasts several fights
 *   fight      a forced battle right now; nextEncounter / extraFoe: the next one
 *   whenFull   replaces the outcome (and waives the cost) at full HP
 *   cleanse, revealHint, wedding
 *
 * `affinity.monsters` moves the 魔物好感度 of the chapter the event is met in
 * (中式／西式／日式), so the 限定 events and the three weddings hit their own.
 *
 * Affinity: the sheet's 「重要支線建議改為 +2～+3」 (MAX = 12 row) is applied to
 * the quests that the affinity sheet names as a character's main source; every
 * other quest keeps the number printed on the event sheet.
 */
const q = event =>
  Object.freeze({
    ...event,
    chapters: Object.freeze(event.chapters),
    choices: Object.freeze(event.choices.map(c => Object.freeze(c))),
  });

const ALL = [1, 2, 3];

export const SIDE_QUESTS = Object.freeze([
  // ---------------- 經典池 ----------------
  q({
    id: "kingWatch", code: "SQ-01", chapters: [1], icon: "crown",
    title: "別西卜的遠端摸魚委託",
    line: "喂，{hero}，幫我偷拍一張撒旦在寫小本本的糗照，別被莉莉絲發現。",
    note: "樹梢飛來一隻戴著紫色小領結的信鴿，帶來國王別西卜的密信。",
    choices: [
      {
        id: "a", label: "立刻執行偷拍任務",
        effect: "+15 金幣・別西卜 +2 · 下場戰鬥首回合手忙腳亂（點數 -1）", risky: true,
        outcome: { gold: 15, affinity: { beelzebub: 2 }, buffs: { firstTurnPoints: -1 }, achievements: ["paparazzi"], message: "喀擦！撒旦正在小本本上畫愛心。別西卜秒回一個「讚」並匯來 15 金幣——只是你做賊心虛，下場戰鬥首回合手忙腳亂（點數 -1）。" },
      },
      {
        id: "b", label: "順手把密信轉寄給莉莉絲打小報告",
        effect: "莉莉絲 +2・黑市灌鉛魔骰 ×1・回復 15 HP",
        outcome: { hp: 15, affinity: { lilith: 2 }, items: { bloodDie: 1 }, achievements: ["paparazzi"], message: "莉莉絲：「證據我收下了，呵呵。」回信裡夾著 1 顆【黑市灌鉛魔骰】與一包提神餅乾，回復 15 HP。" },
      },
    ],
  }),
  q({
    id: "sunglasses", code: "SQ-02", chapters: ALL, icon: "glasses",
    title: "單身魔物的抗閃光墨鏡委託",
    line: "撒旦大人跟別西卜國王在溫泉跟花園裡瘋狂放閃，粉紅愛心光波快把我們整團閃瞎了！{hero}，求求你幫我們買副抗閃光墨鏡！",
    note: "一隻戴著草帽的哥布林蹲在路邊哭訴。",
    choices: [
      {
        id: "a", label: "花 15 金幣幫魔物代購抗閃光墨鏡", cost: 15,
        effect: "跳過下一場小怪戰鬥（照領 15 金）＋護盾 15・本章魔物 +2",
        outcome: { flags: { escort: true }, buffs: { shield: 15 }, affinity: { monsters: 2 }, achievements: ["monsterSaviour"], message: "魔物們戴上墨鏡酷到不行，答應護送你：下一場小怪戰鬥直接放行（戰利品照領），再送你 15 點護盾！" },
      },
      {
        id: "b", label: "大喝一聲嚇跑魔物並摸走零錢", risky: true,
        effect: "+13 金幣，但被丟石頭 -8 HP・本章魔物 -1",
        outcome: { gold: 13, hurt: 8, affinity: { monsters: -1 }, message: "「哈！」魔物們尖叫著逃走，掉了 13 金幣——但逃跑前朝你丟石頭，-8 HP。" },
      },
    ],
  }),
  q({
    id: "cardsharp", code: "SQ-03", chapters: ALL, icon: "cards",
    title: "期望值老千骷髏兵",
    line: "猜猜紅心王后在哪裡？猜中送你護身符，猜錯留下 20 金幣！",
    note: "戴著禮帽的骷髏兵擺出三張撲克牌。你一眼看穿他把紅心藏在袖子裡：P(勝) = 0。",
    choices: [
      {
        id: "a", label: "明知必輸還是花 20 金幣下注", cost: 20, risky: true,
        effect: "錢沒了・機率女神 -2",
        outcome: { affinity: { goddess: -2 }, achievements: ["mathTeacherCries"], message: "你翻開——黑桃。再翻——還是黑桃。紅心根本不在桌上。這就是零機率的代價。" },
      },
      {
        id: "b", label: "洞察擲骰（雙骰 ≥ 6）當場抓包", risky: true,
        effect: "成功：【紅心王后護身符】＋機率女神 +2／失敗：-12 HP",
        check: {
          target: 6,
          pass: { items: { heartQueen: 1 }, affinity: { goddess: 2 }, achievements: ["mathWhiz"], message: "識破！你從骷髏袖口抽出紅心王后：獲得【紅心王后護身符】，本局攻擊有 20% 機率暴擊 ×1.5。" },
          fail: { hurt: 12, message: "你看漏了袖口！老千趁亂偷襲，-12 HP，然後捲走折疊桌跑了。" },
        },
      },
    ],
  }),
  q({
    id: "slimeCombo", code: "SQ-04", chapters: [1], icon: "jelly",
    title: "史萊姆的排列組合算術題",
    line: "從我們五隻裡選 3 隻組成戰隊！答對有幾種組合方式，我們就幫 {hero} 加油！",
    note: "五隻不同顏色的史萊姆擋在路中間，表情非常認真。",
    choices: [
      {
        id: "a", label: "秒答「C(5,3) = 10 種組合！」",
        effect: "回復 25 HP・下場戰鬥第一招 ×2 強效・機率女神 +2・魔物(中式) +1",
        outcome: { hp: 25, buffs: { empowerFirst: 1 }, affinity: { monsters: 1, goddess: 2 }, achievements: ["mathWhiz"], message: "「5×4×3 ÷ 3! = 10！」史萊姆崇拜地跳起應援舞：回復 25 HP，下一場戰鬥第一招技能 ×2 強效！" },
      },
      {
        id: "b", label: "隨便亂猜「5 × 3 = 15 種！」",
        effect: "無獎勵也無懲罰",
        outcome: { message: "史萊姆集體無語，嘲笑你數學不及格後慢慢散開。" },
      },
    ],
  }),
  q({
    id: "pigeonExpress", code: "SQ-05", chapters: ALL, icon: "mail",
    title: "莉莉絲的飛鴿催簽快遞",
    line: "《王位放棄契約書》第 87 封催簽信！哥哥再不簽，本宮就親自過去按他的手指！",
    note: "一隻眼神兇狠的皇家獵鷹俯衝而下，腳上綁著催簽信，旁邊還附了一盒賄賂用的草莓馬卡龍。",
    choices: [
      {
        id: "a", label: "花 5 金幣偷吃裡面的草莓馬卡龍", cost: 5,
        effect: "回復 20 HP（滿血時不扣金幣，改為護盾 +20）",
        outcome: {
          hp: 20, message: "馬卡龍好好吃！回復 20 HP。獵鷹啄走 5 金幣當封口費。",
          whenFull: { buffs: { shield: 20 }, message: "你已經滿血，糖分直接化成鬥志：下場戰鬥護盾 +20！獵鷹看你吃得開心，沒收錢。" },
        },
      },
      {
        id: "b", label: "幫獵鷹順毛並替莉莉絲蓋上加急印章",
        effect: "+13 金幣・莉莉絲 +2・下場戰鬥攻擊 +10%",
        outcome: { gold: 13, affinity: { lilith: 2 }, buffs: { attackBonus: 0.1 }, message: "加急印章「砰」地蓋下！莉莉絲匯來 13 金幣小費，你的催簽鬥志讓下場戰鬥攻擊 +10%。" },
      },
    ],
  }),
  // ---------------- 全章節・隨機擴充池 ----------------
  q({
    id: "staffTrip", code: "SQ-06", chapters: ALL, icon: "bag",
    title: "魔王城員工旅遊團",
    line: "撒旦大人批准的帶薪休假喔！{hero} 來來來，幫我們拍大合照！",
    note: "一群戴著夏威夷花圈的史萊姆與小惡魔正在樹蔭下野餐。",
    choices: [
      {
        id: "a", label: "幫忙拍美照並上傳王國社群",
        effect: "+8 金幣・別西卜 +2・撒旦 +1・本章魔物 +1",
        outcome: { gold: 8, affinity: { monsters: 1, beelzebub: 2, satan: 1 }, message: "照片一小時破萬讚！別西卜與撒旦都把 {hero} 當成優秀旅遊部落客，+8 金幣業配費。" },
      },
      {
        id: "b", label: "趁大家吃三明治時偷拿豪華野餐籃", risky: true,
        effect: "回復 25 HP · 下場戰鬥首回合攻擊 -20%・本章魔物 -1",
        outcome: { affinity: { monsters: -1 }, hp: 25, buffs: { firstTurnDamage: -0.2 }, message: "整籃吃光，回復 25 HP！只是吃太飽・行動遲緩：下場戰鬥首回合攻擊 -20%。" },
      },
    ],
  }),
  q({
    id: "ledger", code: "SQ-07", chapters: ALL, icon: "book",
    title: "莉莉絲的秘密財務報表",
    line: "冒險者出差費預算：0 元；精神賠償金：從缺。",
    note: "樹洞裡卡著一袋掉出來的皇室機密帳本，翻開第一頁就寫著 {hero} 的名字，讓人心寒。",
    choices: [
      {
        id: "a", label: "幫她把赤字帳目修漂亮並寄回王宮",
        effect: "莉莉絲 +3・【皇室報帳單】（下次黑市折抵 15 金）",
        outcome: { affinity: { lilith: 3 }, items: { expenseNote: 1 }, message: "帳目漂亮得像藝術品。莉莉絲：「哼，算你有點用。」附上一張【皇室報帳單】：下次在黑市折抵 15 金幣。" },
      },
      {
        id: "b", label: "直接摸走夾在帳本裡的私房錢", risky: true,
        effect: "+23 金幣・莉莉絲 -2 · 下一場戰鬥（關底 Boss 除外）皇家討債刺客加入",
        outcome: { gold: 23, affinity: { lilith: -2 }, flags: { extraFoe: "debtcollector" }, message: "+23 金幣！遠方傳來羽毛筆被捏斷的聲音……下一場戰鬥，皇家討債刺客會來湊熱鬧。" },
      },
    ],
  }),
  q({
    id: "witchPot", code: "SQ-08", chapters: ALL, icon: "jelly",
    title: "見習女巫的機率魔藥鍋",
    line: "喝一口，50% 變超強、50% 變青蛙，童叟無欺！",
    note: "一隻戴著歪斜巫師帽的貓頭鷹正在熬一鍋冒著七彩泡泡的魔藥，還對 {hero} 眨眨眼。",
    choices: [
      {
        id: "a", label: "二話不說一口乾掉！（雙骰 ≥ 6）", risky: true,
        effect: "成功：永久最大 HP +20／失敗：咕呱狀態（首回合只能蛙叫，閃避 +50%）",
        check: {
          target: 6,
          pass: { maxHp: 20, message: "渾身充滿力量！永久最大 HP +20。" },
          fail: { buffs: { croak: 1 }, message: "「咕呱？」下場戰鬥首回合你只能青蛙叫，不過閃避率 +50%。" },
        },
      },
      {
        id: "b", label: "拿出空瓶裝一點當投擲武器",
        effect: "獲得【不穩定機率炸彈】（隨機 1～45 傷害）",
        outcome: { items: { chanceBomb: 1 }, message: "瓶子一直在抖……獲得【不穩定機率炸彈】。" },
      },
    ],
  }),
  q({
    id: "lostCourier", code: "SQ-09", chapters: ALL, icon: "mail",
    title: "迷路的魔王軍快遞員",
    line: "請、請問『撒旦大人親啟・極機密』要往哪邊送……？",
    note: "一隻氣喘吁吁的小惡魔抱著粉紅色包裹，上面貼著「小心輕放・易碎戀愛心意」。",
    choices: [
      {
        id: "a", label: "好心指路並幫他貼正郵票",
        effect: "撒旦 +2・【迷你灌鉛骰】（下場戰鬥首回合點數 +2）・本章魔物 +1",
        outcome: { affinity: { monsters: 1, satan: 2 }, buffs: { firstTurnPoints: 2 }, message: "小惡魔感激涕零，塞給你一顆【迷你灌鉛骰】：下場戰鬥首回合點數 +2。" },
      },
      {
        id: "b", label: "趁小惡魔喝水時偷看包裹內容",
        effect: "笑到回復 30 HP",
        outcome: { hp: 30, message: "裡面是《哄愛哭別西卜睡覺的 50 首搖籃曲》！你笑到回復 30 HP，並默默記進八卦紀錄。" },
      },
    ],
  }),
  q({
    id: "vending", code: "SQ-10", chapters: ALL, icon: "dice",
    title: "古代骰子之神的自動販賣機",
    line: "投 10 金幣，轉一顆奇葩規則骰子。（本機不找零、不退貨）",
    note: "森林與遺蹟交界處，矗立著一台投幣式發光石碑，螢幕閃著「{hero}，今天要試手氣嗎？」",
    choices: [
      {
        id: "a", label: "投入 10 金幣轉一顆規則骰", cost: 10,
        effect: "隨機獲得【全奇數幸運符】或【全偶數暴擊章】（本局生效）",
        random: [
          { items: { oddCharm: 1 }, message: "喀啦——獲得【全奇數幸運符】：本局點數總和為奇數的技能傷害 +20%。" },
          { items: { evenSeal: 1 }, message: "喀啦——獲得【全偶數暴擊章】：本局點數總和為偶數的技能暴擊率 +20%。" },
        ],
      },
      {
        id: "b", label: "省錢不投幣，用力踹販賣機一腳", risky: true,
        effect: "50%：+13 金幣／50%：神罰防盜系統 -15 HP",
        random: [
          { gold: 13, message: "哐啷啷——震出 13 金幣！" },
          { hurt: 15, message: "嗶嗶嗶！神罰防盜系統啟動，-15 HP。" },
        ],
      },
    ],
  }),
  q({
    id: "hrOwl", code: "SQ-21", chapters: ALL, icon: "book",
    title: "勇者公會的「年終考績」面談",
    line: "請問 {hero} 本季的魔王討伐 KPI 進度為何？另外提醒，遲到超過 3 回合將取消全勤獎金喔。",
    note: "一隻戴著金絲眼鏡的貓頭鷹 HR 飛下來攔住你。",
    choices: [
      {
        id: "a", label: "認真匯報戰況並檢附收據",
        effect: "莉莉絲 +1・「優良社畜」（下場戰鬥金幣 +20%）",
        outcome: { affinity: { lilith: 1 }, loot: { pct: 0.2 }, message: "收據編號整齊、附件齊全！HR 給你一枚「優良社畜」徽章：下場戰鬥金幣 +20%。" },
      },
      {
        id: "b", label: "直接塞給牠一袋金幣封口", cost: 15,
        effect: "回復 25 HP",
        outcome: { hp: 25, flags: { knowsTheRules: true }, message: "貓頭鷹收下信封，附贈一次肩頸按摩：回復 25 HP。（黑市商人聽說之後，笑你「很懂職場潛規則」。）" },
      },
    ],
  }),
  q({
    id: "sampleSweeper", code: "SQ-22", chapters: ALL, icon: "dice",
    title: "迷路的「樣本空間」清潔工",
    line: "每天都有非酋把點數撒滿地，害我掃不完。",
    note: "一隻拿著大掃把的哥布林正把掉在地上的 0 點和 1 點骰子掃進垃圾袋。",
    choices: [
      {
        id: "a", label: "幫忙一起撿骰子做環保",
        effect: "「好人好報」：下場戰鬥首次擲出 ≤ 3 時自動 +2・本章魔物 +1",
        outcome: { affinity: { monsters: 1 }, buffs: { goodDeed: 1 }, message: "地板亮得能照鏡子！獲得「好人好報」：下場戰鬥首次擲出 3 點以下會自動 +2。" },
      },
      {
        id: "b", label: "偷偷撿一顆看起來比較亮的骰子",
        effect: "獲得【撿來的奇葩骰】（隨機 1 或 6 點）",
        outcome: { items: { oddDie: 1 }, message: "獲得【撿來的奇葩骰】：不是 1 就是 6，純看臉。" },
      },
    ],
  }),
  q({
    id: "spoilerBard", code: "SQ-23", chapters: ALL, icon: "book",
    title: "吟遊詩人的「防劇透」警告",
    line: "你想不想花 10 金幣，提前聽一點八卦劇透？",
    note: "抱著魯特琴的精靈詩人神神秘秘地湊過來。",
    choices: [
      {
        id: "a", label: "花 10 金幣聽一點小提示", cost: 10,
        effect: "揭示一項未解鎖成就・下場戰鬥護盾 +10",
        outcome: { buffs: { shield: 10 }, revealHint: true, message: "詩人壓低聲音唱了一段，你還順便練成「劇透防禦」：下場戰鬥護盾 +10。" },
      },
      {
        id: "b", label: "捂住耳朵大喊「不聽不聽！」",
        effect: "「純粹冒險心」：下場戰鬥暴擊率 +10%",
        outcome: { buffs: { critBonus: 0.1 }, message: "你保住了 10 金幣和純粹的冒險心：下場戰鬥暴擊率 +10%。" },
      },
    ],
  }),
  q({
    id: "surveyBox", code: "SQ-24", chapters: ALL, icon: "mail",
    title: "魔界客服中心的滿意度調查",
    line: "填寫本問卷，即有機會抽中『免死金牌』一張（中獎率 0.01%）。",
    note: "地上冒出一個發光的「客服意見箱」。",
    choices: [
      {
        id: "a", label: "認真填寫並給撒旦五星好評",
        effect: "撒旦 +1・+5 金幣",
        outcome: { gold: 5, affinity: { satan: 1 }, message: "「服務親切、披風飄逸。」撒旦把好評裱框，寄來 5 金幣感謝禮。" },
      },
      {
        id: "b", label: "怒寫一頁抱怨「BOSS 血太厚」", risky: true,
        effect: "回復 20 HP · 下場戰鬥敵人攻擊 +10%",
        outcome: { hp: 20, buffs: { enemyAttack: 0.1 }, message: "發洩完神清氣爽，回復 20 HP！不過客服已把客訴轉給下一組敵人，牠們很火大（攻擊 +10%）。" },
      },
    ],
  }),
  // ---------------- 第一章・森林限定 ----------------
  q({
    id: "coinStall", code: "SQ-13", chapters: [1], icon: "dice",
    title: "阿財的「絕對公平」硬幣攤",
    line: "一面國王、一面魔王，猜中翻倍！但本哥布林用的是『雙面都是撒旦』的作弊幣喔！",
    note: "黑市哥布林阿財在樹樁上擺出兩枚金幣，誠實得令人害怕。",
    choices: [
      {
        id: "a", label: "明知必輸還是猜別西卜面", cost: 15, risky: true,
        effect: "花 15 金幣，錢沒了・機率女神 -2",
        outcome: { affinity: { goddess: -2 }, achievements: ["leek"], message: "叮——撒旦面。「阿財都坦白作弊了你還信？」15 金幣就這樣被割走了。" },
      },
      {
        id: "b", label: "順著他的話猜撒旦面", cost: 15,
        effect: "花 15 金幣，贏得 +23 金幣・撒旦 +2・機率女神 +2",
        outcome: { gold: 23, affinity: { satan: 2, goddess: 2 }, achievements: ["mathWhiz"], message: "「居然有人聽得懂條件機率 P(A|B) = 1！」阿財大驚，乖乖吐出 23 金幣。" },
      },
    ],
  }),
  q({
    id: "runawayPillow", code: "SQ-14", chapters: [1], icon: "bag",
    title: "離家出走的皇家貓咪頸枕",
    line: "（頸枕努力地往前跳了一下，又一下……）",
    note: "草叢裡有一顆會自己跳動的「紫色貓咪頸枕」。原來別西卜昨晚翻身時把它踢下馬車，它正想爬回主人身邊，看到 {hero} 就停下來求救。",
    choices: [
      {
        id: "a", label: "花 10 金幣買罐貓草安撫並打包帶走", cost: 10,
        effect: "【御用貓咪頸枕】・別西卜 +3・最終戰場邊加油回血",
        outcome: { items: { royalPillow: 1 }, affinity: { beelzebub: 3 }, message: "頸枕安心地呼嚕起來。獲得【御用貓咪頸枕】：最終戰別西卜會在場邊幫你喊加油回血。" },
      },
      {
        id: "b", label: "自己戴在脖子上睡午覺", risky: true,
        effect: "回復 35 HP・別西卜 -2",
        outcome: { hp: 35, affinity: { beelzebub: -2 }, achievements: ["pillowOwner"], message: "太舒服了！回復 35 HP。但頸枕沾滿你的口水，遠方傳來別西卜的悲鳴。" },
      },
    ],
  }),
  q({
    id: "treant", code: "SQ-25", chapters: [1], icon: "bag",
    title: "樹妖的「對稱性」強迫症",
    line: "左邊樹枝有 7 朵香菇，右邊只有 4 朵！你不幫我摘到左右對稱，我就不讓路！",
    note: "一棵長滿蘑菇的老樹精攔住去路，看起來快崩潰了。",
    choices: [
      {
        id: "a", label: "細心摘掉左邊多餘的 3 朵香菇",
        effect: "【森林祝福護符】：永久最大 HP +10・魔物(中式) +1",
        outcome: { affinity: { monsters: 1 }, maxHp: 10, message: "7 − 3 = 4！樹妖滿意到開花，送你【森林祝福護符】：永久最大 HP +10。" },
      },
      {
        id: "b", label: "全部搖下來塞進背包當晚餐", risky: true,
        effect: "+10 金幣・回復 15 HP，但扣 8 HP・魔物(中式) -1",
        outcome: { affinity: { monsters: -1 }, gold: 10, hp: 15, hurt: 8, message: "香菇大豐收！+10 金幣、回復 15 HP，不過屁股被樹枝狠狠打了一下，-8 HP。" },
      },
    ],
  }),
  q({
    id: "nutLoan", code: "SQ-26", chapters: [1], icon: "bag",
    title: "森林松鼠的「堅果分期付款」",
    line: "現在吃下這顆黃金松果補滿活力，下個關卡只要連本帶利還我們 30 金幣喔！",
    note: "三隻戴著領帶的小松鼠擺攤賣補給品，合約上已經印好 {hero} 的名字，字很小。",
    choices: [
      {
        id: "a", label: "先吃再說，簽下分期契約", risky: true,
        effect: "回復 40 HP · 進入第二章時扣 30 金幣（不夠則扣 15 HP）",
        outcome: { hp: 40, flags: { loanDue: true }, message: "回復 40 HP！小松鼠笑咪咪地收好合約：第二章見。" },
      },
      {
        id: "b", label: "拒絕高利貸，轉頭就走",
        effect: "「理財達人」：下場戰利品 +5 金幣",
        outcome: { loot: { flat: 5 }, message: "現金流健康！獲得「理財達人」稱號：下場戰利品 +5 金幣。" },
      },
    ],
  }),
  q({
    id: "picnicMenu", code: "SQ-27", chapters: [1], icon: "book",
    title: "別西卜遺落的「野餐菜單草稿」",
    line: "（最後一行）絕對不准撒旦念我太胖。",
    note: "草叢裡飄著一張沾滿果醬的羊皮紙，寫著國王想在蜜月第一站吃的 20 道宵夜。",
    choices: [
      {
        id: "a", label: "偷偷把紙條收好幫他保密",
        effect: "別西卜 +1・【野生草莓糖】",
        outcome: { affinity: { beelzebub: 1 }, items: { wildCandy: 1 }, message: "你把秘密收進口袋，裡面剛好夾著 1 顆【野生草莓糖】（戰鬥中回 15 HP）。" },
      },
      {
        id: "b", label: "在旁邊批註「建議減糖少鹽」",
        effect: "撒旦 +1",
        outcome: { affinity: { satan: 1 }, buffs: { gloom: 1 }, message: "撒旦覺得你很關心國王健康。別西卜則會在下一場戰鬥開場時，哀怨地嘆一口氣。" },
      },
    ],
  }),
  q({
    id: "parrot", code: "SQ-28", chapters: [1], icon: "jelly",
    title: "會學人說話的迷霧鸚鵡",
    line: "國王萬歲！王位是莉莉絲的！撒旦是大笨蛋！",
    note: "樹梢上一隻彩色鸚鵡喊個不停，聲音大到整個森林都在迴盪。",
    choices: [
      {
        id: "a", label: "教牠改喊「冒險者最帥！」",
        effect: "下場戰鬥敵人困惑 1 回合（攻擊 -15%）",
        outcome: { buffs: { enemyConfused: 1 }, message: "「{hero} 最帥！」鸚鵡決定跟你一回合，敵人會聽不懂你在帥什麼。" },
      },
      {
        id: "b", label: "丟一塊麵包叫牠閉嘴", cost: 5,
        effect: "「耳根清淨」：下場戰鬥首回合點數 +1",
        outcome: { buffs: { firstTurnPoints: 1 }, message: "世界安靜了。「耳根清淨」：下場戰鬥首回合點數 +1。" },
      },
    ],
  }),
  // ---------------- 第二章・溫泉限定 ----------------
  q({
    id: "peepBarrier", code: "SQ-11", chapters: [2], icon: "glasses",
    title: "露天混浴的偷窺結界",
    line: "腰再低一點……對，吸氣～",
    note: "溫泉山谷深處升起一道粉紅色愛心結界，傳來撒旦幫別西卜做「雙人瑜珈拉筋」的指導聲，閃光強到連岩石都在發燙。",
    choices: [
      {
        id: "a", label: "戴上墨鏡（若有）或閉眼快速通過", risky: true,
        effect: "有【抗閃光墨鏡】：+10 金幣／沒有：-10 HP",
        ifItem: {
          key: "sunglasses",
          yes: { gold: 10, message: "墨鏡一戴，誰都不愛。你安然通過，還撿到 10 金幣。" },
          no: { hurt: 10, message: "就算閉著眼睛還是被閃光燙傷，-10 HP。" },
        },
      },
      {
        id: "b", label: "大喊「國王快出來批公文！」", risky: true,
        effect: "撒旦 -2・別西卜 -1・立即進入強制戰鬥",
        outcome: { affinity: { satan: -2, beelzebub: -1 }, fight: "angryguard", message: "粉紅結界「啪」地碎掉。撒旦：「把那個聲音給我處理掉！」怒火溫泉衛兵衝了出來！" },
      },
    ],
  }),
  q({
    id: "monkeyGamble", code: "SQ-15", chapters: [2], icon: "dice",
    title: "溫泉猴子的大數法則賭局",
    line: "吱吱！猜小鴨在哪一桶，玩越多次越接近期望值！",
    note: "三隻泡在溫泉裡的猴妖正在玩木桶猜小鴨，旁邊貼著一張寫滿大數法則算式的木牌。",
    choices: [
      {
        id: "a", label: "連玩 3 局驗證大數法則", cost: 20,
        effect: "花 20 金幣，贏回 +28 金幣・下場戰鬥技能冷卻 -1",
        outcome: { gold: 28, buffs: { cooldownCut: 1 }, message: "三局下來，你贏回 28 金幣，還進入「冷靜推演」：下場戰鬥技能冷卻 -1 回合。" },
      },
      {
        id: "b", label: "直接掀翻三個木桶搶小鴨", risky: true,
        effect: "【尖叫黃色小鴨】· 下場遭溫泉猴妖復仇隊圍毆・魔物(西式) -1",
        outcome: { items: { screamDuck: 1 }, affinity: { monsters: -1 }, flags: { nextEncounter: "revengemonkeys" }, message: "獲得【尖叫黃色小鴨】！身後傳來「吱————！」，猴妖復仇隊已經在集合了。" },
      },
    ],
  }),
  q({
    id: "videoCall", code: "SQ-16", chapters: [2], icon: "mail",
    title: "莉莉絲的「遠端視訊查勤」水晶球",
    line: "我已經連續批了 72 小時公文！別西卜到底簽字了沒？！",
    note: "溫泉涼亭的水晶球突然亮起紅光，裡面出現黑眼圈超重的莉莉絲。",
    choices: [
      {
        id: "a", label: "把鏡頭轉向正在撒旦懷裡吃溫泉蛋的別西卜",
        effect: "莉莉絲 +2・+10 金幣・撒旦 -1・別西卜 -1",
        outcome: { gold: 10, affinity: { lilith: 2, satan: -1, beelzebub: -1 }, message: "莉莉絲氣到捏碎羽毛筆，但讚賞你的誠實，匯來 10 金幣加班津貼。" },
      },
      {
        id: "b", label: "用泥巴糊住水晶球假裝訊號不良",
        effect: "莉莉絲 -1・別西卜 +2・撒旦 +1・護盾 +25",
        outcome: { affinity: { lilith: -1, beelzebub: 2, satan: 1 }, buffs: { shield: 25 }, message: "「喂？喂？！」畫面斷了。別西卜與撒旦感激你的神助攻，送你【溫泉舒緩護盾】+25。" },
      },
    ],
  }),
  q({
    id: "bayesBath", code: "SQ-17", chapters: [2], icon: "jelly",
    title: "混浴池的神秘「貝葉斯湯藥」",
    line: "已知泡進去會變強的機率是 70%，在泡完臉紅的前提下，變強的條件機率是多少？",
    note: "一口冒著粉紅與深紫雙色泡泡的古代秘湯，旁邊立著一塊出考題的石碑。",
    choices: [
      {
        id: "a", label: "直接跳進去泡湯！（雙骰 ≥ 7）", risky: true,
        effect: "成功：永久攻擊力 +3・回滿 HP・機率女神 +2／失敗：下場戰鬥開局暈眩 1 回合",
        check: {
          target: 7,
          pass: { flatAttack: 3, fullHeal: true, affinity: { goddess: 2 }, message: "P(變強｜臉紅) 成立！永久攻擊力 +3，HP 全滿。" },
          fail: { buffs: { stunned: 1 }, message: "你只有臉紅，沒有變強。泡太久頭暈：下場戰鬥開局暈眩 1 回合。" },
        },
      },
      {
        id: "b", label: "只舀一瓢湯水裝進水壺",
        effect: "【秘湯能量飲】（戰鬥中回復 30 HP）",
        outcome: { items: { onsenDrink: 1 }, message: "獲得【秘湯能量飲】：戰鬥中隨時回復 30 HP。" },
      },
    ],
  }),
  q({
    id: "kappaScrub", code: "SQ-29", chapters: [2], icon: "bag",
    title: "溫泉街的「擦背大叔」考驗",
    line: "少年仔，要不要體驗正宗古法去角質？撐過三回合送你秘傳護體神功！",
    note: "一隻肌肉發達的溫泉河童拿著大菜瓜布走過來。",
    choices: [
      {
        id: "a", label: "咬牙接受特訓（雙骰 ≥ 7）", risky: true,
        effect: "成功：永久受到傷害 -1／失敗：-10 HP",
        check: {
          target: 7,
          pass: { armor: 1, message: "皮膚滑到連蒼蠅都站不住！獲得永久「滑溜皮膚」：受到傷害 -1。" },
          fail: { hurt: 10, message: "搓太用力，全身紅通通，-10 HP。" },
        },
      },
      {
        id: "b", label: "禮貌婉拒，只要一杯溫泉牛奶",
        effect: "回復 20 HP",
        outcome: { hp: 20, message: "免費喝到冰牛奶，手叉腰一口乾掉，回復 20 HP。" },
      },
    ],
  }),
  q({
    id: "bathSign", code: "SQ-30", chapters: [2], icon: "bag",
    title: "歪掉的「露天溫泉男女湯」木牌",
    line: "所以我到底要走哪一邊啦！",
    note: "一陣怪風把「男湯／女湯／魔物湯」的指示牌吹歪了，後面排隊的哥布林跟貴族史萊姆快吵起來。",
    choices: [
      {
        id: "a", label: "幫忙重新掛正並畫上可愛圖示",
        effect: "+10 金幣・【乾淨浴衣】（下場戰鬥護盾 +15）・魔物(西式) +1",
        outcome: { affinity: { monsters: 1 }, gold: 10, buffs: { shield: 15 }, message: "秩序恢復！+10 金幣小費，還拿到一件【乾淨浴衣】：下場戰鬥護盾 +15。" },
      },
      {
        id: "b", label: "惡作劇把牌子轉向魔王專屬 VIP 池", risky: true,
        effect: "+18 金幣 · 下場遭遇「被看光光的憤怒史萊姆」・魔物(西式) -1",
        outcome: { gold: 18, affinity: { monsters: -1 }, flags: { nextEncounter: "peepedslime" }, message: "溫泉鄉大混亂！你趁亂摸走 18 金幣，身後有一隻史萊姆氣到發紫。" },
      },
    ],
  }),
  q({
    id: "eggSpirit", code: "SQ-31", chapters: [2], icon: "jelly",
    title: "偷懶中的溫泉蛋守護靈",
    line: "拜託幫我算好 60 秒撈起來，算準了我分你兩顆。",
    note: "溫泉源頭的小地藏正在用毛巾敷眼睛，旁邊一鍋溫泉蛋快煮老了。",
    choices: [
      {
        id: "a", label: "精準讀秒撈起完美半熟蛋",
        effect: "回復 35 HP・解除所有負面狀態",
        outcome: { hp: 35, cleanse: true, message: "完美溫泉蛋入口即化：回復 35 HP，負面狀態一掃而空。" },
      },
      {
        id: "b", label: "不小心聊太嗨，煮成鐵蛋",
        effect: "【超硬溫泉鐵蛋】×2（戰鬥中 25 點固定傷害）",
        outcome: { items: { ironEgg: 2 }, message: "敲起來有金屬聲。獲得 2 顆【超硬溫泉鐵蛋】，當暗器剛剛好。" },
      },
    ],
  }),
  q({
    id: "petalCrisis", code: "SQ-32", chapters: [2], icon: "bag",
    title: "撒旦的「浪漫花瓣」採購危機",
    line: "魔王大人要求今晚的玫瑰花浴『只能放單數片花瓣』，我數到第 999 片忘記了！",
    note: "撒旦的手下小惡魔抱著頭，周圍全是花瓣。",
    choices: [
      {
        id: "a", label: "幫他數好最後 10 片",
        effect: "撒旦 +1・+13 金幣・魔物(西式) +1",
        outcome: { gold: 13, affinity: { monsters: 1, satan: 1 }, message: "1009，單數！小惡魔感激地塞給你 13 金幣封口費。" },
      },
      {
        id: "b", label: "教他「直接抓兩大把丟進去就好」",
        effect: "「霸氣側漏」：下場戰鬥首回合傷害 +20%",
        outcome: { buffs: { firstTurnDamage: 0.2 }, message: "省事又帥氣！「霸氣側漏」：下場戰鬥首回合傷害 +20%。" },
      },
    ],
  }),
  // ---------------- 隱藏連鎖・稀有彩蛋 ----------------
  q({
    id: "herald", code: "SQ-12", chapters: [2, 3], icon: "mail",
    title: "撒旦傳令官的秘密交接",
    line: "請問這附近……有沒有能排解大人與國王之間尷尬氣氛的戀愛高人？",
    note: "一名穿著執事服的惡魔傳令官正在四處張望，目光停在 {hero} 身上。",
    choices: [
      {
        id: "deliver", label: "雙手奉上《愛妻解鎖 108 姿勢（？）全圖鑑》",
        effect: "撒旦好感 MAX；若他正在吃醋，魔物傷害 ×2 解除。⚠️ 之後魔物改用愛心閃光：沒戴墨鏡，每次被打多扣 4 HP",
      },
      {
        id: "keep", label: "私藏秘笈不交出去", risky: true,
        effect: "錯過這次化解機會",
        outcome: { message: "傳令官失望地離開了。如果撒旦正在吃醋，魔物的怒火也不會停。" },
      },
    ],
  }),
  q({
    id: "bobaGoddess", code: "SQ-20", chapters: ALL, icon: "dice", rare: true,
    title: "罷工中的「機率女神本尊」",
    line: "每天幫你們算 49 種樣本空間累死了，請我喝杯珍奶，我就幫 {hero} 改運！",
    note: "路邊的自動販賣機旁蹲著一位穿著睡衣、正在喝珍珠奶茶的女神——竟然是序章那位腹黑機率女神本人！",
    choices: [
      {
        id: "a", label: "花 25 金幣請女神喝全糖珍奶", cost: 25,
        effect: "接下來 3 次擲骰必定 ≥ 10・女神啦啦隊入駐・機率女神 +3・之後擲出雙六，女神回禮【小沙必利】",
        outcome: { affinity: { goddess: 3 }, fate: ["high", "high", "high"], cheerleader: true, bobaTreated: true, achievements: ["bobaBribe"], message: "女神開心打個響指：接下來 3 次擲骰必定 10 點以上！她還換上睡衣啦啦隊裝，決定跟著你應援。" },
      },
      {
        id: "b", label: "吐槽她上班摸魚", risky: true,
        effect: "下一次擲骰強制 0 + 0・機率女神 -2",
        outcome: { affinity: { goddess: -2 }, fate: ["zero"], message: "女神氣噗噗：「我的期望值白教你了！」下一次擲骰強制變成 0 + 0 = 0。" },
      },
    ],
  }),
  // ---------------- 第三章・魔王城限定 ----------------
  q({
    id: "seating", code: "SQ-18", chapters: [3], icon: "book",
    title: "魔王軍女僕長的《婚禮座位表難題》",
    line: "魔王大人堅持要跟國王坐主桌同一張椅子，但這樣惡魔將軍跟人類使節排列組合會全部打架！",
    note: "骷髏女僕長抱著一疊座位表快哭了。",
    choices: [
      {
        id: "a", label: "幫她用排列組合算好安全座位表",
        effect: "【VIP 員工秘密通道鑰匙】（可跳過下一場精英戰）・撒旦 +2・魔物(日式) +1",
        outcome: { affinity: { monsters: 1, satan: 2 }, items: { vipKey: 1 }, message: "零衝突座位表完成！女僕長感激涕零，送你【VIP 員工秘密通道鑰匙】：下一場精英戰可以選擇跳過。" },
      },
      {
        id: "b", label: "故意把莉莉絲排在撒旦正對面", risky: true,
        effect: "+20 金幣 · 下場戰鬥敵人攻擊 +20%・魔物(日式) -1",
        outcome: { affinity: { monsters: -1 }, gold: 20, buffs: { enemyAttack: 0.2 }, message: "+20 金幣看熱鬧賞金！但修羅場的氣氛傳染給全體魔物：下場戰鬥敵人攻擊 +20%。" },
      },
    ],
  }),
  q({
    id: "macaron", code: "SQ-19", chapters: [3], icon: "bag",
    title: "寢宮走廊的「草莓馬卡龍誘惑」",
    line: "給最可愛的別西卜（偷吃者死）",
    note: "走廊銀盤上放著撒旦親手烤的限量愛心草莓馬卡龍，旁邊壓著一張紙條。",
    choices: [
      {
        id: "a", label: "一口吞掉三顆！", risky: true,
        effect: "回復 50 HP・全技能傷害 +25%（2 場）· 最終戰撒旦「護妻狂怒」",
        outcome: { hp: 50, longBuff: { label: "🍬 糖分超載", bonus: 0.25, battles: 2 }, flags: { satanWrath: true }, message: "糖分超載！回復 50 HP，全技能傷害 +25% 持續 2 場。遠處傳來撒旦數馬卡龍的聲音：「……少了三顆？」" },
      },
      {
        id: "b", label: "幫忙多放一顆愛心巧克力上去",
        effect: "撒旦 +3・最終戰撒旦全程攻擊 -15%",
        outcome: { affinity: { satan: 3 }, flags: { satanGift: true }, message: "撒旦感動到披風都在抖。最終戰他會心情太好、全程手軟：攻擊 -15%。" },
      },
    ],
  }),
  q({
    id: "carpetGolem", code: "SQ-33", chapters: [3], icon: "bag",
    title: "走廊上的「紅毯吸塵器」暴走",
    line: "逼逼逼！偵測到紅包！偵測到蝴蝶結！",
    note: "魔王城為了婚禮買的自動掃地魔像突然失控，到處吸走貴賓的蝴蝶結與紅包。",
    choices: [
      {
        id: "a", label: "衝上去按掉牠背後的開關",
        effect: "【魔像核心零件】（戰鬥中護盾 +20）・撒旦 +1",
        outcome: { affinity: { satan: 1 }, items: { golemCore: 1 }, message: "嗶——關機。獲得【魔像核心零件】：戰鬥中可換 20 點護盾。" },
      },
      {
        id: "b", label: "趁機把地上的紅包掃進自己口袋", risky: true,
        effect: "+18 金幣 · -10 HP",
        outcome: { gold: 18, hurt: 10, message: "+18 金幣！但魔像把你當成垃圾撞了一下，-10 HP。" },
      },
    ],
  }),
  q({
    id: "spyBee", code: "SQ-34", chapters: [3], icon: "mail",
    title: "莉莉絲的「遠端監控」小蜜蜂",
    line: "嗡嗡嗡——（鏡頭轉過來對準你）",
    note: "寢宮窗台上停著一隻戴著迷你耳麥的機械蜜蜂，顯然是莉莉絲派來確認別西卜到底準備回來上班沒的。",
    choices: [
      {
        id: "a", label: "對著鏡頭比讚回報「一切順利」",
        effect: "莉莉絲 +1・下場戰鬥開場回復 20 HP",
        outcome: { affinity: { lilith: 1 }, buffs: { healStart: 20 }, message: "蜜蜂閃了兩下綠燈。莉莉絲寄來「遠端贊助藥水」：下場戰鬥開場回復 20 HP。" },
      },
      {
        id: "b", label: "用婚禮喜餅把牠困在玻璃杯裡",
        effect: "別西卜 +1・最終戰首回合攻擊 +15%",
        outcome: { affinity: { beelzebub: 1 }, flags: { secretPact: true }, message: "蜜蜂吃喜餅吃到睡著。你與別西卜結成「秘密同盟」：最終戰首回合攻擊 +15%。" },
      },
    ],
  }),
  q({
    id: "lastCherry", code: "SQ-35", chapters: [3], icon: "jelly",
    title: "婚禮蛋糕師傅的「最後一顆櫻桃」",
    line: "這座五層大蛋糕只差頂端最後一顆糖漬櫻桃了！但我手太抖不敢放，勇者大人你來放吧！",
    note: "骷髏甜點師傅顫抖著拿著鑷子，骨頭喀喀作響。",
    choices: [
      {
        id: "a", label: "屏住呼吸挑戰手穩檢定（雙骰 ≥ 6）", risky: true,
        effect: "成功：「尊榮貴賓」（最終戰前回復 50% HP）／失敗：-5 HP・成功時 魔物(日式) +1",
        check: {
          target: 6,
          pass: { affinity: { monsters: 1 }, flags: { honoredGuest: true }, message: "蛋糕大成功！全場魔物鼓掌，你獲得「尊榮貴賓」祝福：最終戰前回復 50% HP。" },
          fail: { hurt: 5, message: "櫻桃滾呀滾……滾進排水孔。尷尬離場，-5 HP。" },
        },
      },
      {
        id: "b", label: "直接把櫻桃吃掉說「這樣也很極簡」",
        effect: "別西卜 +1・回復 25 HP",
        outcome: { hp: 25, affinity: { beelzebub: 1 }, message: "別西卜探頭：「懂吃！」你回復 25 HP，甜點師傅當場昏倒。" },
      },
    ],
  }),
  q({
    id: "gateDog", code: "SQ-36", chapters: [3], icon: "bag",
    title: "守門犬的「最後一道門禁」",
    line: "左頭：『睡……』中頭：『摸我！』右頭：『骨頭！骨頭！』",
    note: "地獄三頭犬坐在寢宮大門前，三顆頭各自在吵架，完全沒在顧門。",
    choices: [
      {
        id: "a", label: "拿出三根肉乾同時安撫三顆頭", cost: 15,
        effect: "【門禁 VIP 通行證】：跳過下一場小怪戰・魔物(日式) +2",
        outcome: { flags: { escort: true }, affinity: { monsters: 2 }, message: "三頭犬開心到翻肚皮，直接送你【門禁 VIP 通行證】：跳過下一場小怪戰。" },
      },
      {
        id: "b", label: "趁三顆頭吵架時躡手躡腳溜過去", risky: true,
        effect: "-6 HP",
        outcome: { hurt: 6, message: "快過去了……啪！被尾巴掃到，-6 HP。旁白：「好一個潛行大師。」" },
      },
    ],
  }),
  // ---------------- 固定大型事件：婚禮籌備 ----------------
  q({
    id: "wedding1", code: "WD-01", chapters: [1], icon: "crown", wedding: 1,
    title: "魔物婚禮籌備①：中式婚禮",
    line: "一拜天地——欸欸欸鞭炮還沒點啦！",
    note: "魔物與小羊敲鑼打鼓籌備試婚禮（紅包、鞭炮與鬧洞房），撒旦與別西卜忙得雞飛狗跳。",
    choices: [
      {
        id: "a", label: "協助張羅紅包與放鞭炮（鬧場）", risky: true,
        effect: "+10 金幣・莉莉絲／別西卜／撒旦各 +1・魔物(中式) -1",
        outcome: { gold: 10, wedding: "A", affinity: { monsters: -1, lilith: 1, beelzebub: 1, satan: 1 }, message: "劈哩啪啦！鞭炮把洞房門炸開，全場笑成一團。你撿到 10 金幣的紅包，連遠端視訊的莉莉絲都笑了。" },
      },
      {
        id: "b", label: "配合傳統流程幫忙主持",
        effect: "回復 15 HP・別西卜 +2・撒旦 +2・莉莉絲 -1・魔物(中式) +2",
        outcome: { hp: 15, wedding: "B", affinity: { monsters: 2, beelzebub: 2, satan: 2, lilith: -1 }, message: "「送入洞房！」流程完美。撒旦偷偷擦眼淚，請你喝了一碗甜湯圓，回復 15 HP。" },
      },
    ],
  }),
  q({
    id: "wedding2", code: "WD-02", chapters: [2], icon: "crown", wedding: 2,
    title: "魔物婚禮籌備②：西式婚禮",
    line: "無論貧窮、富貴，或是公文堆積如山……",
    note: "哥德教堂正在彩排西式婚禮（骷髏神父、黑紫玫瑰捧花、誓詞），莉莉絲也在場邊準備搶捧花。",
    choices: [
      {
        id: "a", label: "把捧花往天空高高一拋製造混亂", risky: true,
        effect: "+13 金幣・莉莉絲／別西卜／撒旦各 +1・魔物(西式) -1",
        outcome: { gold: 13, wedding: "A", affinity: { monsters: -1, lilith: 1, beelzebub: 1, satan: 1 }, message: "捧花飛上吊燈！莉莉絲踩著骷髏神父跳起來攔截，全場大亂。你趁亂撿到 13 金幣。" },
      },
      {
        id: "b", label: "認真幫忙唸完誓詞",
        effect: "回復 20 HP・別西卜 +2・撒旦 +2・莉莉絲 -1・魔物(西式) +2",
        outcome: { hp: 20, wedding: "B", affinity: { monsters: 2, beelzebub: 2, satan: 2, lilith: -1 }, message: "「我願意。」「我也願意。」連骷髏神父都哭了。你被塞了一大塊蛋糕，回復 20 HP。" },
      },
    ],
  }),
  q({
    id: "wedding3", code: "WD-03", chapters: [3], icon: "crown", wedding: 3,
    title: "魔物婚禮籌備③：日式婚禮",
    line: "三三九度之後，請新人抽御神籤——",
    note: "魔王城庭院架起鳥居，準備進行日式婚禮彩排（三三九度、抽大吉／大凶御神籤）。",
    choices: [
      {
        id: "a", label: "惡作劇偷換成超級大凶籤", risky: true,
        effect: "+15 金幣・莉莉絲／別西卜／撒旦各 +1・魔物(日式) -1",
        outcome: { gold: 15, wedding: "A", affinity: { monsters: -1, lilith: 1, beelzebub: 1, satan: 1 }, message: "「超、超級大凶？！」撒旦當場要拆了神社，別西卜笑到從蒲團上滾下來。你撿到 15 金幣香油錢。" },
      },
      {
        id: "b", label: "誠心祈福完成儀式",
        effect: "回復 25 HP・別西卜 +2・撒旦 +2・莉莉絲 -1・魔物(日式) +2",
        outcome: { hp: 25, wedding: "B", affinity: { monsters: 2, beelzebub: 2, satan: 2, lilith: -1 }, message: "大吉！櫻花瓣剛好飄落，氣氛完美。你分到一杯甘酒，回復 25 HP。" },
      },
    ],
  }),
]);
