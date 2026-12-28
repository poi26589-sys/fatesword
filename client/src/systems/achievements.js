/**
 * 皇家冒險者勳章牆: probability jokes + comedy choices. Unlocks are kept in
 * localStorage forever (across runs); a failing storage just means nothing
 * persists.
 */
export const ACHIEVEMENTS_KEY = "fatesword.achievements";

/** Wall sections, in display order. */
export const ACHIEVEMENT_GROUPS = Object.freeze([
  { id: "math", title: "🎲 機率學家系列" },
  { id: "romance", title: "💘 皇家戀愛修羅場" },
  { id: "build", title: "⚔️ 禁忌構築與信仰" },
  { id: "route", title: "🗺️ 支線與隨機彩蛋" },
  { id: "dice", title: "☯️ 極端骰子系列" },
  { id: "economy", title: "💰 經濟與跨職系列" },
  { id: "death", title: "🪦 死亡與輪迴系列" },
  { id: "boss", title: "👊 Boss 死法圖鑑系列" },
  { id: "persuade", title: "💬 嘴遁系列（不列入 44 枚）" },
  { id: "legend", title: "🌟 傳說級隱藏結局" },
  { id: "souvenir", title: "🎖️ 冒險紀念章（不列入 44 枚）" },
]);

/**
 * v7「3_皇家成就大全(44枚)」. `code` is the sheet's number; entries without a
 * code are souvenirs from earlier versions and endings, kept so nobody loses a
 * medal. `hidden` medals show 「？？？」 and only their riddle until unlocked;
 * `legend` marks the 傳說 medals; `badge` names the art of one without a code. Badge art: components/game/badges.ts.
 */
