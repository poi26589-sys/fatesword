/**
 * v7 跨職業技能取得規則: at most 3 cross-class skills per run. Free chances are
 * drawn at the start (0 次 5% ／ 1 次 60% ／ 2 次 35%) and open in random
 * chapters; an unused chance is kept. The 3rd (or an extra) one comes only
 * with 《禁忌的跨職秘笈》 (150 金).
 */
import { SKILLS } from "../data/skills.js";

export const CROSS_LIMIT = 3;
export const CROSS_ODDS = Object.freeze([0.05, 0.6, 0.35]);

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

/** { chapters: [1, 2], extra: 0, used: 0 } for a fresh run. */
export function rollCrossPlan(rng = Math.random) {
  const r = rng();
  if (r < CROSS_ODDS[0]) return { chapters: [], extra: 0, used: 0 };
  if (r < CROSS_ODDS[0] + CROSS_ODDS[1])
    return { chapters: [pick([1, 1, 2], rng)], extra: 0, used: 0 };
  return { chapters: [...pick([[1, 2], [1, 3], [2, 3]], rng)], extra: 0, used: 0 };
}

/** Saves from before v7 have no plan: they keep the full allowance. */
export function crossPlanOf(player) {
  return player?.crossPlan ?? { chapters: [1, 1], extra: 0, used: 0 };
}

/** Does this skill count as cross-class for the player? (Dark gifts are the priest's own.) */
export function isCrossClass(player, skillId) {
  const owner = SKILLS[skillId]?.classId;
  if (!owner || owner === player?.classId) return false;
  return !(owner === "dark" && player?.classId === "priest");
}

/** Chances open right now in this chapter. */
export function crossChances(player, chapter = 1) {
  const plan = crossPlanOf(player);
  const open = plan.chapters.filter(c => c <= chapter).length + (Number(plan.extra) || 0);
  return Math.max(0, Math.min(CROSS_LIMIT, open) - (Number(plan.used) || 0));
}

/** May this skill be learned now? Skills already carried can always be upgraded. */
export function canLearnCross(player, skillId, chapter = 1) {
  if (!isCrossClass(player, skillId)) return true;
  if ((player?.skills ?? []).some(s => s.id === skillId)) return true;
  return crossChances(player, chapter) > 0;
}

export function spendCross(player, skillId, had = false) {
  if (had || !isCrossClass(player, skillId)) return player;
  const plan = crossPlanOf(player);
  return { ...player, crossPlan: { ...plan, used: (Number(plan.used) || 0) + 1 } };
}

/** 《禁忌的跨職秘笈》: one more chance, usable at once. */
export function grantForbiddenBook(player) {
  const plan = crossPlanOf(player);
  return {
    ...player,
    crossPlan: { ...plan, extra: (Number(plan.extra) || 0) + 1 },
    items: { ...(player.items ?? {}), plate: 1 },
  };
}

/** Line for the altar: what is left and when the next chance opens. */
export function crossStatus(player, chapter = 1) {
  const plan = crossPlanOf(player);
  const left = crossChances(player, chapter);
  if (left > 0) return `跨職機緣：現在可學 ${left} 招其他職業技能`;
  const later = plan.chapters.find(c => c > chapter);
  if (later) return "跨職機緣尚未出現：這章先專心練自己的職業吧";
  return "本輪免費跨職機緣已用完（黑市《禁忌的跨職秘笈》可再開 1 次）";
}
