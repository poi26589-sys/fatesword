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
/**
 * 三選一補給: one of these on top of every won fight's gold and small heal —
 * 熟練度 for one carried skill, HP, or a little extra gold. Harder fights give more.
 */
export const BATTLE_SUPPLY = Object.freeze({
  exp: 2,
  heal: Object.freeze({ battle: 10, elite: 12, boss: 15 }),
  gold: Object.freeze({ battle: 5, elite: 7, boss: 8 }),
});
export function supplyFor(kind) {
  const { exp, heal, gold } = BATTLE_SUPPLY;
  return { exp, heal: heal[kind] ?? heal.battle, gold: gold[kind] ?? gold.battle };
}
/** 魔物好感度 ≥ 3: now and then a won fight tips this much. */
export const MONSTER_TIP_GOLD = 3;
/** Paid instead of a copy of a skill that is already Lv.5. */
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
