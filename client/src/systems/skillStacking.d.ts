export const UTILITY_MULTIPLIER_CAP: number;
export const GODDESS_SLEEP_CHANCE: number;
export const GODDESS_TRIPLE_CHANCE: number;
export type StackStat = { key: string; strongKey?: string; kind: "damage" | "utility" | "pct"; cap?: number };
export function stackStat(id: string): StackStat | null;
export function stackValue(entry: any): number;
export function stackedDefinition<T>(definition: T, entry: any): T;
export function goddessNap(rng?: () => number, opts?: { forced?: boolean }): 2 | 3 | null;
type CapOpt = { cap?: number };
export const STACK_STEP: Readonly<Record<"weak" | "normal" | "strong", number>>;
export const MAX_SKILL_LEVEL: number;
export function chapterLevelCap(chapter?: number): number;
export const HIGH_POWER_DAMAGE: number;
export function effectiveCooldown(entry: any): number;
export function stackSkill(existing: any, incoming: any, nap?: number | null, opts?: CapOpt): {
  skill: any;
  nap: number | null;
  before: number;
  after: number;
  /** The result would not have beaten `before`, so the +4 floor was used. */
  floored: boolean;
  /** The chapter level cap was reached: nothing changed. */
  capped?: boolean;
  /** 熟練度 poured in, and the levels it brought (EXP path only). */
  gained?: number;
  levels?: number;
};
export const EXP_TO_NEXT: Readonly<Record<number, number>>;
export const MASTERY_GOAL: number;
export const INFUSE_EXP: Readonly<Record<string, number>>;
export function expToNext(level: number): number;
export function isMaxLevel(entry: any): boolean;
export function masteryPassive(id: string): import("../data/masteryQuips.js").MasteryPassive;
export function gainExp(entry: any, amount?: number, opts?: CapOpt): {
  skill: any;
  gained: number;
  levels: number;
  before: number;
  after: number;
  mastered: boolean;
};
export function infuseSkill(existing: any, incoming: any, opts?: CapOpt): ReturnType<typeof stackSkill>;
export const GROWTH_FLOOR: 4;
export const FLOOR_LINE: string;
export function upgradeSkill(existing: any, roll: any, opts?: CapOpt): {
  skill: any;
  before: number;
  after: number;
  floored: boolean;
  /** The new roll's quality was lower, so the old frame stayed. */
  keptQuality: boolean;
  capped?: boolean;
};
export function formatStack(id: string, value: number): string;
export const GODDESS_LINE: (nap: number) => string;
export function learnInto(
  skills: any[],
  skill: any,
  nap?: number | null,
  opts?: CapOpt & { by?: "level" | "exp" }
): { skills: any[]; result: ReturnType<typeof stackSkill> | null };
export function stackLabel(id: string): string;
export function stackPreview(owned: any, incoming: any, opts?: CapOpt): {
  from: number;
  to: number;
  capped: boolean;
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
