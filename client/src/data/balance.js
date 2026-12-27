/**
 * v7「6_戰鬥與數值平衡表」— the single home of every number on that sheet.
 * Data and small pure lookups only; combatEngine / skillPreview / Home read it.
 */

/** 冒險者職業: HP, base attack (one ×1.0 skill) and starting shield. */
export const CLASS_STATS = Object.freeze({
  swordsman: Object.freeze({ hp: 110, attack: 12, shield: 0 }),
  mage: Object.freeze({ hp: 100, attack: 15, shield: 0 }),
  priest: Object.freeze({ hp: 95, attack: 11, shield: 5 }),
  assassin: Object.freeze({ hp: 105, attack: 14, shield: 0 }),
});

/** 擲骰傷害倍率: 0 ／ 1–5 ／ 6–8 ／ 9–10 ／ 11 ／ 12. */
export const DICE_TIERS = Object.freeze([
  Object.freeze({ min: 0, max: 0, multiplier: 0, name: "打空" }),
  Object.freeze({ min: 1, max: 5, multiplier: 0.7, name: "失手擦傷" }),
  Object.freeze({ min: 6, max: 8, multiplier: 1, name: "一般命中" }),
  Object.freeze({ min: 9, max: 10, multiplier: 1.5, name: "強力重擊" }),
  Object.freeze({ min: 11, max: 11, multiplier: 1.8, name: "神技" }),
  Object.freeze({ min: 12, max: 12, multiplier: 2, name: "雙六神技" }),
]);
export function diceMultiplier(total) {
  const t = Math.max(0, Math.min(12, Math.floor(Number(total) || 0)));
  return DICE_TIERS.find(tier => t >= tier.min && t <= tier.max).multiplier;
}

/**
 * 跨職搭配折減: `attack` replaces the class base attack when this class uses a
 * plain skill of that class; `duo` / `trio` replace ×1.8 / ×2.5 on fusions
 * that contain it; `shield` is the survival bonus the sheet hands back.
 */
export const CROSS_PENALTY = Object.freeze({
  mage: Object.freeze({ swordsman: Object.freeze({ attack: 10, duo: 1.5, trio: 2.2, shield: 5 }) }),
  priest: Object.freeze({ swordsman: Object.freeze({ attack: 9, duo: 1.5, trio: 2.2, shield: 5 }) }),
  assassin: Object.freeze({
    swordsman: Object.freeze({ attack: 10, duo: 1.55, trio: 2.25, shield: 0 }),
    priest: Object.freeze({ attack: 9, duo: 1.65, trio: 2.35, shield: 0 }),
  }),
});
export const FUSION_TIERS = Object.freeze({ duo: 1.8, trio: 2.5 });
/** 頭頂白瓷盤子: all damage +10% (×2 → ×2.2). */
export const PLATE_BONUS = 0.1;
/** 黑化被動: dark-path damage +15% (×2.2 → ×2.53). */
export const DARK_BONUS = 0.15;
/** ACH-07 對子之神: pairs hit 10% harder. */
export const PAIR_BONUS = 0.1;

/** Base attack of `classId` using a plain skill that belongs to `skillClass`. */
export function attackBase(classId, skillClass = classId) {
  const own = CLASS_STATS[classId];
  if (!own) return CLASS_STATS[skillClass]?.attack ?? 0;
  return CROSS_PENALTY[classId]?.[skillClass]?.attack ?? own.attack;
}

/**
 * Damage factor for a card whose printed numbers assume its own class
 * (a mage's 重劈斬 prints 12 but swings for 10 → ×10/12).
 */
export function classFactor(classId, skillClass) {
  const printed = CLASS_STATS[skillClass]?.attack;
  if (!CLASS_STATS[classId] || !printed || classId === skillClass) return 1;
  return attackBase(classId, skillClass) / printed;
}

/** Fusion tier for this class: { multiplier, shield }. `classes` = classes in play. */
export function fusionTier(classId, classes, trio = false) {
  const key = trio ? "trio" : "duo";
  let multiplier = FUSION_TIERS[key];
  let shield = 0;
  for (const other of classes ?? []) {
    const cut = CROSS_PENALTY[classId]?.[other];
    if (!cut) continue;
    multiplier = Math.min(multiplier, cut[key]);
    shield = Math.max(shield, cut.shield);
  }
  return { multiplier, shield };
}

/** 魔物數值: normal foes sit inside the chapter's range, ranked ones are fixed. */
export const MOB_RANGE = Object.freeze({
  1: Object.freeze({ hp: [40, 55], attack: [8, 10] }),
  2: Object.freeze({ hp: [65, 80], attack: [11, 13] }),
  3: Object.freeze({ hp: [95, 115], attack: [14, 17] }),
});
export const ELITE_STATS = Object.freeze({
  1: Object.freeze({ hp: 85, attack: 12 }),
  2: Object.freeze({ hp: 105, attack: 13 }),
  3: Object.freeze({ hp: 140, attack: 17 }),
});
export const BOSS_STATS = Object.freeze({
  chickenboss: Object.freeze({ hp: 135, attack: 10 }),
  foxboss: Object.freeze({ hp: 200, attack: 15 }),
  satanboss: Object.freeze({ hp: 320, attack: 21 }),
});
export const TUTORIAL_STATS = Object.freeze({ hp: 30, attack: 4 });
/** Two foes at once share one foe's budget (each gets this much of it). */
export const PAIR_SHARE = 0.6;

/** 機率女神睡著（💤）: the usual and the rare multiplier. */
export const NAP_MULTIPLIERS = Object.freeze({ usual: 1.5, rare: 2 });
/**
 * 雙六 ×2 and a 💤 ×2 would be ×4 together. A nap may lift a skill to at most
 * this many times its printed base; ordinary level growth comes on top.
 */
export const COMBINED_MULTIPLIER_CAP = 3;
/** 蜜月營火休整站: A heal (share of max HP) or B 熟練度 for one carried skill. */
export const CAMP_RULES = Object.freeze({ heal: 0.35, exp: 4 });
/** 休整: 40% max HP between chapters (sheet says 30% and 50%; settled on 40%). */
export const CHAPTER_REST_HEAL = 0.4;
/** 歐非守恆定律: 撒旦 −15% attack, +15% crit for the player. */
export const BALANCE_LAW = Object.freeze({ satanAttack: 0.15, crit: 0.15 });
