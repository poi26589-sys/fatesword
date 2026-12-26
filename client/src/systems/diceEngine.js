import { ANOMALIES } from "../data/anomalies.js";
import { diceMultiplier } from "../data/balance.js";

/**
 * Two independent 0..6 dice. `forced` is intended for the developer panel
 * and deterministic tests; null/undefined means use Math.random.
 */
export function rollDice(forced) {
  if (forced === 0) return diceResult(0, 0);
  if (forced === 6) return diceResult(3, 3);
  if (forced === 12) return diceResult(6, 6);

  return diceResult(randomDie(), randomDie());
}

/**
 * Build a complete roll from the two actual faces. The faces are clamped so a
 * persisted or hand-written roll cannot make its total disagree with its dice.
 */
export function diceResult(a, b) {
  const dice = [normaliseDie(a), normaliseDie(b)];
  const total = dice[0] + dice[1];
  const quality = qualityFor(total);
  return {
    dice,
    total,
    quality,
    multiplier: diceMultiplier(total),
    anomaly: anomalyFor(dice),
  };
}

export function anomalyFor(dice) {
  if (!Array.isArray(dice) || dice.length < 2) return null;
  const first = normaliseDie(dice[0]);
  const second = normaliseDie(dice[1]);
  if (first !== second) return null;
  if (first === 0) return ANOMALIES.egg.id;
  if (first >= 1 && first <= 5) return ANOMALIES.doublecast.id;
  if (first === 6) return ANOMALIES.divine.id;
  return null;
}

export function qualityFor(total) {
  const safeTotal = Number.isFinite(total)
    ? Math.max(0, Math.min(12, Math.floor(total)))
    : 0;
  if (safeTotal <= 5) return "weak";
  if (safeTotal <= 8) return "normal";
  return "strong";
}

/** The lowest multiplier of a quality frame (the exact one follows the total). */
export function multiplierForQuality(quality) {
  if (quality === "weak") return 0.7;
  if (quality === "strong") return 1.5;
  return 1;
}

/** The altar allows ten throws; pressing for an eleventh kicks the player out. */
export const MAX_ALTAR_ROLLS = 10;
/** How many results a settlement offers once the player has rolled 4+ times. */
export const SETTLEMENT_CANDIDATES = 3;

/**
 * Draw the settlement candidates when the player stops rolling. Returns
 * one-based roll numbers in ascending order.
 *
 * - 1..3 rolls: every existing result is offered.
 * - 4..10 rolls: three distinct results are drawn at random from the history.
 *
 * Call this once when the settlement screen opens and keep the result: the
 * draw must not change while the player browses tabs or rule text.
 */
export function drawSettlementCandidates(count, rng = Math.random) {
  const rolled = Math.max(
    0,
    Math.min(MAX_ALTAR_ROLLS, Math.floor(Number(count) || 0))
  );
  const pool = Array.from({ length: rolled }, (_, index) => index + 1);
  if (rolled <= SETTLEMENT_CANDIDATES) return pool;

  // Partial Fisher–Yates: the first three slots become a uniform sample.
  for (let i = 0; i < SETTLEMENT_CANDIDATES; i += 1) {
    const j = i + Math.floor(safeUnit(rng) * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, SETTLEMENT_CANDIDATES).sort((a, b) => a - b);
}

/** Ranking used by every "never downgrade" rule: weak < normal < strong. */
export const QUALITY_RANK = Object.freeze({ weak: 0, normal: 1, strong: 2 });
/** The floor a lifted roll is raised to: 6 points = 「一般」. */
export const LIFT_TOTAL = 6;
export const LIFT_LABEL = "神明看不下去了 · 保底拉抬";

/**
 * Raise a weak roll to exactly 6 points (normal ×1). The faces keep the first
 * die where possible and never form a pair, so no anomaly sneaks in.
 * Rolls that are already normal or strong come back unchanged.
 */
export function liftRoll(roll) {
  if (!roll || roll.quality !== "weak") return roll;
  const first = Math.max(0, Math.min(LIFT_TOTAL, normaliseDie(roll.dice?.[0])));
  const dice = first * 2 === LIFT_TOTAL ? [4, 2] : [first, LIFT_TOTAL - first];
  return { ...diceResult(dice[0], dice[1]), lifted: true };
}

/**
 * Starting skills: if the first skill came out weak, the second one is
 * guaranteed to be at least normal, so a run never opens with two weak cards.
 */
export function ensureStarterRoll(previousQualities, roll) {
  const qualities = Array.isArray(previousQualities) ? previousQualities : [];
  if (qualities.length === 0) return roll;
  return qualities.every(q => q === "weak") ? liftRoll(roll) : roll;
}

/**
 * Altar settlement: when every drawn candidate is weak (0~5), the best one
 * (highest total; earliest on ties) is lifted to 6 for free.
 * `candidates` are one-based roll numbers, as drawSettlementCandidates returns.
 * Returns { rolls, liftedIndex } where liftedIndex is zero-based or null.
 */
export function liftWeakCandidates(rolls, candidates) {
  const list = Array.isArray(rolls) ? rolls : [];
  const picks = (candidates ?? []).filter(n => list[n - 1]);
  if (!picks.length || !picks.every(n => list[n - 1].quality === "weak"))
    return { rolls: list, liftedIndex: null };
  const best = picks.reduce((a, b) => (list[b - 1].total > list[a - 1].total ? b : a));
  const next = [...list];
  next[best - 1] = liftRoll(list[best - 1]);
  return { rolls: next, liftedIndex: best - 1 };
}

function safeUnit(rng) {
  const value = Number(rng());
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(0.999999, value));
}

function normaliseDie(value) {
  return Math.max(0, Math.min(6, Math.floor(Number(value) || 0)));
}

function randomDie() {
  return Math.floor(Math.random() * 7);
}