export const ACHIEVEMENTS = Object.freeze(
  [
    // ---- 機率學家系列 ----
    { code: "ACH-01", id: "naturalGod", group: "math", icon: "🎲", title: "樣本空間的寵兒", formula: "P = 3/49 ≈ 6.12%", hint: "不使用任何灌鉛骰與作弊遺物，純靠天然手氣擲出 11 或 12 點神技", reward: "後續開局自帶「幸運微風」好運提示" },
    { code: "ACH-02", id: "zeroMiracle", group: "math", icon: "🥚", title: "零機率的奇蹟", formula: "P = 1/49 ≈ 2.04%", hint: "雙骰同時擲出 0 + 0 = 0 點（全場最低點數）", reward: "下局開局安慰金 +8 金幣" },
    { code: "ACH-03", id: "conditional", group: "math", icon: "🩸", title: "條件機率大師", formula: "P(A | B) = 1", hint: "單局內累積使用 3 次以上灌鉛骰（魔骰或幸運六面骰），強行扭轉條件機率", reward: "證明你掌握了人為操控樣本空間的精髓" },
    { code: "ACH-04", id: "independentDrama", group: "math", icon: "📺", title: "獨立事件的連續劇", formula: "P(A∩B∩C) = P(A)P(B)P(C)", hint: "同一場戰鬥中，連續 3 回合擲出一模一樣的點數總和", reward: "當場獲得 15 點護盾" },
    { code: "ACH-05", id: "expectationKing", group: "math", icon: "📉", title: "期待值破產王", formula: "賭徒謬誤活教材", hint: "在命運祭壇連續重擲超過 4 次，結果點數越洗越低", reward: "下一次擲骰強制保底 ≥ 7 點" },
    { code: "ACH-06", id: "leek", group: "math", icon: "🥬", title: "自願被割的韭菜", formula: "P(別西卜面) = 0", hint: "在路邊的雙面撒旦金幣賭局中，仍堅持猜別西卜面被騙走 15 金幣", reward: "「皇家認證大盤子」稱號・阿財下次給你 9 折" },
    { code: "ACH-07", id: "pairGod", group: "math", icon: "👯", title: "對子之神附體", formula: "P(對子) = 7/49", hint: "單局內累計擲出 5 次以上對子（雙骰同點數）", reward: "所有對子觸發的效果威力 +10%" },
    // ---- 皇家戀愛修羅場 ----
    { code: "ACH-08", id: "royalLittle", group: "romance", icon: "👑", title: "皇室的「一點點」心意", formula: "莉莉絲 = MAX 12", hint: "在單局內把公主莉莉絲的好感度刷滿", reward: "每章開場「真的只有一些些些」的支援（+3 金幣與小藥水）" },
    { code: "ACH-09", id: "jealousy", group: "romance", icon: "🫙", title: "魔王的醋罈子打翻了", formula: "別西卜 = MAX ⇒ 傷害 ×2", hint: "在單局內把國王別西卜的好感度刷滿", reward: "引爆撒旦重度吃醋，全魔物傷害加倍", hidden: true, riddle: "和慵懶的那位太要好，有人會打翻一罈很酸的東西。" },
    { code: "ACH-10", id: "bookSeller", group: "romance", icon: "📕", title: "專業戀愛教科書推銷員", formula: "108 姿勢 → 撒旦 MAX", hint: "從黑市買下《愛妻解鎖 108 姿勢（？）全圖鑑》並交給撒旦傳令官", reward: "撒旦好感 MAX、解除傷害加倍，魔物改用愛心閃光攻擊", hidden: true, riddle: "穿執事服的客人，正在找一本很特別的書。" },
    { code: "ACH-11", id: "sunglassesKing", group: "romance", icon: "🕶️", title: "墨鏡一戴，誰都不愛", formula: "閃光傷害 = 0", hint: "愛心閃光模式下裝備【抗閃光墨鏡】無傷硬扛愛心雷射並打贏", reward: "專屬稱號「墨鏡之王」", hidden: true, riddle: "粉紅色的光太刺眼，你需要一點黑色。" },
    { code: "ACH-12", id: "dogFood", group: "romance", icon: "🍚", title: "被狗糧閃瞎的勇者", formula: "死因：糖分與閃光過載", hint: "沒戴抗閃光墨鏡就硬闖全場愛心攻擊，並被愛心閃光擊敗", reward: "搞笑敗北勳章" },
    { code: "ACH-13", id: "lightbulb", group: "romance", icon: "💡", title: "全王國公認的電燈泡", formula: "三人好感皆 > 0", hint: "同一局內，把莉莉絲、別西卜、撒旦的好感都維持在正數並通關", reward: "「最佳調解委員會主委」獎狀與下一輪起始金 +25 紅包" },
    { code: "ACH-14", id: "pillowOwner", group: "romance", icon: "🐱", title: "貓咪頸枕的真正主人", formula: "口水覆蓋率 100%", hint: "撿到【御用貓咪頸枕】後卻自己戴著睡午覺，激怒別西卜", reward: "「枕頭大盜」勳章・最終戰會有拖鞋飛來" },
    // ---- 禁忌構築與信仰 ----
    { code: "ACH-15", id: "holySaint", group: "build", icon: "😇", title: "純白救世大聖女", formula: "神聖 ×（1 + 25%）", hint: "牧師在命運祭壇堅守聖光並成功通關", reward: "聖光路線永久追加祝福：戰鬥開場護盾 +5" },
    { code: "ACH-16", id: "darkPriest", group: "build", icon: "🦇", title: "黑化才是牧師的本體", formula: "暗黑暴擊 > 80", hint: "牧師擁抱暗影，並單次打出超過 80 點暗黑傷害", reward: "「腹黑惡女」稱號・暗黑融合技紫電特效" },
    { code: "ACH-17", id: "bothPaths", group: "build", icon: "🎭", title: "牧師の雙面人生", formula: "聖光 ∪ 暗影", hint: "在不同局數中，分別以聖光與暗影兩條路線的牧師通關", reward: "「光暗雙修大主教」稱號・牧師治療量 +10%" },
    { code: "ACH-18", id: "fourClass", group: "build", icon: "🥘", title: "四職大雜燴宗師", formula: "|{劍, 法, 牧, 刺}| = 4", hint: "單局同時持有四個不同職業的技能", reward: "全技能基礎傷害 +3" },
    { code: "ACH-19", id: "fusionMaster", group: "build", icon: "✨", title: "暴力美學・全融合型態", formula: "|融合技| ≥ 3", hint: "單局內合出 3 招以上跨職融合終極技", reward: "融合宗師勳章" },
    { code: "ACH-20", id: "minimalist", group: "build", icon: "🧘", title: "極簡主義苦行僧", formula: "新技能數 = 0", hint: "不學任何新技能、不合成融合技，只靠初始兩招擊敗第一章關底 Boss", reward: "硬核苦行僧勳章" },
    { code: "ACH-21", id: "allClasses", group: "build", icon: "🏰", title: "全職業制霸・社畜榮譽員工", formula: "4 / 4 職業通關", hint: "用劍士、法師、牧師、刺客各完成至少 1 次通關", reward: "首頁黃金王冠邊框與皇家設定集線稿彩蛋" },
    // ---- 支線與隨機彩蛋 ----
    { code: "ACH-22", id: "mathTeacherCries", group: "route", icon: "😭", title: "數學老師在哭泣", formula: "P(A) = 0，但你還是下注了", hint: "明知骷髏老千把牌藏在袖子裡，仍花 20 金幣下注被騙", reward: "成就牆永久留下機率老師的嘆息" },
    { code: "ACH-23", id: "monsterSaviour", group: "route", icon: "🦺", title: "單身魔物救世主", formula: "閃光抗性 +100%", hint: "自掏腰包 15 金幣幫哥布林代購抗閃光墨鏡", reward: "魔物之友勳章" },
    { code: "ACH-24", id: "paparazzi", group: "route", icon: "📸", title: "皇家首席吃瓜狗仔", formula: "瓜的新鮮度 = 100%", hint: "幫別西卜偷拍撒旦寫小本本，或把密信轉寄給莉莉絲", reward: "解鎖【皇家機密設定集】特典 CG 預覽權" },
    { code: "ACH-25", id: "bobaBribe", group: "route", icon: "🧋", title: "珍奶賄賂神明", formula: "神明好感 + 珍珠", hint: "花 25 金幣請罷工中的機率女神喝珍珠奶茶", reward: "「神明 VIP 乾爹」勳章・女神專屬俏皮台詞" },
    { code: "ACH-26", id: "oneHp", group: "route", icon: "🩹", title: "死裡逃生・1 滴血奇蹟", formula: "HP = 1", hint: "在任意一場 Boss 戰中，以剛好剩餘 1 HP 獲勝", reward: "「鎖血外掛懷疑對象」勳章" },
    { code: "ACH-27", id: "unlucky", group: "route", icon: "🥲", title: "也太倒楣了吧 QAQ", formula: "非酋補償金 +25", hint: "連續兩局走出一模一樣的路線，或同一步踩中相同陷阱", reward: "下局開局非酋補償金 +25 金幣", hidden: true, riddle: "命運也會跳針，跳兩次就有補償。" },
    { code: "ACH-28", id: "explorer", group: "route", icon: "🗺️", title: "全路線制霸・森林探險家", formula: "戰鬥 ∪ 奇遇 ∪ 購物", hint: "不同輪次累積走完三種路線：戰鬥佔 5 成以上、奇遇佔 3 成以上、單輪逛黑市 4 次以上", reward: "遠方迷霧剪影更清晰（視野 +1 步）" },
    // ---- 傳說級隱藏結局 ----
    { code: "ACH-29", id: "endingD", group: "legend", icon: "🗂️", title: "1% 意難平・認真上班的國王", formula: "P ≈ 1%", hint: "四局內以四種職業通關，且全程零成就", reward: "全站最稀有的逆向勳章", hidden: true, riddle: "這一格，連機率女神都不肯說。", legend: true },
    { code: "ACH-30", id: "sampleSpaceGod", group: "legend", icon: "🌟", title: "掌控樣本空間的神明", formula: "43 / 43", hint: "解鎖其餘 43 枚皇家成就", reward: "《機率之劍與魔法》大滿貫製作人・首頁王冠永久發光", legend: true },
    // ---- 極端骰子系列 ----
    { code: "ACH-31", id: "europeanSpy", group: "dice", icon: "😇", title: "歐洲細作必須死", formula: "6 + 6 = 12", hint: "戰鬥中擲出雙六，被全場嫉妒秒殺後復活", reward: "頭頂歐洲人光環・高好感時獲得小沙必利" },
    { code: "ACH-32", id: "darkForehead", group: "dice", icon: "🌧️", title: "非酋認證：印堂發黑", formula: "0 + 0 = 0", hint: "戰鬥中擲出雙零，頭頂飄來只下你的黑雲", reward: "須到黑市買美白面膜解咒" },
    { code: "ACH-33", id: "eggSkin", group: "dice", icon: "🥚", title: "水煮蛋肌復活", formula: "黑雲 → 白皙", hint: "印堂發黑時，使用美白面膜成功解咒", reward: "解除黑雲下雨" },
    { code: "ACH-34", id: "maskCollector", group: "dice", icon: "🧖", title: "雙重面膜收藏家", formula: "珍珠 ∪ 黑炭", hint: "在不同輪次中，分別體驗過兩款互斥的美白面膜", reward: "專屬面膜收藏勳章" },
    { code: "ACH-35", id: "balanceLaw", group: "dice", icon: "☯️", title: "歐非守恆定律", formula: "P(66) = P(00)", hint: "同一輪內，同時觸發雙六與雙零", reward: "決戰時撒旦攻擊 -15%、你的暴擊 +15%", hidden: true, riddle: "當極光與烏雲同時出現，宇宙才會平衡。" },
    // ---- 經濟與跨職系列 ----
    { code: "ACH-36", id: "richPlate", group: "economy", icon: "🍽️", title: "有錢人（頭上有個盤子）", formula: "150 金 → 1 個盤子", hint: "在黑市花 150 金幣買下《禁忌的跨職秘笈》", reward: "頭頂白瓷盤：全技能傷害 +10%" },
    // ---- 死亡與輪迴系列 ----
    { code: "ACH-37", id: "death1", group: "death", icon: "🚪", title: "歡迎光臨投胎處", formula: "死亡 ≥ 1", hint: "累計死亡 1 次", reward: "新手安慰獎：下一輪開場 +5 金幣（限領 1 次）" },
    { code: "ACH-38", id: "death5", group: "death", icon: "🍲", title: "孟婆湯 VIP 集點卡", formula: "死亡 ≥ 5", hint: "累計死亡 5 次", reward: "陣亡視窗多一張集點卡蓋章" },
    { code: "ACH-39", id: "death12", group: "death", icon: "🔄", title: "十二次輪迴的執念", formula: "死亡 ≥ 12", hint: "累計死亡 12 次", reward: "「輪迴老熟人」稱號・每輪開場機率女神好感 +1", hidden: true, riddle: "集滿好感度上限那麼多次，女神也會記得你。" },
    { code: "ACH-40", id: "death30", group: "death", icon: "🪳", title: "別西卜的睡衣都洗香了", formula: "死亡 ≥ 30", hint: "累計死亡 30 次以上", reward: "「不死小強祝福」：每輪第 1 次致命傷鎖血 1 HP（可開關）", hidden: true, riddle: "連睡衣都洗好晾乾了，你怎麼還在這裡？" },
    // ---- Boss 死法圖鑑系列 ----
    { code: "ACH-41", id: "deathChicken", group: "boss", icon: "🐓", title: "雞冠鬥氣的犧牲品", formula: "死因：手刀", hint: "被第一章 Boss 空手道公雞宗師擊敗", reward: "再戰公雞宗師時首回合傷害 +15%" },
    { code: "ACH-42", id: "deathFox", group: "boss", icon: "🦊", title: "拜倒在九尾的溫泉巾下", formula: "死因：太熱", hint: "被第二章 Boss 九尾狐娘擊敗", reward: "「溫泉常客」：免疫九尾的魅惑霧氣" },
    { code: "ACH-43", id: "deathSatan", group: "boss", icon: "💘", title: "閃瞎眼也是種死法", formula: "死因：打擾蜜月", hint: "被第三章 Boss 完全體撒旦擊敗", reward: "「拆 CP 失敗者」稱號" },
    { code: "ACH-44", id: "deathAll", group: "boss", icon: "🏅", title: "魔王城死法全圖鑑", formula: "3 / 3 簽名死法", hint: "分別敗在公雞、九尾狐、撒旦手下各至少 1 次", reward: "「全 Boss 認證沙包」趣味外框", hidden: true, riddle: "三位主人的簽名，都蓋在你臉上了。" },
    // ---- 嘴遁系列 (不列入 44 枚皇家成就) ----
    { id: "ch1_persuade", group: "persuade", icon: "📣", badge: "badge-ch1-persuade", title: "迷霧森林・里長伯", formula: "第一章嘴遁 ≥ 1", hint: "在第一章成功嘴遁說服魔物" },
    { id: "ch2_persuade", group: "persuade", icon: "🐤", badge: "badge-ch2-persuade", title: "溫泉鄉・心靈導師", formula: "第二章嘴遁 ≥ 1", hint: "在第二章成功嘴遁說服魔物" },
    { id: "ch3_persuade", group: "persuade", icon: "🎤", badge: "badge-ch3-persuade", title: "魔王城・首席談判官", formula: "第三章嘴遁 ≥ 1", hint: "在第三章成功嘴遁說服魔物" },
    { id: "all_persuade_clear", group: "persuade", icon: "👑", badge: "badge-all-persuade-clear", title: "靠一張嘴打天下", formula: "嘴遁勝場 = 全部勝場", hint: "整輪冒險的每一場戰鬥都靠嘴遁獲勝，並成功通關" },
    { id: "zero_persuade_clear", group: "persuade", icon: "🗡️", badge: "badge-zero-persuade-clear", title: "能動手絕不吵吵", formula: "嘴遁次數 = 0", hint: "整輪冒險一次都沒有使用嘴遁（失敗也算用過），並成功通關" },
    // ---- 冒險紀念章 (不列入 44 枚皇家成就) ----
    { id: "mathWhiz", group: "souvenir", icon: "📐", title: "高中數學學霸", formula: "C(5,3) = 10", hint: "答對史萊姆的組合題、抓出老千或聽懂雙面硬幣" },
    { id: "loveAdvisor", group: "souvenir", icon: "💌", title: "皇家首席戀愛顧問", formula: "P(變心) = 0", hint: "早期版本的紀念章" },
    { id: "saveTycoon", group: "souvenir", icon: "💾", title: "存檔大戶", formula: "9 / 9 存檔格", hint: "把皇家時光存檔庫的 9 個存檔格全部解鎖。獲得「S/L 時間管理大師」稱號：存檔時免費回復 5 HP（每章 1 次）" },
    { id: "debtor", group: "souvenir", icon: "🧾", title: "皇家黑名單", formula: "莉莉絲 ≤ -3", hint: "被皇家討債刺客找上門", hidden: true, riddle: "惹公主生氣的人，帳單會自己長腳。" },
    { id: "chapterOne", group: "souvenir", icon: "🌲", title: "走出迷霧森林", formula: "12 / 12 步", hint: "擊敗第一章關底 Boss 空手道公雞宗師" },
    { id: "chapterTwo", group: "souvenir", icon: "♨️", title: "溫泉鄉通關", formula: "24 / 24 步", hint: "擊敗第二章關底 Boss 九尾狐娘" },
    { id: "trueEnding", group: "souvenir", icon: "💒", title: "皆大歡喜・女王登基", formula: "P(莉莉絲登基) = 1", hint: "看完結局 A 真結局" },
    { id: "endingB", group: "souvenir", icon: "🎆", title: "世紀婚禮見證人", formula: "三種婚禮任一", hint: "看過任一場世紀婚禮" },
    { id: "weddingB1", group: "souvenir", icon: "🧨", title: "中式婚禮紀念勳章", formula: "紅包 ∩ 鞭炮", hint: "見證《世紀婚禮・中式篇》" },
    { id: "weddingB2", group: "souvenir", icon: "💐", title: "西式婚禮紀念勳章", formula: "捧花 → 你", hint: "見證《世紀婚禮・西式篇》" },
    { id: "weddingB3", group: "souvenir", icon: "⛩️", title: "日式婚禮紀念勳章", formula: "大吉 ∪ 大凶", hint: "見證《世紀婚禮・日式篇》" },
    { id: "endingC", group: "souvenir", icon: "📑", title: "莉莉絲的鐵血財政改革", formula: "莉莉絲 × 強硬討伐", hint: "看完結局 C" },
    { id: "endingE", group: "souvenir", icon: "🎪", title: "三合一跨界混亂婚禮", formula: "中 ∩ 西 ∩ 日", hint: "三場婚禮籌備全部鬧場，還能讓大家都喜歡你", hidden: true, riddle: "三場都別好好辦，但三個人都要愛你。" },
    { id: "allEndings", group: "souvenir", icon: "🌈", title: "命運之書全收藏", formula: "全結局", hint: "看過全部結局", hidden: true, riddle: "同一個故事，你想聽幾遍？", legend: true },
  ].map(a => Object.freeze(a))
);

