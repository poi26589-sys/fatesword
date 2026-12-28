/**
 * v7「4_主線劇情與結局架構」: seven endings, checked in priority order.
 *
 *   1 C  《莉莉絲的鐵血財政改革》      莉莉絲 ≥ 9 and the 強硬討伐 route
 *   2 E  《中西日三合一…跨界婚禮》      all three rehearsals = 鬧場 and
 *                                       莉莉絲／別西卜／撒旦 all ≥ 6
 *   3 B1 中式 ／ B2 西式 ／ B3 日式      108 本 + 墨鏡 both bought, or ≥ 2
 *                                       rehearsals 配合 + either one bought;
 *                                       the player picks the style
 *   4 D  hidden                         see hiddenEnding.js; never hinted
 *   5 A  《皆大歡喜…全員公費出遊》      the default
 *
 * Plus 跨局通關紀錄 and 路線彩蛋紀錄.
 */
import { mergePersuadeStats, newPersuadeStats, persuadeClearMedals } from "./persuadeMedals.js";
import { CLASSES } from "../data/skills.js";
import { FACTION_IDS } from "../data/cast.js";
import { NEXT_RUN_BONUS } from "../data/economy.js";
import { romanceOf } from "./affinity.js";
import { hiddenGoalReached } from "./hiddenEnding.js";

const ending = data => Object.freeze({ ...data, lines: Object.freeze(data.lines) });

