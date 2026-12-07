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
