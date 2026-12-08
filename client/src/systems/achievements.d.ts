export interface Achievement {
  readonly id: string;
  readonly icon: string;
  readonly title: string;
  readonly formula: string;
  readonly hint: string;
}
type Store = Pick<Storage, "getItem" | "setItem"> | null;
export const ACHIEVEMENTS_KEY: string;
export const ACHIEVEMENTS: readonly Achievement[];
export const ACHIEVEMENTS_BY_ID: Readonly<Record<string, Achievement>>;
export function readAchievements(storage?: Store): string[];
export function unlockAchievements(ids: readonly string[], storage?: Store): string[];
export function rollAchievements(roll: { dice?: readonly number[] } | null | undefined): string[];
