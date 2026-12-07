export type DiceQuality = "weak" | "normal" | "strong";
export type DiceAnomaly = "egg" | "doublecast" | "divine" | null;

export interface DiceRoll {
  dice: [number, number];
  total: number;
  quality: DiceQuality;
  multiplier: 0.7 | 1 | 1.5;
  anomaly: DiceAnomaly;
}

export function rollDice(forced?: 0 | 6 | 12 | null): DiceRoll;
export function diceResult(a: number, b: number): DiceRoll;
export function anomalyFor(dice: readonly number[]): DiceAnomaly;
export function qualityFor(total: number): DiceQuality;
export function multiplierForQuality(quality: DiceQuality): 0.7 | 1 | 1.5;
export const MAX_ALTAR_ROLLS: 10;
export const SETTLEMENT_CANDIDATES: 3;
/** One-based roll numbers, ascending. All results for 1–3 rolls; 3 random distinct results for 4–10. */
export function drawSettlementCandidates(
  count: number,
  rng?: () => number
): number[];
