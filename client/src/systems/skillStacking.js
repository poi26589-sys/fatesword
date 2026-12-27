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
import { COMBINED_MULTIPLIER_CAP, NAP_MULTIPLIERS } from "../data/balance.js";
import { ANOMALIES } from "../data/anomalies.js";
import { MASTERY_PASSIVES } from "../data/masteryQuips.js";

/** v7: heals, shields and buffs never scale past ×1.5 (×1.8／×2 is damage only). */
export const UTILITY_MULTIPLIER_CAP = 1.5;
/** Frames are ranked by their dice multiplier: ×0.7 < ×1 < ×1.5 < ×1.8 < ×2. */
const faceRank = entry => {
  const m = Number(entry?.multiplier);
  return Number.isFinite(m) ? m : 1;
};

export const GODDESS_SLEEP_CHANCE = 0.12;
/** When she dozes off: ×1.5 with 80%, ×2 with 20%. */
export const GODDESS_TRIPLE_CHANCE = 0.2;

/**
 * 只升不降: a stack or upgrade that would not raise the value gets this
 * much on top of the old value instead (damage / healing / shield points;
 * percentage skills get +4%).
 */
export const GROWTH_FLOOR = 4;

/**
 * v0.5 anti-snowball: a stacked copy adds a gentle step (weak +4, normal +5,
 * strong +6; percentage skills +4/5/6%) instead of its whole value, up to
 * Lv.5 in any chapter: 熟練度 alone sets the pace.
 */
export const STACK_STEP = Object.freeze({ weak: 4, normal: 5, strong: 6 });
export const MAX_SKILL_LEVEL = 5;

/**
 * 熟練度: one cast = 1 EXP. Points needed to leave each level; Lv.5 is the end
 * of all damage growth. Past it, casts count as `masteryExp` until the harmless
 * passive unlocks (data/masteryQuips.js).
 */
export const EXP_TO_NEXT = Object.freeze({ 1: 3, 2: 6, 3: 10, 4: 15 });
export const MASTERY_GOAL = 5;
export function expToNext(level) {
  return EXP_TO_NEXT[Math.max(1, Number(level) || 1)] ?? 0;
}
export function isMaxLevel(entry) {
  return (Number(entry?.level) || 1) >= MAX_SKILL_LEVEL;
}
/** The passive a skill earns: damage skills tip gold, the rest heal a little. */
export function masteryPassive(id) {
  return MASTERY_PASSIVES[stackStat(id)?.kind === "damage" ? "damage" : "utility"];
}
/** Multi-hit skills split a step across their hits (影分身 ×4 grows ~+5 total, not +20). */
function perHit(id, step) {
  const hits = Number(SKILLS[id]?.hits) || 1;
  return hits > 1 ? Math.max(1, Math.round(step / hits)) : step;
}
function stackStep(id, quality) {
  const step = STACK_STEP[quality] ?? STACK_STEP.normal;
  return stackStat(id)?.kind === "pct" ? step / 100 : perHit(id, step);
}

/** Damage skills hitting this hard (all hits, after stacking) need CD ≥ 1. */
export const HIGH_POWER_DAMAGE = 28;
/** Cooldown after a cast: the skill's own CD, at least 1 for big hitters. */
export function effectiveCooldown(entry) {
  const def = SKILLS[entry?.id];
  const base = Number(def?.cooldown) || 0;
  if (stackStat(entry?.id)?.kind !== "damage") return base;
  const hits = Number(def?.hits) || 1;
  return stackValue(entry) * hits >= HIGH_POWER_DAMAGE ? Math.max(1, base) : base;
}
export const FLOOR_LINE = "雖然骰子很臉黑，但看在你這麼努力的份上，保底 +4 威力！";

function floorStep(id) {
  return stackStat(id)?.kind === "pct" ? GROWTH_FLOOR / 100 : perHit(id, GROWTH_FLOOR);
}