export const ENDINGS = Object.freeze({
  A: ending({
    id: "A",
    medal: "trueEnding",
    title: "皆大歡喜・女王登基與全員公費出遊",
    ribbon: "TRUE ENDING",
    image: "cg-end-a.webp",
    lines: [
      "別西卜爽快簽下《王位放棄契約書》，與撒旦名正言順地繼續度蜜月。見證人欄位寫著：{hero}。",
      "莉莉絲霸氣登基，第一道女王勅令：「大赦天下，全王國＋全魔界一起公費員工旅遊！」",
      "豪華郵輪上，女王敷著美白面膜戴墨鏡、女神抱著珍奶、黑市商人還在兜售白瓷盤。",
      "你的時薪調漲 10 個銅板，外加一張頭等艙船票。（她說這已經很多了。）",
    ],
  }),
  B1: ending({
    id: "B1",
    medal: "weddingB1",
    title: "世紀婚禮・中式篇：紅包鞭炮鬧洞房",
    ribbon: "WEDDING ENDING",
    image: "cg-end-b1.webp",
    lines: [
      "紅燈籠高高掛起，鞭炮聲一路響到隔壁王國，撒旦與別西卜牽著紅綵球拜天地。",
      "鬧洞房鬧到一半，愛心閃光「轟」地炸開——全場只有戴著墨鏡的 {hero} 沒被閃到。",
      "你帥氣搶下紅包與捧花，順便領走一筆巨額封口費。",
    ],
  }),
  B2: ending({
    id: "B2",
    medal: "weddingB2",
    title: "世紀婚禮・西式篇：哥德教堂搶捧花",
    ribbon: "WEDDING ENDING",
    image: "cg-end-b2.webp",
    lines: [
      "彩繪玻璃哥德教堂裡，骷髏神父一邊哭一邊唸誓詞，魔物軍團狂噴粉紅愛心煙火。",
      "別西卜往後一拋，黑紫玫瑰捧花畫出一道完美拋物線，莉莉絲已經助跑起跳——",
      "{hero} 推了推抗閃光墨鏡，閃過三發閃光彈，單手接住捧花。",
    ],
  }),
  B3: ending({
    id: "B3",
    medal: "weddingB3",
    title: "世紀婚禮・日式篇：鳥居抽大吉／大凶",
    ribbon: "WEDDING ENDING",
    image: "cg-end-b3.webp",
    lines: [
      "撒旦與別西卜穿著華麗和服走過鳥居，溫泉街的燈籠一盞一盞亮起來。",
      "全場一邊泡湯一邊抽籤決定誰洗碗。撒旦抽到大凶，別西卜笑著說：「那我陪你洗。」",
      "戴著墨鏡的 {hero} 抽到大吉，順利領走巨額封口費，全身而退。",
    ],
  }),
  C: ending({
    id: "C",
    medal: "endingC",
    title: "莉莉絲的鐵血財政改革",
    ribbon: "OVERTIME ENDING",
    image: "cg-end-c.webp",
    lines: [
      "「蜜月？預算沒了。」別西卜被強行押回王宮，與莉莉絲一起批改堆積如山的公文。",
      "撒旦被迫穿上西裝，成為魔界駐人類王國外交官，每天陪加班到深夜。",
      "【社畜同盟】撒旦：「……咖啡，你要幾顆糖？」{hero}：「三顆。今天也要一起活著下班。」",
    ],
  }),
  D: ending({
    id: "D",
    medal: "endingD",
    title: "1% 意難平・認真上班的國王",
    ribbon: "HIDDEN BAD END",
    image: "cg-end-d.webp",
    lines: [
      "撒旦的戀愛詛咒沒有解除，他把自己關進寢宮，再也不肯出來。",
      "別西卜含著淚回到王座，一份一份地批起公文——他第一次，認真上班了。",
      "桌角放著一顆洗乾淨的紫色貓咪頸枕。見證人欄位上，只寫著：{hero}。",
    ],
  }),
  E: ending({
    id: "E",
    medal: "endingE",
    title: "中西日三合一・史上最混亂跨界婚禮",
    ribbon: "CHAOS ENDING",
    image: "cg-end-e.webp",
    lines: [
      "中式紅包鞭炮、西式哥德教堂、日式鳥居，全部撞在同一天、同一個場地。",
      "撒旦上半身燕尾服、下半身羽織袴，別西卜頭戴鳳冠手拿捧花，骷髏神父敲著太鼓唸祝詞。",
      "莉莉絲踩著鞭炮搶到捧花，三個人同時指著你大喊：「主婚人 {hero}，都是你害的——乾杯！」",
    ],
  }),
});
/** Lines that only fit some runs: [line index, when, replacement]. */
const LINE_VARIANTS = {
  A: [3, p => (Number(p?.romance?.affinity?.lilith) || 0) <= -3, "你的加薪申請被退件，只拿到一張郵輪站票。（她說沒把你記進黑名單就很寬容了。）"],
  B1: [1, p => !p?.bought?.sunglasses && !p?.items?.sunglasses, "鬧洞房鬧到一半，愛心閃光「轟」地炸開——沒戴墨鏡的 {hero} 閃得眼冒金星，全靠聽聲辨位。"],
  B2: [2, p => !p?.bought?.sunglasses && !p?.items?.sunglasses, "{hero} 被三發閃光彈閃得什麼都看不見，伸手一抓——剛好接住捧花。"],
  B3: [2, p => !p?.bought?.sunglasses && !p?.items?.sunglasses, "被愛心閃光閃到流淚的 {hero} 抽到大吉，順利領走巨額封口費，全身而退。"],
};
/** An ending's lines for this run (sunglasses or not, 莉莉絲's mood). */
export function endingLines(id, player) {
  const [index, when, text] = LINE_VARIANTS[id] ?? [];
  return ENDINGS[id].lines.map((line, i) => (player && i === index && when(player) ? text : line));
}
/** Priority order (first match wins); B stands for B1～B3. */
export const ENDING_PRIORITY = Object.freeze(["C", "E", "B", "D", "A"]);
export const WEDDING_STYLES = Object.freeze([
  Object.freeze({ id: "B1", chapter: 1, icon: "🧨", name: "中式婚禮", line: "紅包、鞭炮、鬧洞房，一樣都不能少！" }),
  Object.freeze({ id: "B2", chapter: 2, icon: "💐", name: "西式婚禮", line: "哥德教堂、誓詞與天上飛的捧花。" }),
  Object.freeze({ id: "B3", chapter: 3, icon: "⛩️", name: "日式婚禮", line: "鳥居、三三九度，還有大吉大凶。" }),
]);
export const ENDING_RULES = Object.freeze({ hardlineLilith: 9, chaosEach: 6, traditionalWeddings: 2 });

