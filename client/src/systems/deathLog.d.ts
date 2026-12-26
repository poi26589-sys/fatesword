type Store = Pick<Storage, "getItem" | "setItem"> | null | undefined;
export interface DeathLine { readonly speaker: string; readonly line: string }
export const TOTAL_DEATHS_KEY: string;
export const BOSS_DEATHS_KEY: string;
export const RUN_BONUS_KEY: string;
export const UNDYING_KEY: string;
export const FIRST_DEATH_GOLD: number;
export const BOSS_DEATHS: Readonly<Record<string, DeathLine & { readonly medal: string }>>;
export const DEATH_MILESTONES: readonly (DeathLine & { readonly at: number; readonly medal: string })[];
export function readDeaths(storage?: Store): { total: number; bosses: Record<string, number> };
export function recordDeath(
  opts?: { bossId?: string | null },
  storage?: Store
): { total: number; bosses: Record<string, number>; medals: string[]; line: DeathLine | null };
export function bankRunBonus(gold: number, storage?: Store): void;
export function takeRunBonus(storage?: Store): number;
export function undyingEnabled(storage?: Store): boolean;
export function setUndying(on: boolean, storage?: Store): void;
