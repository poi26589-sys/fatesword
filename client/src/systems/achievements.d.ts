export interface Achievement {
  /** v7 sheet number (ACH-01…ACH-44); souvenirs have none. */
  readonly code?: string;
  readonly id: string;
  readonly group: "math" | "romance" | "build" | "route" | "dice" | "economy" | "death" | "boss" | "persuade" | "legend" | "souvenir";
  readonly icon: string;
  /** Badge art of a medal without a code. */
  readonly badge?: string;
  readonly title: string;
  readonly formula: string;
  readonly hint: string;
  /** 後果與獎勵 */
  readonly reward?: string;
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
export const ROYAL_ACHIEVEMENTS: readonly Achievement[];
export const CONDITIONAL_COUNT: number;
export const PROGRESS_ACHIEVEMENTS: readonly string[];
export const ACHIEVEMENTS_BY_ID: Readonly<Record<string, Achievement>>;
export function readAchievements(storage?: Store): string[];
export function unlockAchievements(ids: readonly string[], storage?: Store): string[];
export function countsAsTrigger(id: string): boolean;
export const PAIR_GOD_COUNT: number;
export function isPair(roll: { dice?: readonly number[] } | null | undefined): boolean;
export function rollAchievements(roll: { dice?: readonly number[] } | null | undefined): string[];
