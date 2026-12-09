export interface Achievement {
  readonly id: string;
  readonly group: "math" | "romance" | "build" | "route" | "story" | "legend";
  readonly icon: string;
  readonly title: string;
  readonly formula: string;
  readonly hint: string;
  /** Shown as 「？？？」 with only the riddle until unlocked. */
  readonly hidden?: boolean;
  readonly riddle?: string;
  /** 終極傳說 */
  readonly legend?: boolean;
}
type Store = Pick<Storage, "getItem" | "setItem"> | null;
export const ACHIEVEMENTS_KEY: string;
export const ACHIEVEMENT_GROUPS: readonly { id: Achievement["group"]; title: string }[];
export const ACHIEVEMENTS: readonly Achievement[];
export const PROGRESS_ACHIEVEMENTS: readonly string[];
export const ACHIEVEMENTS_BY_ID: Readonly<Record<string, Achievement>>;
export function readAchievements(storage?: Store): string[];
export function unlockAchievements(ids: readonly string[], storage?: Store): string[];
export function countsAsTrigger(id: string): boolean;
export const PAIR_GOD_COUNT: number;
export function isPair(roll: { dice?: readonly number[] } | null | undefined): boolean;
export function rollAchievements(roll: { dice?: readonly number[] } | null | undefined): string[];
