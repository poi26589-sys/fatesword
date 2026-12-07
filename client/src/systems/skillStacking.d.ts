export const GODDESS_SLEEP_CHANCE: number;
export const GODDESS_TRIPLE_CHANCE: number;
export type StackStat = { key: string; strongKey?: string; kind: "damage" | "utility" | "pct"; cap?: number };
export function stackStat(id: string): StackStat | null;
export function stackValue(entry: any): number;
export function stackedDefinition<T>(definition: T, entry: any): T;
export function goddessNap(rng?: () => number, opts?: { forced?: boolean }): 2 | 3 | null;
export function stackSkill(existing: any, incoming: any, nap?: number | null): {
  skill: any;
  nap: number | null;
  before: number;
  after: number;
  /** The result would not have beaten `before`, so the +4 floor was used. */
  floored: boolean;
};
export const GROWTH_FLOOR: 4;
export const FLOOR_LINE: string;
export function upgradeSkill(existing: any, roll: any): {
  skill: any;
  before: number;
  after: number;
  floored: boolean;
  /** The new roll's quality was lower, so the old frame stayed. */
  keptQuality: boolean;
};
export function formatStack(id: string, value: number): string;
export const GODDESS_LINE: (nap: number) => string;
export function learnInto(
  skills: any[],
  skill: any,
  nap?: number | null
): { skills: any[]; result: ReturnType<typeof stackSkill> | null };
export function stackLabel(id: string): string;
export function stackPreview(owned: any, incoming: any): {
  from: number;
  to: number;
  label: string;
  before: string;
  after: string;
};
export const GROWTH_FIELDS: readonly string[];
export function faceFromRoll(id: string, roll: any, fallback?: any): any;
/** Entry with level / bonusFlat / goddessMultiplierCount normalised and finalPower stamped. */
export function withPower<T>(entry: T): T;
export function rerollKeepingGrowth<T>(entry: T, roll: any): T;
export function mergeGrowth(prev: any, next: any): any;
