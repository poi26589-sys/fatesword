/**
 * v1.0 四大分支結局 + 跨局通關紀錄 + 路線彩蛋紀錄.
 *
 *   A 《皆大歡喜・雙王蜜月與女王登基》 — the true ending (default)
 *   B 《墨鏡之王・見證世紀婚禮》 — 吃醋 → 108 姿勢 → 戴墨鏡通關
 *   C 《莉莉絲的鐵血財政改革》 — 莉莉絲 MAX and 撒旦 shown no mercy (≤ 0)
 *   D 《1% 意難平・認真上班的國王》 — hidden: the last four clears used all
 *      four classes and none of those runs triggered a single medal.
 */
import { CLASSES } from "../data/skills.js";
import { romanceOf, SUNGLASSES_KEY, AFFINITY_MAX_STAGE } from "./affinity.js";

export const ENDINGS = Object.freeze({
  A: Object.freeze({
    id: "A",
    medal: "trueEnding",
    title: "皆大歡喜・雙王蜜月與女王登基",
    ribbon: "TRUE ENDING",
    image: "codex-honeymoon-cg.webp",
    lines: Object.freeze([
      "別西卜在撒旦懷裡刷刷簽下《王位放棄契約書》，見證人欄位寫著：{hero}。",
      "兩人帶著紫色貓咪頸枕繼續環遊世界度蜜月，明信片每週寄回王宮。",
      "莉莉絲順利登基，第一道聖旨：{hero} 的時薪調漲 10 銅板。（她說這已經很多了。）",
    ]),
  }),
  B: Object.freeze({
    id: "B",
    medal: "endingB",
    title: "墨鏡之王・見證世紀婚禮",
    ribbon: "HEART ENDING",
    image: "vfx-heart-attack.webp",
    lines: Object.freeze([
      "《愛妻解鎖 108 姿勢（？）全圖鑑》讓撒旦的醋意化為滿滿的愛。",
      "魔王城甜蜜寢宮舉辦世紀婚禮，全場愛心煙火亮到全王國都看得見。",
      "唯一沒被閃瞎的賓客，是戴著抗閃光墨鏡的 {hero}——你被封為「墨鏡之王」，坐在主桌最佳視角。",
    ]),
  }),
  C: Object.freeze({
    id: "C",
    medal: "endingC",
    title: "莉莉絲的鐵血財政改革",
    ribbon: "OVERTIME ENDING",
    image: "codex-characters.webp",
    lines: Object.freeze([
      "{hero} 把撒旦打得毫無還手之力，莉莉絲在水晶球另一端滿意地拍手。",
      "「蜜月？預算沒了。」別西卜與撒旦被押回王宮，每天並肩批公文到深夜。",
      "莉莉絲推動鐵血財政改革，國庫翻倍——你的加班費……下個月再說。",
    ]),
  }),
  D: Object.freeze({
    id: "D",
    medal: "endingD",
    title: "1% 意難平・認真上班的國王",
    ribbon: "HIDDEN BAD END",
    image: null,
    lines: Object.freeze([
      "四位冒險者都來過了，卻沒有人留下任何一點傳說。",
      "撒旦的詛咒沒有解除，他把自己關進寢宮，再也不肯出來。",
      "別西卜含著淚回到王座，一份一份地批起公文——他第一次，認真上班了。",
      "見證人欄位上，只寫著：{hero}。",
    ]),
  }),
});

export const CLEAR_HISTORY_KEY = "fatesword.clearHistory";
export const ROUTE_HISTORY_KEY = "fatesword.routeHistory";
export const UNLUCKY_BONUS_KEY = "fatesword.unluckyBonus";
export const UNLUCKY_BONUS = 50;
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
  return Array.isArray(list) ? list.filter(e => e && typeof e.classId === "string") : [];
}

/** 結局 D: the last four clears (this one included) are four classes, zero medals each. */
export function qualifiesForHiddenEnding(history) {
  const last = (history ?? []).slice(-4);
  if (last.length < 4) return false;
  const classes = new Set(last.map(e => e.classId));
  return classes.size === CLASSES.length && last.every(e => (Number(e.medals) || 0) === 0);
}

/**
 * Which ending this clear earns. `history` = earlier clears (not this one);
 * `medals` = medals triggered this run (story medals excluded).
 */
export function determineEnding(player, { history = [], medals = 0 } = {}) {
  const current = { classId: player?.classId, medals };
  if (qualifiesForHiddenEnding([...history, current])) return "D";
  const romance = romanceOf(player);
  if (romance.heartMode && Number(player?.items?.[SUNGLASSES_KEY]) > 0) return "B";
  if (romance.affinity.lilith >= AFFINITY_MAX_STAGE && romance.affinity.satan <= 0) return "C";
  return "A";
}

/** Store a clear and return the medals it earns across runs. */
export function recordClear(player, { ending, medals = 0 } = {}, storage) {
  const history = [
    ...readClearHistory(storage),
    { classId: player?.classId, medals: Number(medals) || 0, ending },
  ].slice(-12);
  writeJson(CLEAR_HISTORY_KEY, history, storage);
  const out = [ENDINGS[ending]?.medal].filter(Boolean);
  const cleared = new Set(history.map(e => e.classId));
  if (CLASSES.every(c => cleared.has(c.id))) out.push("allClasses");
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
  const current = { path: [...(run?.path ?? [])], traps: [...(run?.traps ?? [])] };
  writeJson(ROUTE_HISTORY_KEY, current, storage);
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

/** 皇家設定集 page 2 unlocks after any ending, 3+ medals, or in dev mode. */
export function codexCgUnlocked({ medals = 0, dev = false, history = [] } = {}) {
  return dev || medals >= 3 || history.length > 0;
}