/** The 44 numbered medals of the v7 sheet. */
export const ROYAL_ACHIEVEMENTS = Object.freeze(ACHIEVEMENTS.filter(a => a.code));

/** Story / ending / death medals: they never break the 「全程零成就」 condition. */
export const PROGRESS_ACHIEVEMENTS = Object.freeze([
  "saveTycoon",
  "chapterOne",
  "chapterTwo",
  "trueEnding",
  "endingB",
  "weddingB1",
  "weddingB2",
  "weddingB3",
  "endingC",
  "endingD",
  "endingE",
  "allClasses",
  "allEndings",
  "sampleSpaceGod",
  "dogFood",
  "unlucky",
  "explorer",
  "maskCollector",
  ...ACHIEVEMENTS.filter(a => ["death", "boss", "persuade"].includes(a.group)).map(a => a.id),
]);

/** Medals earned from a set of others (checked on every unlock). */
const DERIVED = Object.freeze([
  ["allEndings", ["trueEnding", "weddingB1", "weddingB2", "weddingB3", "endingC", "endingD", "endingE"]],
  ["sampleSpaceGod", ROYAL_ACHIEVEMENTS.map(a => a.id).filter(id => id !== "sampleSpaceGod")],
]);

export const ACHIEVEMENTS_BY_ID = Object.freeze(
  Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]))
);