/** Card-face fields taken from a roll (quality frame, dice, egg name). */
export function faceFromRoll(id, roll, fallback = {}) {
  return {
    quality: roll.quality,
    multiplier: roll.multiplier,
    dice: [...roll.dice],
    total: roll.total,
    anomaly: roll.anomaly ?? null,
    displayName:
      roll.displayName ??
      (roll.anomaly === ANOMALIES.egg.id ? "丟生雞蛋" : SKILLS[id]?.name ?? fallback.displayName),
  };
}

/** Never-lower guard: returns [after, floored]. Capped skills stop at the cap. */
function guardGrowth(id, before, after) {
  const cap = stackStat(id)?.cap;
  if (after > before) return [after, false];
  const raised = before + floorStep(id);
  return [cap ? Math.min(cap, raised) : raised, true];
}

/** Percentage stack stats are capped so a nap can't break the game. */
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
  // A 0+0 card (×0) still stores its growth on the weak scale.
  const face = Number.isFinite(Number(entry.multiplier)) ? Number(entry.multiplier) || 0.7 : 1;
  const quality = stat.kind === "damage" ? face : Math.min(UTILITY_MULTIPLIER_CAP, face);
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
  return rng() < GODDESS_TRIPLE_CHANCE ? NAP_MULTIPLIERS.rare : NAP_MULTIPLIERS.usual;
}

/**
 * Value after a nap: ×`nap`, but 雙六／神技 and 💤 together never lift a skill past
 * COMBINED_MULTIPLIER_CAP × its printed base (plus what its levels added).
 */
function nappedValue(entry, nap) {
  const stat = stackStat(entry.id);
  const def = SKILLS[entry.id];
  const before = stackValue(entry);
  if (!stat || !def) return before * nap;
  const permanent = stat.kind === "damage" ? Number(entry.permanentMultiplier) || 1 : 1;
  const levels = ((Number(entry.level) || 1) - 1) * stackStep(entry.id, "normal");
  const ceiling = (Number(def[stat.key]) || 0) * permanent * COMBINED_MULTIPLIER_CAP + levels;
  const after = Math.max(before, Math.min(before * nap, ceiling));
  return stat.cap ? Math.min(stat.cap, after) : after;
}

/**
 * Stack `incoming` (a freshly rolled copy) onto `existing`.
 * Normal: value adds up. Goddess asleep (`nap`): the CURRENT total is
 * multiplied instead (see nappedValue), never worth less than a plain copy. 只升不降: the card frame only ever moves up (a worse
 * incoming quality keeps the old frame), and if the result would not beat
 * the old value, it becomes old value + GROWTH_FLOOR (`floored: true`).
 * Returns { skill, nap, before, after, floored }.
 */
export function stackSkill(existing, incoming, nap = null, { step = incoming.quality } = {}) {
  const stat = stackStat(existing.id);
  const before = stackValue(existing);
  if (isMaxLevel(existing)) {
    // Lv.5: nothing grows.
    return { skill: withPower(existing), nap: null, before, after: before, floored: false, capped: true };
  }
  const plain = before + stackStep(existing.id, step);
  let after = nap ? Math.max(plain, nappedValue(existing, nap)) : plain;
  if (stat?.cap) after = Math.min(stat.cap, after);

  const upgrade =
    faceRank(incoming) > faceRank(existing);
  // Keep one roll for the card face: the better one.
  const face = upgrade
    ? {
        ...faceFromRoll(existing.id, incoming, existing),
        displayName: incoming.displayName ?? existing.displayName,
        permanentMultiplier: Math.max(
          Number(existing.permanentMultiplier) || 1,
          Number(incoming.permanentMultiplier) || 1
        ),
      }
    : {};
  const merged = { ...existing, ...face };
  const own = stackValue({ ...merged, bonusFlat: 0 });
  const [target, floored] = guardGrowth(existing.id, before, Math.max(after, own));
  const skill = withPower({
    ...merged,
    level: (Number(existing.level) || 1) + 1,
    bonusFlat: Math.max(0, target - own),
    ...(nap ? napMark(existing, nap) : {}),
  });
  return { skill, nap, before, after: stackValue(skill), floored };
}

