export type EndingId = "A" | "B" | "C" | "D";
export interface Ending {
  readonly id: EndingId;
  readonly medal: string;
  readonly title: string;
  readonly ribbon: string;
  readonly image: string | null;
  readonly lines: readonly string[];
}
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem"> | null | undefined;
export interface ClearEntry {
  classId: string;
  medals: number;
  ending?: EndingId;
}
export interface RunRoute {
  path?: readonly string[];
  traps?: readonly string[];
}
export const ENDINGS: Readonly<Record<EndingId, Ending>>;
export const CLEAR_HISTORY_KEY: string;
export const ROUTE_HISTORY_KEY: string;
export const UNLUCKY_BONUS_KEY: string;
export const UNLUCKY_BONUS: number;
export const UNLUCKY_MIN_STEPS: number;
export function readClearHistory(storage?: Store): ClearEntry[];
export function qualifiesForHiddenEnding(history: readonly ClearEntry[]): boolean;
export function determineEnding(player: any, opts?: { history?: readonly ClearEntry[]; medals?: number }): EndingId;
export function recordClear(
  player: any,
  opts?: { ending?: EndingId; medals?: number },
  storage?: Store
): { history: ClearEntry[]; medals: string[] };
export function isUnluckyRepeat(previous: RunRoute | null | undefined, current: RunRoute | null | undefined): boolean;
export function recordRunRoute(run: RunRoute | null | undefined, storage?: Store): boolean;
export interface RunStats {
  runId?: string;
  path: string[];
  traps: string[];
  medals: number;
  pairs: number;
  naturalRolls?: number;
  [extra: string]: unknown;
}
export function newRunStats(rng?: () => number): RunStats;
export function mergeRunStats(older: any, newer: any): any;
export function takeUnluckyBonus(storage?: Store): number;
export function codexCgUnlocked(opts?: { medals?: number; dev?: boolean; history?: readonly unknown[] }): boolean;
