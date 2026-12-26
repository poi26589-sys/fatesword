/**
 * 金幣產出 (v1.4: half of v1.1, so a visit to 阿財 is a choice, not a
 * clear-out). Event rewards live with their event in sideQuests.js; prices in
 * merchantItems.js. Everything else that hands out gold is here.
 */
/** Every new run starts with this, so most first visits to 阿財 can buy something. */
export const START_GOLD = 20;
/** A won fight, by node kind (奇遇加戰 pays like a normal battle). */
export const BATTLE_GOLD = Object.freeze({ battle: 15, elite: 35, boss: 50 });
export function battleGold(kind) {
  return BATTLE_GOLD[kind] ?? BATTLE_GOLD.battle;
}
/** Paid instead of a skill copy that would pass the chapter's level cap. */
export const CAP_REFUND_GOLD = 5;
/** 莉莉絲's allowance at a new chapter, and the MAX extra. */
export const LILITH_ALLOWANCE = 5;
export const LILITH_MAX_GOLD = 3;
/** 《早起打卡考勤表》, at a new chapter. */
export const TIMECARD_GOLD = 8;
/** 皇室報帳單: taken off the next purchase. */
export const EXPENSE_NOTE_VALUE = 15;
/** Banked for the next run. */
export const NEXT_RUN_BONUS = Object.freeze({ unlucky: 25, lightbulb: 25, zero: 8, firstDeath: 5 });
