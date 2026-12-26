import type { DiceRoll } from "./diceEngine";

export type Grade = "F" | "C" | "B" | "A" | "S";
export type GradeOdds = Record<Grade, number>;

export interface GradedRoll extends DiceRoll {
  grade: Grade;
  /** Fumble layers in effect when this roll was drawn (0～3). */
  fumbleLayers: number;
  /** The 3-layer pity re-drew an F. */
  pity?: boolean;
  forced?: boolean;
  rerolled?: string;
}

export interface FumbleEvent {
  roll: GradedRoll;
  fumbleCount: number;
  engine: RollEngine;
}
export interface RerollEvent {
  previous: GradedRoll;
  next: GradedRoll;
  reason: string;
  engine: RollEngine;
}
export type FumbleHook = (event: FumbleEvent) => void | "reroll" | { reroll?: boolean };
export type RerollHook = (event: RerollEvent) => void;

export const DIE_FACES: 7;
export const MAX_FUMBLE_LAYERS: 3;
export const WEIGHT_STEP: number;
export const GRADES: readonly Grade[];
export const GRADE_BANDS: Readonly<Record<Grade, [number, number]>>;
export const GRADE_INFO: Readonly<Record<Grade, { name: string; short: string }>>;
export function gradeFor(total: number): Grade;
export function faceWeights(layers?: number): number[];
export function totalDistribution(weights?: number[]): number[];
export function gradeOdds(layers?: number): GradeOdds;

export class RollEngine {
  constructor(options?: {
    rng?: () => number;
    fumbleCount?: number;
    onFumbleRolled?: FumbleHook;
    onReroll?: RerollHook;
  });
  rng: () => number;
  readonly fumbleCount: number;
  setFumbleCount(n: number): void;
  reset(): void;
  on(event: "fumbleRolled", fn: FumbleHook): () => void;
  on(event: "reroll", fn: RerollHook): () => void;
  onFumbleRolled(fn: FumbleHook): () => void;
  onReroll(fn: RerollHook): () => void;
  weights(): number[];
  odds(): GradeOdds;
  draw(): DiceRoll;
  roll(options?: { forced?: 0 | 6 | 12 | null }): GradedRoll;
  reroll(previous: GradedRoll, reason?: string): GradedRoll;
}

export const battleRolls: RollEngine;
