/**
 * Pure, display-only fusion recipe hints, so players never have to open the
 * fusion book: what a carried card still needs, which class to steal from,
 * and which shrine pick completes a recipe right away.
 *
 * A recipe's `materials` is an AND list of slots; a slot is a skill id or an
 * array of alternative ids (OR), e.g. [["fireball"], ["judgment", "siphon"]].
 */
import { CLASSES_BY_ID, FUSIONS, SKILLS } from "../data/skills.js";

/** Normalise a recipe to slots of alternative ids. */
export function fusionSlots(fusion) {
  return (fusion?.materials ?? []).map(slot =>
    Array.isArray(slot) ? slot.flat() : [slot]
  );
}

function ownedSet(owned) {
  if (owned instanceof Set) return owned;
  return new Set(
    (owned ?? [])
      .filter(entry => entry && !(typeof entry === "object" && entry.locked))
      .map(entry => (typeof entry === "string" ? entry : entry.id))
  );
}

/** Alternatives worth advertising: exclusive gifts (神聖審判) can't be picked up. */
export function learnable(slot) {
  const open = slot.filter(id => !SKILLS[id]?.exclusive);
  return open.length ? open : slot;
}

export function skillName(id) {
  return SKILLS[id]?.name ?? id;
}

export function fusionDisplayName(fusion, evil = false) {
  return evil && fusion.evilVariantName ? fusion.evilVariantName : fusion.name;
}

/**
 * Hints for one carried card. Each entry: the fusion, the slots still missing
 * (each a list of alternative ids) and whether the recipe is already complete.
 */
export function fusionHintsForSkill(skillId, owned, { evil = false } = {}) {
  const have = ownedSet(owned);
  return FUSIONS.flatMap(fusion => {
    const slots = fusionSlots(fusion);
    const mine = slots.findIndex(slot => slot.includes(skillId));
    if (mine < 0) return [];
    const missing = slots
      .filter((slot, i) => i !== mine && !slot.some(id => have.has(id)))
      .map(learnable);
    return [
      {
        fusionId: fusion.id,
        name: fusionDisplayName(fusion, evil),
        missing,
        complete: missing.length === 0 && have.has(skillId),
      },
    ];
  });
}

/**
 * Fusion ids this hero can work towards, in book order: any recipe that uses a
 * skill of their own class (黑化牧師: the dark skills too) or a card carried now.
 */
export function relatedFusions(player) {
  const own = new Set([
    ...(CLASSES_BY_ID[player?.classId]?.skills ?? []),
    ...(player?.evil ? Object.values(SKILLS).filter(skill => skill.classId === "dark").map(skill => skill.id) : []),
    ...(player?.skills ?? []).map(skill => skill.id),
  ]);
  return FUSIONS.filter(fusion => fusionSlots(fusion).flat().some(id => own.has(id))).map(fusion => fusion.id);
}

/** Short label like "+重劈斬 ➔ 烈焰魔劍" or "+審判之光/靈魂虹吸 ➔ 光暗混沌炮". */
export function recipeLabel(hint) {
  const need = hint.missing
    .map(slot => `+${slot.map(skillName).join("/")}`)
    .join(" ");
  return `${need} ➔ ${hint.name}`;
}

/**
 * For a shrine pick: recipes this card would complete immediately (with the
 * owned partner cards) and recipes it could join later (partners not owned).
 */
export function fusionHintsForCandidate(candidateId, owned, opts = {}) {
  const have = ownedSet(owned);
  const withPick = new Set([...have, candidateId]);
  const ready = [];
  const potential = [];
  for (const hint of fusionHintsForSkill(candidateId, withPick, opts)) {
    const slots = fusionSlots(FUSIONS.find(f => f.id === hint.fusionId));
    // Already unlocked without this pick: nothing new to advertise.
    if (slots.every(slot => slot.some(id => have.has(id)))) continue;
    // Partner per other slot: the owned card, else every alternative's name.
    const partners = slots
      .filter(slot => !slot.includes(candidateId))
      .map(slot => {
        const mine = slot.find(id => have.has(id));
        return mine ? skillName(mine) : learnable(slot).map(skillName).join("/");
      });
    (hint.complete ? ready : potential).push({ ...hint, partners });
  }
  return { ready, potential };
}

/** Skill classes a shrine target can hand out (the priest trial grants dark gifts). */
export function classesForTarget(target) {
  return target === "priest" ? ["priest", "dark"] : [target];
}

/**
 * Fusions that learning ONE skill of `target` would unlock right away, given
 * the carried cards. Used for the "🔥 可解鎖【烈焰魔劍】" badge.
 */
export function classFusionUnlocks(target, owned, opts = {}) {
  const have = ownedSet(owned);
  const classes = classesForTarget(target);
  const pool = Object.values(SKILLS)
    .filter(skill => classes.includes(skill.classId))
    .map(skill => skill.id);
  const names = new Map();
  for (const id of pool) {
    if (have.has(id)) continue;
    for (const hint of fusionHintsForCandidate(id, have, opts).ready)
      names.set(hint.fusionId, hint.name);
  }
  return [...names.values()];
}
