/**
 * Battle VFX planning: which comic effect a cast gets, which enemies it hit,
 * and the floating "SLASH! -18" words. Pure: Home.tsx diffs the combat state
 * before and after useSkill and hands the plan to <SkillVfx>.
 */
import { FUSIONS, SKILLS } from "../data/skills.js";

/** Effect family per base skill. */
export const VFX_KIND = Object.freeze({
  fireball: "fire",
  meteor: "fire",
  frost: "ice",
  slash: "slash",
  whirlwind: "slash",
  backstab: "slash",
  poison: "poison",
  clones: "shadow",
  shadowlash: "shadow",
  siphon: "shadow",
  smite: "holy",
  judgment: "holy",
  holyjudgment: "holy",
  heal: "heal",
  guard: "shield",
  magicshield: "shield",
  sanctuary: "shield",
  smoke: "shield",
  resolve: "shield",
  basic: "slash",
});

/** The comic word that pops over a hit enemy. */
export const HIT_WORDS = Object.freeze({
  fire: "BOOM!",
  ice: "FREEZE!",
  slash: "SLASH!",
  poison: "TOXIC!",
  shadow: "SHADOW!",
  holy: "SMITE!",
  fusion: "KABOOM!!",
});
export const CRIT_WORD = "CRITICAL!!";

/** Two colours + main family for each fusion's cut-in banner. */
export const FUSION_STYLE = Object.freeze({
  flameblade: { colors: ["#ff6a1a", "#ffd84a"], kind: "fire" },
  templecross: { colors: ["#ffd84a", "#e9f2ff"], kind: "holy" },
  iaisatsujin: { colors: ["#3ad6ff", "#8a3cff"], kind: "slash" },
  chaoscannon: { colors: ["#ffe066", "#5b1aa8"], kind: "holy" },
  poisonelementalarray: { colors: ["#7cf5ff", "#4fd16a"], kind: "poison" },
  shadowrequiem: { colors: ["#c8a6ff", "#2a0d3a"], kind: "shadow" },
});

/** Effect timings (ms): projectile/beam, then the hit, then the state lands. */
export const VFX_TIMING = Object.freeze({
  travel: 450,
  hitAt: 300,
  shake: 300,
  cutIn: 350,
  fusionHitAt: 650,
  fusionDone: 950,
  done: 480,
});

const FUSION_IDS = new Set(FUSIONS.map(f => f.id));

export function fusionIdOf(id) {
  if (FUSION_IDS.has(id)) return id;
  const hit = FUSIONS.find(f => f.baseId === id || id?.startsWith?.(`${f.id}_`));
  return hit ? hit.id : null;
}

export function isFusionCast(id) {
  return fusionIdOf(id) != null;
}

/** "fire" | "ice" | "slash" | "poison" | "shadow" | "holy" | "heal" | "shield" | "fusion" */
export function vfxKindFor(id) {
  if (isFusionCast(id)) return "fusion";
  if (VFX_KIND[id]) return VFX_KIND[id];
  const def = SKILLS[id];
  if (def?.healing != null) return "heal";
  if (def?.shield != null) return "shield";
  if (def?.tags?.includes("神聖")) return "holy";
  if (def?.tags?.includes("暗黑")) return "shadow";
  return "slash";
}

export function hitLabel(kind, damage, crit = false) {
  const word = crit ? CRIT_WORD : HIT_WORDS[kind] ?? HIT_WORDS.slash;
  return `${word} -${Math.max(0, Math.round(damage))}`;
}

function newLogLines(before, after) {
  const a = before?.log ?? [];
  const b = after?.log ?? [];
  return b.slice(a.length);
}

/**
 * Plan the effect for one cast.
 * Returns {
 *   kind, fusion: { id, name, colors } | null, targetId,
 *   hits: [{ id, damage, crit, label }], heal, shield, support
 * }.
 */
export function planVfx(before, after, skillId, targetId) {
  const kind = vfxKindFor(skillId);
  const fusionId = fusionIdOf(skillId);
  const lines = newLogLines(before, after);
  const crit = lines.some(line => /暴擊|爆擊|會心/.test(line));
  const prior = new Map((before?.enemies ?? []).map(e => [e.id, e]));
  const hitKind = kind === "fusion" ? "fusion" : kind;
  const hits = (after?.enemies ?? [])
    .map(e => {
      const was = prior.get(e.id);
      if (!was) return null;
      const lost = Math.max(0, was.hp) - Math.max(0, e.hp);
      const shieldLost = Math.max(0, (was.shield || 0) - (e.shield || 0));
      const damage = lost + shieldLost;
      if (damage <= 0) return null;
      return { id: e.id, damage, crit, label: hitLabel(hitKind, damage, crit) };
    })
    .filter(Boolean);
  const p0 = before?.player ?? {};
  const p1 = after?.player ?? {};
  const heal = Math.max(0, (p1.hp ?? 0) - (p0.hp ?? 0));
  const shield = Math.max(0, (p1.shield ?? 0) - (p0.shield ?? 0));
  const support =
    kind === "heal" || heal > 0 ? "heal" : kind === "shield" || shield > 0 ? "shield" : null;
  const fusionDef = fusionId ? FUSIONS.find(f => f.id === fusionId) : null;
  return {
    kind,
    fusion: fusionDef
      ? {
          id: fusionDef.id,
          name: fusionDef.name,
          colors: FUSION_STYLE[fusionDef.id]?.colors ?? ["#ffd84a", "#8a3cff"],
          kind: FUSION_STYLE[fusionDef.id]?.kind ?? "fire",
        }
      : null,
    targetId: hits.some(h => h.id === targetId) ? targetId : hits[0]?.id ?? targetId ?? null,
    hits,
    heal,
    shield,
    support,
  };
}