/**
 * Re-roll upgrade of an owned skill (road events: 日記 +1 face, 信鴿祝福).
 * The new roll replaces the card face only if its quality is not lower;
 * level, stacked bonus and lock are kept. If the value would not go up, the
 * floor kicks in: old value + GROWTH_FLOOR and Lv.+1.
 * Returns { skill, before, after, floored, keptQuality }.
 */
export function upgradeSkill(existing, roll) {
  if (isMaxLevel(existing)) {
    const before = stackValue(existing);
    return { skill: withPower(existing), before, after: before, floored: false, keptQuality: true, capped: true };
  }
  const keptQuality =
    faceRank(roll) < faceRank(existing);
  const merged = keptQuality ? { ...existing } : { ...existing, ...faceFromRoll(existing.id, roll, existing) };
  const before = stackValue(existing);
  const own = stackValue({ ...merged, bonusFlat: 0 });
  const stat = stackStat(existing.id);
  let after = own + (Number(existing.bonusFlat) || 0);
  if (stat?.cap) after = Math.min(stat.cap, after);
  const [target, floored] = guardGrowth(existing.id, before, after);
  const level = (Number(existing.level) || 1) + (floored ? 1 : 0);
  const skill = withPower({ ...merged, level, bonusFlat: Math.max(0, target - own) });
  return { skill, before, after: stackValue(skill), floored, keptQuality };
}

/**
 * Growth fields every skill entry carries and that no update may wipe:
 * level, bonusFlat, goddessMultiplierCount (+ napMultiplier, the last ×),
 * the best quality frame, and finalPower (stackValue, kept in sync).
 */
export const GROWTH_FIELDS = Object.freeze([
  "level",
  "bonusFlat",
  "goddessMultiplierCount",
  "napMultiplier",
  "finalPower",
  "exp",
  "maxExp",
  "masteryExp",
  "masteryUnlocked",
]);

/** Stamp finalPower (the effective stack value) onto an entry. */
export function withPower(entry) {
  if (!entry) return entry;
  const level = Math.max(1, Number(entry.level) || 1);
  const maxExp = expToNext(level);
  const count = v => Math.max(0, Math.floor(Number(v) || 0));
  const masteryUnlocked = maxExp === 0 && Boolean(entry.masteryUnlocked);
  return {
    ...entry,
    level,
    exp: Math.min(maxExp, count(entry.exp)),
    maxExp,
    masteryExp: maxExp ? 0 : masteryUnlocked ? MASTERY_GOAL : Math.min(MASTERY_GOAL, count(entry.masteryExp)),
    masteryUnlocked,
    bonusFlat: Math.max(0, Number(entry.bonusFlat) || 0),
    goddessMultiplierCount: Math.max(0, Number(entry.goddessMultiplierCount) || 0),
    finalPower: stackValue(entry),
  };
}

function napMark(entry, nap) {
  return {
    napMultiplier: nap,
    goddessMultiplierCount: (Number(entry.goddessMultiplierCount) || 0) + 1,
  };
}

/**
 * New dice for an owned skill without losing anything (combat shuffles such
 * as 光暗混沌炮): the face changes only if the new quality is not lower, and
 * level / bonus / goddess marks / lock always stay. Value never drops.
 */
export function rerollKeepingGrowth(entry, roll) {
  if (!entry || !roll) return entry;
  if (isMaxLevel(entry)) return withPower(entry); // Lv.5: no more growth of any kind
  const lower = faceRank(roll) < faceRank(entry);
  return withPower(lower ? { ...entry } : { ...entry, ...faceFromRoll(entry.id, roll, entry) });
}

