import { ANOMALIES } from "../data/anomalies.js";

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
    multiplier: multiplierForQuality(quality),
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
  if (safeTotal <= 10) return "normal";
  return "strong";
}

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