export const CLEAR_HISTORY_KEY = "fatesword.clearHistory";
export const ROUTE_HISTORY_KEY = "fatesword.routeHistory";
export const UNLUCKY_BONUS_KEY = "fatesword.unluckyBonus";
export const UNLUCKY_BONUS = NEXT_RUN_BONUS.unlucky;
/** Shortest walk that can count as 「一模一樣的路線」. */
export const UNLUCKY_MIN_STEPS = 5;

function store(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
function readJson(key, fallback, storage) {
  try {
    const raw = store(storage)?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key, value, storage) {
  try {
    store(storage)?.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
}

/** Past clears, oldest first: [{ classId, medals, ending }]. */
export function readClearHistory(storage) {
  const list = readJson(CLEAR_HISTORY_KEY, [], storage);
  return Array.isArray(list) ? list.filter(e => e && typeof e.classId === "string").map(e => (e.ending === "B" ? { ...e, ending: "B1" } : e)) : [];
}

/**
 * Endings this browser has already reached, in ENDINGS order: by medal
 * (permanent) or by the clear history. An old 「世紀婚禮見證人」 without a style
 * counts as 中式.
 */
export function unlockedEndings(medals = [], history = []) {
  const seen = Object.values(ENDINGS).filter(e => medals.includes(e.medal) || history.some(h => h.ending === e.id)).map(e => e.id);
  if (medals.includes("endingB") && !seen.some(id => /^B/.test(id))) seen.push("B1");
  return Object.keys(ENDINGS).filter(id => seen.includes(id));
}

/** What clicking an unlocked medal replays: an ending, the "gallery" (medals for several endings), or null. */
export function medalReplay(medalId, medals = [], unlocked = []) {
  if (!medals.includes(medalId)) return null;
  if (medalId === "endingB" || medalId === "allEndings") {
    const own = medalId === "endingB" ? unlocked.filter(id => /^B/.test(id)) : unlocked;
    return own.length > 1 ? "gallery" : (own[0] ?? null);
  }
  return Object.values(ENDINGS).find(e => e.medal === medalId)?.id ?? null;
}

/** ACH-29: the last four clears (this one included) are four classes, zero medals each. */
export function qualifiesForHiddenEnding(history) {
  const last = (history ?? []).slice(-4);
  if (last.length < 4) return false;
  const classes = new Set(last.map(e => e.classId));
  return classes.size === CLASSES.length && last.every(e => (Number(e.medals) || 0) === 0);
}

/** 決戰前的「強硬討伐」 dialogue opens at 莉莉絲 ≥ 9. */
export function hardlineAvailable(player) {
  return romanceOf(player).affinity.lilith >= ENDING_RULES.hardlineLilith;
}

const weddingChoices = player => Object.values(player?.weddings ?? {});

/** 結局 B condition (either branch); the style is a separate choice. */
export function weddingUnlocked(player) {
  const book = Boolean(player?.bought?.loveBook);
  const glasses = Boolean(player?.bought?.sunglasses);
  if (book && glasses) return true;
  const polite = weddingChoices(player).filter(c => c === "B").length;
  return polite >= ENDING_RULES.traditionalWeddings && (book || glasses);
}

/** Before a style is picked: the last rehearsal the player helped with. */
export function defaultWeddingStyle(player) {
  const helped = WEDDING_STYLES.filter(s => player?.weddings?.[s.chapter] === "B");
  return (helped[helped.length - 1] ?? WEDDING_STYLES[0]).id;
}

function chaosWedding(player) {
  const affinity = romanceOf(player).affinity;
  return (
    [1, 2, 3].every(ch => player?.weddings?.[ch] === "A") &&
    FACTION_IDS.every(id => affinity[id] >= ENDING_RULES.chaosEach)
  );
}

/**
 * Which ending this clear earns, in the sheet's priority order. `history` =
 * earlier clears (not this one); `medals` = medals triggered this run (story
 * medals excluded). The player carries `hardline` and `weddingStyle`.
 */
export function determineEnding(player, { history = [], medals = 0 } = {}) {
  if (hardlineAvailable(player) && player?.hardline) return "C";
  if (chaosWedding(player)) return "E";
  if (weddingUnlocked(player))
    return WEDDING_STYLES.some(s => s.id === player?.weddingStyle)
      ? player.weddingStyle
      : defaultWeddingStyle(player);
  const current = { classId: player?.classId, medals };
  if (hiddenGoalReached(player) || qualifiesForHiddenEnding([...history, current])) return "D";
  return "A";
}

/** Will the clear lead to a wedding (so the page must ask for the style)? */
export function needsWeddingStyle(player, opts) {
  return !player?.weddingStyle && /^B/.test(determineEnding(player, opts));
}

/** Medals a clear earns from the run itself (ACH-13 / ACH-15 / 嘴遁系列). */
export function clearMedals(player) {
  const affinity = romanceOf(player).affinity;
  const out = [];
  if (FACTION_IDS.every(id => affinity[id] > 0)) out.push("lightbulb");
  if (player?.classId === "priest" && player.holy) out.push("holySaint");
  out.push(...persuadeClearMedals(player?.runStats));
  return out;
}

/** Store a clear and return the medals it earns across runs. */
export function recordClear(player, { ending, medals = 0 } = {}, storage) {
  const history = [
    ...readClearHistory(storage),
    { classId: player?.classId, medals: Number(medals) || 0, ending, ...(player?.classId === "priest" ? { path: player.evil ? "dark" : player.holy ? "holy" : null } : {}) },
  ].slice(-24);
  writeJson(CLEAR_HISTORY_KEY, history, storage);
  const out = [ENDINGS[ending]?.medal].filter(Boolean);
  if (/^B/.test(ending ?? "")) out.push("endingB");
  const cleared = new Set(history.map(e => e.classId));
  if (CLASSES.every(c => cleared.has(c.id))) out.push("allClasses");
  // ACH-17: cleared as both kinds of priest.
  if (["holy", "dark"].every(p => history.some(e => e.path === p))) out.push("bothPaths");
  return { history, medals: out };
}

// ---------------- 也太倒楣了吧 QAQ ----------------

/**
 * Compare this run's walk with the previous run's. Unlucky when the node
 * kind sequence is identical (≥ 5 steps), or a trap (an event that cost HP or
 * gold) was stepped on again at the same chapter/step.
 * Run record: { path: ["battle", ...], traps: ["1-4:cardsharp", ...] }.
 */
export function isUnluckyRepeat(previous, current) {
  if (!previous || !current) return false;
  const a = previous.path ?? [];
  const b = current.path ?? [];
  if (b.length >= UNLUCKY_MIN_STEPS && a.length === b.length && a.every((k, i) => k === b[i]))
    return true;
  const traps = new Set(previous.traps ?? []);
  return (current.traps ?? []).some(t => traps.has(t));
}

/**
 * Save the finished run's walk; returns true (and banks the 非酋補償金 for
 * the next run) when it repeats the previous one.
 */
export function recordRunRoute(run, storage) {
  const previous = readJson(ROUTE_HISTORY_KEY, null, storage);
  const current = { runId: run?.runId, path: [...(run?.path ?? [])], traps: [...(run?.traps ?? [])] };
  writeJson(ROUTE_HISTORY_KEY, current, storage);
  // The same run again (讀取存檔 after a defeat) is not a repeat.
  if (current.runId && previous?.runId === current.runId) return false;
  const unlucky = isUnluckyRepeat(previous, current);
  if (unlucky) writeJson(UNLUCKY_BONUS_KEY, UNLUCKY_BONUS, storage);
  return unlucky;
}

/** A fresh run's bookkeeping (route kinds, traps, medals, natural pairs). */
export function newRunStats(rng = Math.random) {
  return {
    runId: `${Date.now().toString(36)}-${Math.floor(rng() * 1e9).toString(36)}`,
    path: [],
    traps: [],
    medals: 0,
    pairs: 0,
    naturalRolls: 0,
    /** v7: 灌鉛魔骰 uses, pairs and new skills learned this run. */
    loadedUses: 0,
    learned: 0,
    fused: 0,
    ...newPersuadeStats(),
  };
}

/**
 * Merge two copies of the same run's bookkeeping. Every counter only ever
 * grows inside a run, so an older snapshot (e.g. a combat state's copy of the
 * player) can never roll it back. Different runs: the newer one wins.
 */
export function mergeRunStats(older, newer) {
  if (!newer) return older ?? newer;
  if (!older || older.runId !== newer.runId) return newer;
  const longer = key => ((older[key]?.length ?? 0) > (newer[key]?.length ?? 0) ? older[key] : newer[key]) ?? [];
  const most = key => Math.max(Number(older[key]) || 0, Number(newer[key]) || 0);
  return {
    ...older,
    ...newer,
    path: [...longer("path")],
    traps: [...longer("traps")],
    medals: most("medals"),
    pairs: most("pairs"),
    naturalRolls: most("naturalRolls"),
    loadedUses: most("loadedUses"),
    learned: most("learned"),
    fused: most("fused"),
    ...mergePersuadeStats(older, newer),
  };
}

/** Collect the banked 非酋補償金 (0 when none) and clear it. */
export function takeUnluckyBonus(storage) {
  const bonus = Number(readJson(UNLUCKY_BONUS_KEY, 0, storage)) || 0;
  if (bonus) {
    try {
      store(storage)?.removeItem(UNLUCKY_BONUS_KEY);
    } catch {
      /* ignore */
    }
  }
  return bonus;
}

// ---------------- 全路線制霸 (ACH-28) ----------------
export const ROUTE_STYLES_KEY = "fatesword.routeStyles";
/** Share of a finished walk that makes it a 「全戰鬥／全奇遇／購物狂」 route. */
export const ROUTE_STYLE_SHARE = Object.freeze({ battle: 0.5, event: 0.3 });
/** 黑市購物狂 counts visits: how many 🛒 a map holds is luck, not a choice. */
export const SHOPPER_VISITS = 4;
const ROUTE_STYLE_MIN_STEPS = 10;

/** Styles of one walk (boss / elite count as fights). */
export function routeStyles(path = []) {
  if (path.length < ROUTE_STYLE_MIN_STEPS) return [];
  const share = kinds => path.filter(k => kinds.includes(k)).length / path.length;
  const out = [];
  if (share(["battle", "elite", "boss"]) >= ROUTE_STYLE_SHARE.battle) out.push("battle");
  if (share(["event"]) >= ROUTE_STYLE_SHARE.event) out.push("event");
  if (path.filter(k => k === "merchant").length >= SHOPPER_VISITS) out.push("merchant");
  return out;
}

/** Remember this walk's styles; true once all three have been walked. */
export function recordRouteStyles(path, storage) {
  const known = readJson(ROUTE_STYLES_KEY, [], storage);
  const all = [...new Set([...(Array.isArray(known) ? known : []), ...routeStyles(path)])];
  writeJson(ROUTE_STYLES_KEY, all, storage);
  return ["battle", "event", "merchant"].every(s => all.includes(s));
}

// ---------------- 雙重面膜收藏家 (ACH-34) ----------------
export const MASKS_KEY = "fatesword.masks";
/** Remember a bought mask; true once both kinds were owned (across runs). */
export function recordMask(id, storage) {
  const known = readJson(MASKS_KEY, [], storage);
  const all = [...new Set([...(Array.isArray(known) ? known : []), id])];
  writeJson(MASKS_KEY, all, storage);
  return ["maskPearl", "maskCharcoal"].every(m => all.includes(m));
}

/** 皇家設定集 page 2 unlocks after any ending, 3+ medals, ACH-24, or in dev mode. */
export function codexCgUnlocked({ medals = 0, dev = false, history = [], paparazzi = false } = {}) {
  return paparazzi || dev || medals >= 3 || history.length > 0;
}
