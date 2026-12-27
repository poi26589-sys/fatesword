/**
 * v1.0 正式角色命名 + 玩家自訂冒險者名字（3～6 字）.
 * Story text may carry a `{hero}` placeholder that withHero() fills in.
 */
export const CAST = Object.freeze({
  lilith: Object.freeze({
    id: "lilith",
    name: "莉莉絲",
    en: "Lilith",
    icon: "👑",
    role: "公主・腹黑逼宮派",
    profile: "手握蓋好印章的《王位放棄契約書》，每天都在等哥哥別西卜簽名。表面兄妹情深，實則財政鐵腕。",
  }),
  beelzebub: Object.freeze({
    id: "beelzebub",
    name: "別西卜",
    en: "Beelzebub",
    icon: "🐱",
    role: "國王・慵懶美男子",
    profile: "抱著紫色貓咪頸枕、一看到公文就想睡。被撒旦擄走後反而過得比在王宮開心。",
  }),
  satan: Object.freeze({
    id: "satan",
    name: "撒旦",
    en: "Satan",
    icon: "😈",
    role: "魔王・195cm 威武猛男",
    profile: "100% 純度戀愛腦＋重度醋罈子。只要別西卜多看別人一眼，整個魔界就會跟著抓狂。",
  }),
  goddess: Object.freeze({
    id: "goddess",
    name: "機率女神",
    en: "Goddess",
    icon: "🎲",
    role: "腹黑神明・場邊啦啦隊",
    profile: "每天幫全世界計算 49 種樣本空間。算數學的人她喜歡，請她喝全糖珍奶的人她更喜歡。",
  }),
});
export const CAST_IDS = Object.freeze(["lilith", "beelzebub", "satan", "goddess"]);
/** 👾 魔物軍團: friendliness lives on `romance.monsters`, not in the 好感 table. */
export const MONSTERS = Object.freeze({ id: "monsters", name: "魔物", icon: "👾", role: "魔物軍團" });
/** One 魔物好感度 per chapter: 中式 (迷霧森林) / 西式 (溫泉鄉) / 日式 (魔王城). */
export const MONSTER_CLANS = Object.freeze({
  1: Object.freeze({ name: "魔物(中式)", short: "中", role: "第一章・迷霧森林的魔物" }),
  2: Object.freeze({ name: "魔物(西式)", short: "西", role: "第二章・古代遺蹟溫泉鄉的魔物" }),
  3: Object.freeze({ name: "魔物(日式)", short: "日", role: "第三章・魔王城甜蜜寢宮的魔物" }),
});
export function monsterClan(chapter) {
  return MONSTER_CLANS[chapter] ?? MONSTER_CLANS[1];
}
/** 三陣營: the ones that ACH-13 and ending E look at. */
export const FACTION_IDS = Object.freeze(["lilith", "beelzebub", "satan"]);

export const HERO_NAME_KEY = "fatesword.heroName";
export const HERO_NAME_MIN = 3;
export const HERO_NAME_MAX = 6;
export const DEFAULT_HERO_NAME = "無名冒險者";

/** 🎲 隨機社畜名 */
export const RANDOM_HERO_NAMES = Object.freeze([
  "加班小可憐",
  "不想當勇者",
  "骰子絕緣體",
  "領最低時薪",
  "吃瓜第一名",
  "準時下班魂",
  "月底吃土人",
  "非酋本酋",
  "請假被駁回",
  "背鍋專業戶",
]);

/** Trim and collapse runs of whitespace (「阿　　財」 → 「阿 財」). */
export function collapseName(name) {
  return String(name ?? "").replace(/[\s　]+/g, " ").trim();
}

const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("zh-Hant", { granularity: "grapheme" })
    : null;

/**
 * Visible characters: user-perceived graphemes, so 👨‍👩‍👧 or 🇹🇼 count as one,
 * same as a CJK character. Whitespace runs count once.
 */
export function nameLength(name) {
  const text = collapseName(name);
  if (!segmenter) return [...text].length;
  let n = 0;
  for (const _ of segmenter.segment(text)) n += 1;
  return n;
}

export const HERO_NAME_HINT = `請輸入 ${HERO_NAME_MIN}～${HERO_NAME_MAX} 個字（可使用🎲隨機產生）`;

/** "" when fine, otherwise the hint shown in red under the input. */
export function heroNameError(name) {
  const n = nameLength(name);
  return n < HERO_NAME_MIN || n > HERO_NAME_MAX ? HERO_NAME_HINT : "";
}

/** Trimmed name, or the default when it is not 3～6 characters. */
export function cleanHeroName(name) {
  const trimmed = collapseName(name);
  return heroNameError(trimmed) ? DEFAULT_HERO_NAME : trimmed;
}

export function randomHeroName(rng = Math.random, current = "") {
  const pool = RANDOM_HERO_NAMES.filter(n => n !== current);
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

/** Replace every {hero} in a story line with the adventurer's name. */
export function withHero(text, name) {
  return String(text ?? "").replace(/\{hero\}/g, cleanHeroName(name));
}

export function readHeroName(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const saved = store?.getItem(HERO_NAME_KEY) ?? "";
    return heroNameError(saved) ? "" : saved;
  } catch {
    return "";
  }
}

export function writeHeroName(name, storage) {
  try {
    (storage ?? globalThis.localStorage)?.setItem(HERO_NAME_KEY, cleanHeroName(name));
  } catch {
    /* private mode */
  }
}