/**
 * Merge a rebuilt entry over the previous one for the same skill: growth
 * fields come from whichever is larger, the quality frame never drops, and
 * finalPower never goes below the old value.
 */
export function mergeGrowth(prev, next) {
  if (!prev || !next || prev.id !== next.id) return withPower(next);
  const keepFace = faceRank(next) < faceRank(prev);
  const face = keepFace ? faceFromRoll(prev.id, prev, prev) : {};
  const merged = {
    ...prev,
    ...next,
    ...face,
    permanentMultiplier: Math.max(
      Number(prev.permanentMultiplier) || 1,
      Number(next.permanentMultiplier) || 1
    ),
    level: Math.max(Number(prev.level) || 1, Number(next.level) || 1),
    goddessMultiplierCount: Math.max(
      Number(prev.goddessMultiplierCount) || 0,
      Number(next.goddessMultiplierCount) || 0
    ),
    napMultiplier: next.napMultiplier ?? prev.napMultiplier,
    ...expOf([prev, next]),
    locked: Boolean(prev.locked || next.locked),
  };
  const own = stackValue({ ...merged, bonusFlat: 0 });
  const target = Math.max(stackValue(prev), own + Math.max(Number(prev.bonusFlat) || 0, Number(next.bonusFlat) || 0));
  return withPower({ ...merged, bonusFlat: Math.max(0, target - own) });
}

/** EXP of the further-trained of two copies. */
function expOf(entries) {
  const rank = e => [Number(e.level) || 1, Number(e.exp) || 0, Number(e.masteryExp) || 0];
  const [best] = [...entries].sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
  });
  return { exp: best.exp, masteryExp: best.masteryExp, masteryUnlocked: entries.some(e => e.masteryUnlocked) };
}

/**
 * Add 熟練度 (a cast +1, 補給「練功筆記」+2). A full bar levels up at once: one
 * ordinary level by the table's middle step (一般 +5). At Lv.5 the points only
 * fill `masteryExp`. `amount` 0 settles a bar an older save left full.
 * Returns { skill, gained, levels, before, after, mastered }.
 */
export function gainExp(entry, amount = 1) {
  let skill = withPower(entry);
  const before = stackValue(skill);
  const from = skill.level;
  if (isMaxLevel(skill)) {
    const masteryExp = Math.min(MASTERY_GOAL, skill.masteryExp + amount);
    const mastered = !skill.masteryUnlocked && masteryExp >= MASTERY_GOAL;
    skill = { ...skill, masteryExp, masteryUnlocked: skill.masteryUnlocked || mastered };
    return { skill, gained: amount, levels: 0, before, after: before, mastered };
  }
  let exp = skill.exp + amount;
  while (!isMaxLevel(skill) && exp >= expToNext(skill.level)) {
    exp -= expToNext(skill.level);
    const base = { ...skill, exp: 0 };
    skill = stackSkill(base, base, null, { step: "normal" }).skill;
  }
  skill = withPower({ ...skill, exp });
  return { skill, gained: amount, levels: skill.level - from, before, after: stackValue(skill), mastered: false };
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
  let fresh = withPower({ ...clean, level: 1, bonusFlat: 0, goddessMultiplierCount: 0 });
  let result = null;
  if (nap) {
    const before = stackValue(fresh);
    const after = nappedValue(fresh, nap);
    fresh = withPower({ ...fresh, bonusFlat: after - before, ...napMark(fresh, nap) });
    result = { skill: fresh, nap, before, after: stackValue(fresh), floored: false };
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
  const { skill, before, after, capped } = stackSkill(owned, incoming);
  return {
    from: Number(owned.level) || 1,
    to: skill.level,
    capped: Boolean(capped),
    label: stackLabel(owned.id),
    before: formatStack(owned.id, before),
    after: formatStack(owned.id, after),
  };
}