function storageOrNull(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Unlocked ids, in unlock order. */
export function readAchievements(storage) {
  const store = storageOrNull(storage);
  if (!store) return [];
  try {
    const list = JSON.parse(store.getItem(ACHIEVEMENTS_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter(id => ACHIEVEMENTS_BY_ID[id]) : [];
  } catch {
    return [];
  }
}

/**
 * Unlock achievements. Returns only the ids that were new (to toast); known
 * or unknown ids are ignored.
 */
export function unlockAchievements(ids, storage) {
  const store = storageOrNull(storage);
  const have = readAchievements(store);
  const fresh = [...new Set(ids)].filter(
    id => ACHIEVEMENTS_BY_ID[id] && !have.includes(id)
  );
  for (const [id, needs] of DERIVED) {
    const all = [...have, ...fresh];
    if (!all.includes(id) && needs.every(n => all.includes(n))) fresh.push(id);
  }
  if (fresh.length && store) {
    try {
      store.setItem(ACHIEVEMENTS_KEY, JSON.stringify([...have, ...fresh]));
    } catch {
      /* private mode: the toast still shows */
    }
  }
  return fresh;
}

/** Medals that count against 「全程零成就」 (story / ending medals do not). */
export function countsAsTrigger(id) {
  return Boolean(ACHIEVEMENTS_BY_ID[id]) && !PROGRESS_ACHIEVEMENTS.includes(id);
}

/** Pairs this run → 【對子之神附體】 at five. */
export const PAIR_GOD_COUNT = 5;
/** Loaded dice (魔骰、幸運六面骰) used this run → 【條件機率大師】. */
export const CONDITIONAL_COUNT = 3;
export function isPair(roll) {
  const dice = roll?.dice ?? [];
  return dice.length === 2 && dice[0] === dice[1];
}

/** Which dice achievements a natural (non-cheat) roll earns. */
export function rollAchievements(roll) {
  const dice = roll?.dice ?? [];
  const total = (Number(dice[0]) || 0) + (Number(dice[1]) || 0);
  const out = [];
  if (dice.length === 2 && total >= 11) out.push("naturalGod");
  if (dice.length === 2 && dice[0] === 0 && dice[1] === 0) out.push("zeroMiracle");
  return out;
}
