/**
 * Same-name skill stacking (Lv.2, Lv.3, ...) and the rare
 * 【機率女神睡著了 · 乘法小沙比斯】.
 *
 * Every skill has one "stack stat": the number that grows when a copy is
 * stacked on top (damage per hit, healing, shield, or a percentage for the
 * few percentage-only skills). A stacked entry stores `level` and
 * `bonusFlat`, the extra effective amount on top of what its own roll gives.
 * `stackedDefinition` folds that bonus back into the definition, so combat
 * and previews need no special cases. Pure: never mutates its input.
 */
import { SKILLS } from "../data/skills.js";

export const GODDESS_SLEEP_CHANCE = 0.12;
/** When she dozes off: ×2 with 80%, ×3 with 20%. */
export const GODDESS_TRIPLE_CHANCE = 0.2;

const QUALITY_RANK = { weak: 0, normal: 1, strong: 2 };

/** Percentage stack stats are capped so a ×3 nap can't break the game. */
const PCT_STATS = {
  resolve: { key: "attackBonus", cap: 3 },
  magicshield: { key: "damageReduction", strongKey: "strongDamageReduction", cap: 0.95 },
  smoke: { key: "evasion", strongKey: "strongEvasion", cap: 0.95 },
};

/** Which number grows for a skill: { key, strongKey?, kind, cap? }. */
export function stackStat(id) {
  const def = SKILLS[id];
  if (!def) return null;
  if (PCT_STATS[id]) return { ...PCT_STATS[id], kind: "pct" };
  if (def.damage != null)
    return { key: "damage", strongKey: def.strongDamage != null ? "strongDamage" : undefined, kind: "damage" };
  if (def.healing != null) return { key: "healing", kind: "utility" };
  if (def.shield != null) return { key: "shield", kind: "utility" };
  return null;
}

function rollScale(entry, stat) {
  const quality = Number(entry.multiplier) || 1;
  // Combat scales damage by the permanent multiplier, utility only by quality.
  const permanent = stat.kind === "damage" ? Number(entry.permanentMultiplier) || 1 : 1;
  return quality * permanent;
}

function baseStat(def, entry, stat) {
  const strong = entry.quality === "strong";
  return Number(strong && stat.strongKey ? def[stat.strongKey] : def[stat.key]) || 0;
}

/**
 * Effective stack value of an entry, bonus included: damage per hit, heal,
 * shield, or a fraction for percentage skills (before attack buffs).
 */
export function stackValue(entry) {
  const def = SKILLS[entry?.id];
  const stat = stackStat(entry?.id);
  if (!def || !stat) return 0;
  const raw = stat.kind === "pct" && stat.key !== "attackBonus"
    ? baseStat(def, entry, stat) // reduction / evasion ignore the multiplier
    : baseStat(def, entry, stat) * rollScale(entry, stat);
  const value = raw + (Number(entry.bonusFlat) || 0);
  return stat.cap ? Math.min(stat.cap, value) : value;
}

/** Definition with the entry's stacked bonus folded in (combat + previews). */
export function stackedDefinition(definition, entry) {
  const bonus = Number(entry?.bonusFlat) || 0;
  const stat = stackStat(entry?.id);
  if (!bonus || !stat || !definition) return definition;
  const scale =
    stat.kind === "pct" && stat.key !== "attackBonus" ? 1 : rollScale(entry, stat);
  const add = bonus / scale;
  const next = { ...definition };
  for (const key of [stat.key, stat.strongKey]) {
    if (!key || next[key] == null) continue;
    next[key] = next[key] + add;
    if (stat.cap) next[key] = Math.min(stat.cap, next[key]);
  }
  return next;
}

/** Decide whether the goddess dozes off and by how much (null = awake). */
export function goddessNap(rng = Math.random, { forced = false } = {}) {
  if (!forced && rng() >= GODDESS_SLEEP_CHANCE) return null;
  return rng() < GODDESS_TRIPLE_CHANCE ? 3 : 2;
}

