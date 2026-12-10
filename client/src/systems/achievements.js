/**
 * 皇家冒險者勳章牆: probability jokes + comedy choices. Unlocks are kept in
 * localStorage forever (across runs); a failing storage just means nothing
 * persists.
 */
export const ACHIEVEMENTS_KEY = "fatesword.achievements";

/** Wall sections, in display order. */
export const ACHIEVEMENT_GROUPS = Object.freeze([
  { id: "math", title: "🎲 數學機率系" },
  { id: "romance", title: "💘 戀愛修羅場系" },
  { id: "build", title: "⚔️ 職業構築系" },
  { id: "route", title: "🗺️ 隨機路線彩蛋" },
  { id: "story", title: "📖 劇情結局" },
  { id: "legend", title: "🌟 終極傳說" },
]);

/**
 * v1.2 31 枚皇家成就大全 (v1.0 的 30 枚 + 【存檔大戶】). `hidden` medals show 「？？？」 and only their riddle
 * until unlocked; `legend` marks the two 終極傳說 medals.
 */
export const ACHIEVEMENTS = Object.freeze(
  [
    // ---- 數學機率系 ----
    { id: "naturalGod", group: "math", icon: "🎲", title: "樣本空間的寵兒", formula: "P = 3/49 ≈ 6.12%", hint: "不靠作弊，天然擲出 11～12 點神技" },
    { id: "zeroMiracle", group: "math", icon: "🥚", title: "零機率的奇蹟", formula: "P = 1/49 ≈ 2.04%", hint: "擲出 0 + 0 = 0 點" },
    { id: "conditional", group: "math", icon: "🩸", title: "條件機率大師", formula: "P(A | B) = 1", hint: "單局使用 2 次以上黑市灌鉛魔骰，或用貝氏定理看穿湯藥" },
    { id: "pairGod", group: "math", icon: "👯", title: "對子之神附體", formula: "P(對子) = 7/49", hint: "單局天然擲出 3 次以上對子" },
    { id: "mathWhiz", group: "math", icon: "📐", title: "高中數學學霸", formula: "C(5,3) = 10", hint: "答對史萊姆的組合題、抓出老千或揭穿雙面硬幣" },
    { id: "mathTeacherCries", group: "math", icon: "😭", title: "數學老師在哭泣", formula: "P(A) = 0，但你還是下注了", hint: "被骷髏老千騙走金幣" },
    // ---- 戀愛修羅場系 ----
    { id: "royalLittle", group: "romance", icon: "👑", title: "皇室的「一點點」心意", formula: "莉莉絲 ≥ +4", hint: "把莉莉絲的好感刷滿" },
    { id: "jealousy", group: "romance", icon: "🫙", title: "魔王的醋罈子打翻了", formula: "別西卜 ≥ +4 ⇒ 傷害 ×2", hint: "和別西卜太要好，讓撒旦吃醋" },
    { id: "bookSeller", group: "romance", icon: "📕", title: "專業戀愛教科書推銷員", formula: "108 姿勢 → 撒旦 MAX", hint: "把禁書交給撒旦傳令官" },
    { id: "sunglassesKing", group: "romance", icon: "🕶️", title: "墨鏡一戴誰都不愛", formula: "閃光傷害 = 0", hint: "愛心閃光模式下戴著墨鏡打贏一場", hidden: true, riddle: "粉紅色的光太刺眼，你需要一點黑色。" },
    { id: "lightbulb", group: "romance", icon: "💡", title: "全王國公認的電燈泡", formula: "三人好感皆 ≥ +3", hint: "同時討好莉莉絲、別西卜與撒旦" },
    { id: "pillowOwner", group: "romance", icon: "🐱", title: "貓咪頸枕的真正主人", formula: "頸枕回家率 100%", hint: "把離家出走的頸枕送回去", hidden: true, riddle: "有一顆紫色的東西在路邊離家出走了。" },
    { id: "loveAdvisor", group: "romance", icon: "💌", title: "皇家首席戀愛顧問", formula: "P(變心) = 0", hint: "在支線中幫別西卜與撒旦助攻" },
    { id: "monsterSaviour", group: "romance", icon: "🦺", title: "單身魔物救世主", formula: "閃光抗性 +100%", hint: "幫被閃瞎的魔物代購抗閃光墨鏡" },
    // ---- 職業構築系 ----
    { id: "holySaint", group: "build", icon: "😇", title: "純白救世大聖女", formula: "神聖 +25%", hint: "牧師試煉選擇堅守聖光" },
    { id: "darkPriest", group: "build", icon: "🦇", title: "黑化才是牧師的本體", formula: "暗影 +30%", hint: "牧師試煉選擇擁抱暗影" },
    { id: "bothPaths", group: "build", icon: "🎭", title: "牧師の雙面人生", formula: "聖光 ∪ 暗影", hint: "聖光與暗影兩條路線都走過" },
    { id: "allClasses", group: "build", icon: "🏰", title: "全職業制霸", formula: "4 / 4 職業通關", hint: "用劍士、法師、牧師、刺客各通關一次" },
    { id: "fusionMaster", group: "build", icon: "✨", title: "跨職融合宗師", formula: "|融合技| ≥ 3", hint: "單局同時持有 3 招以上融合終極技" },
    // ---- 隨機路線彩蛋 ----
    { id: "bobaBribe", group: "route", icon: "🧋", title: "珍奶賄賂神明", formula: "神明好感 + 珍珠", hint: "請罷工的機率女神喝珍奶", hidden: true, riddle: "女神躺在雲上，只想喝一杯甜甜的東西。" },
    { id: "oneHp", group: "route", icon: "🩹", title: "死裡逃生 1 滴血奇蹟", formula: "HP ≤ 3 仍勝利", hint: "剩 3 HP 以下打贏一場戰鬥", hidden: true, riddle: "最後一滴血，往往最值錢。" },
    { id: "unlucky", group: "route", icon: "🥲", title: "也太倒楣了吧 QAQ", formula: "非酋補償金 +50", hint: "連續兩局走出一模一樣的路線，或同層連踩同一個陷阱", hidden: true, riddle: "命運也會跳針，跳兩次就有補償。" },
    { id: "saveTycoon", group: "route", icon: "💾", title: "存檔大戶", formula: "9 / 9 存檔格", hint: "把皇家時光存檔庫的 9 個存檔格全部解鎖（支線與隨機彩蛋／系統大師）。獲得「S/L 時間管理大師」稱號：存檔時免費回復 5 HP（每章 1 次）" },
    { id: "debtor", group: "route", icon: "🧾", title: "皇家黑名單", formula: "莉莉絲 ≤ -2", hint: "被皇家討債刺客找上門", hidden: true, riddle: "惹公主生氣的人，帳單會自己長腳。" },
    // ---- 劇情結局 ----
    { id: "chapterOne", group: "story", icon: "🌲", title: "走出迷霧森林", formula: "12 / 12 步", hint: "擊敗第一章關底 Boss 空手道公雞宗師" },
    { id: "chapterTwo", group: "story", icon: "♨️", title: "溫泉鄉通關", formula: "24 / 24 步", hint: "擊敗第二章關底 Boss 九尾狐娘" },
    { id: "trueEnding", group: "story", icon: "💒", title: "皆大歡喜・雙王蜜月", formula: "P(莉莉絲登基) = 1", hint: "看完結局 A 真結局" },
    { id: "endingB", group: "story", icon: "🎆", title: "墨鏡之王・見證世紀婚禮", formula: "吃醋 → 108 → 墨鏡", hint: "完成愛心閃光連鎖並戴墨鏡通關" },
    { id: "endingC", group: "story", icon: "📑", title: "莉莉絲的鐵血財政改革", formula: "莉莉絲 MAX × 討伐", hint: "莉莉絲好感滿格、對撒旦毫不留情地通關" },
    // ---- 終極傳說 ----
    { id: "endingD", group: "legend", icon: "🗂️", title: "1% 意難平・認真上班的國王", formula: "P ≈ 1%", hint: "四局內以四種職業通關，且全程零成就", hidden: true, legend: true, riddle: "什麼都不拿的人，才看得見國王的眼淚。" },
    { id: "allEndings", group: "legend", icon: "🌈", title: "命運之書全收藏", formula: "4 / 4 結局", hint: "看過全部四種結局", hidden: true, legend: true, riddle: "同一個故事，你想聽四遍嗎？" },
  ].map(a => Object.freeze(a))
);

/** Story / ending medals: they never break the 「全程零成就」 condition. */
export const PROGRESS_ACHIEVEMENTS = Object.freeze([
  "saveTycoon",
  "chapterOne",
  "chapterTwo",
  "trueEnding",
  "endingB",
  "endingC",
  "endingD",
  "allClasses",
  "allEndings",
]);

/** Medals earned from a set of others (checked on every unlock). */
const DERIVED = Object.freeze([
  ["bothPaths", ["holySaint", "darkPriest"]],
  ["allEndings", ["trueEnding", "endingB", "endingC", "endingD"]],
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

/** Natural pairs this run → 【對子之神附體】 at three. */
export const PAIR_GOD_COUNT = 3;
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
