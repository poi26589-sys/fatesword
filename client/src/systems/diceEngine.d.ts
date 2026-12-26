export type DiceQuality = "weak" | "normal" | "strong";
export type DiceAnomaly = "egg" | "doublecast" | "divine" | null;

export interface DiceRoll {
  dice: [number, number];
  total: number;
  quality: DiceQuality;
  /** v7: 0 / 0.7 / 1 / 1.5 / 2.2 / 2.5 by total. */
  multiplier: number;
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
export const QUALITY_RANK: Readonly<Record<DiceQuality, 0 | 1 | 2>>;
export const LIFT_TOTAL: 6;
export const LIFT_LABEL: string;
/** A weak roll raised to 6 points (normal), marked `lifted`; others unchanged. */
export function liftRoll<T extends DiceRoll | null | undefined>(roll: T): T | (DiceRoll & { lifted: true });
/** Second starting roll: lifted to normal when every earlier starter was weak. */
export function ensureStarterRoll(previousQualities: readonly DiceQuality[], roll: DiceRoll): DiceRoll & { lifted?: boolean };
/** When every candidate is weak, the best one is lifted to 6 (liftedIndex is zero-based). */
export function liftWeakCandidates<T extends DiceRoll>(
  rolls: readonly T[],
  candidates: readonly number[] | null | undefined
): { rolls: (T | (DiceRoll & { lifted: true }))[]; liftedIndex: number | null };