/**
 * Stack `incoming` (a freshly rolled copy) onto `existing`.
 * Normal: value adds up. Goddess asleep (`nap` 2 or 3): the CURRENT total is
 * multiplied instead. A better incoming quality also upgrades the card frame.
 * Returns { skill, nap, before, after }.
 */
export function stackSkill(existing, incoming, nap = null) {
  const stat = stackStat(existing.id);
  const before = stackValue(existing);
  const added = stackValue({ ...incoming, bonusFlat: 0 });
  let after = nap ? before * nap : before + added;
  if (stat?.cap) after = Math.min(stat.cap, after);

  const upgrade =
    (QUALITY_RANK[incoming.quality] ?? 0) > (QUALITY_RANK[existing.quality] ?? 0);
  // Keep one roll for the card face: the better one.
  const face = upgrade
    ? {
        quality: incoming.quality,
        multiplier: incoming.multiplier,
        dice: [...incoming.dice],
        total: incoming.total,
        anomaly: incoming.anomaly ?? null,
        displayName: incoming.displayName ?? existing.displayName,
        permanentMultiplier: incoming.permanentMultiplier ?? 1,
      }
    : {};
  const merged = { ...existing, ...face };
  const own = stackValue({ ...merged, bonusFlat: 0 });
  const skill = {
    ...merged,
    level: (Number(existing.level) || 1) + 1,
    bonusFlat: Math.max(0, after - own),
    ...(nap ? { napMultiplier: nap } : {}),
  };
  return { skill, nap, before, after: stackValue(skill) };
}

/** Rounded display of a stack value (percent skills as %). */
export function formatStack(id, value) {
  const stat = stackStat(id);
  if (stat?.kind === "pct") return `${Math.round(value * 100)}%`;
  return String(Math.round(value));
}

export const GODDESS_LINE = nap => `機率女神睡著了!! 偷塞乘法小沙比斯 (×${nap})!!`;

/**
 * Put a newly obtained skill into the bar. Same id at the target slot (or
 * anywhere when no slot is given) → stack instead of replacing. `nap` is the
 * goddess result for this gain; on a brand-new skill it multiplies its value.
 * Returns { skills, result } where result is null for a plain insert.
 */
export function learnInto(skills, skill, nap = null) {
  const { replaceIndex, ...clean } = skill;
  const next = [...skills];
  const existing = next.findIndex(s => s.id === clean.id);
  const index = replaceIndex ?? (existing >= 0 ? existing : next.length);
  const prev = next[index];
  if (prev && prev.id === clean.id) {
    const result = stackSkill(prev, clean, nap);
    next[index] = { ...result.skill, cooldownLeft: prev.cooldownLeft ?? 0 };
    return { skills: next.slice(0, 4), result };
  }
  let fresh = { ...clean, level: 1, bonusFlat: 0 };
  let result = null;
  if (nap) {
    const before = stackValue(fresh);
    const stat = stackStat(fresh.id);
    let after = before * nap;
    if (stat?.cap) after = Math.min(stat.cap, after);
    fresh = { ...fresh, bonusFlat: after - before, napMultiplier: nap };
    result = { skill: fresh, nap, before, after: stackValue(fresh) };
  }
  next[index] = fresh;
  return { skills: next.slice(0, 4), result };
}

/** Word for the stack stat in banners: 預估傷害 / 回復 / 護盾 / 效果. */
export function stackLabel(id) {
  const stat = stackStat(id);
  if (!stat) return "效果";
  if (stat.kind === "damage") return "預估傷害";
  if (stat.key === "healing") return "回復";
  if (stat.key === "shield") return "護盾";
  return "效果";
}

/** Shrine banner preview: what stacking `incoming` on the owned copy gives. */
export function stackPreview(owned, incoming) {
  const { skill, before, after } = stackSkill(owned, incoming);
  return {
    from: Number(owned.level) || 1,
    to: skill.level,
    label: stackLabel(owned.id),
    before: formatStack(owned.id, before),
    after: formatStack(owned.id, after),
  };
}
