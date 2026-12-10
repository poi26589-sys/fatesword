/**
 * 單體技能智慧目標: with one enemy standing, a single-target skill fires at
 * it straight away; with two or more, the player picks a target first.
 */
import { FUSION_BY_ID, SKILLS } from "../data/skills.js";

/** Does this skill hit one chosen enemy (vs. self / all enemies)? */
export function needsEnemyTarget(skillId) {
  if (skillId === "basic") return true;
  const def = SKILLS[skillId] ?? FUSION_BY_ID[skillId];
  if (!def || def.targeting === "all") return false;
  return def.damage != null || def.poisonBurst != null;
}

/**
 * Where a cast should land. `chosen` = an enemy the player just tapped.
 * Returns { aim, pick }: pick = true means "ask which enemy" first.
 */
export function resolveSkillTarget(combat, skillId, chosen = null) {
  const alive = (combat?.enemies ?? []).filter(e => e.hp > 0);
  const first = alive[0]?.id ?? null;
  if (!needsEnemyTarget(skillId) || alive.length <= 1) return { aim: first, pick: false };
  if (chosen && alive.some(e => e.id === chosen)) return { aim: chosen, pick: false };
  return { aim: null, pick: true };
}
