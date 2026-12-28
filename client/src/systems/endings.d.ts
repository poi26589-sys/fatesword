export type EndingId = "A" | "B1" | "B2" | "B3" | "C" | "D" | "E";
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
  path?: "holy" | "dark" | null;
}
export interface RunRoute {
  runId?: string;
  path?: readonly string[];
  traps?: readonly string[];
}
export const ENDINGS: Readonly<Record<EndingId, Ending>>;
export function endingLines(id: EndingId, player?: any): string[];
export const ENDING_PRIORITY: readonly ("A" | "B" | "C" | "D" | "E")[];
export const WEDDING_STYLES: readonly { id: "B1" | "B2" | "B3"; chapter: number; icon: string; name: string; line: string }[];
export const ENDING_RULES: Readonly<{ hardlineLilith: number; chaosEach: number; traditionalWeddings: number }>;
export function hardlineAvailable(player: any): boolean;
export function weddingUnlocked(player: any): boolean;
export function defaultWeddingStyle(player: any): "B1" | "B2" | "B3";
export function needsWeddingStyle(player: any, opts?: { history?: readonly ClearEntry[]; medals?: number }): boolean;
export function clearMedals(player: any): string[];
export const ROUTE_STYLES_KEY: string;
export const ROUTE_STYLE_SHARE: Readonly<Record<string, number>>;
export const SHOPPER_VISITS: number;
export function routeStyles(path?: readonly string[]): string[];
export function recordRouteStyles(path: readonly string[], storage?: Store): boolean;
export const MASKS_KEY: string;
export function recordMask(id: string, storage?: Store): boolean;
export const CLEAR_HISTORY_KEY: string;
export const ROUTE_HISTORY_KEY: string;
export const UNLUCKY_BONUS_KEY: string;
export const UNLUCKY_BONUS: number;
export const UNLUCKY_MIN_STEPS: number;
export function unlockedEndings(medals?: readonly string[], history?: readonly ClearEntry[]): EndingId[];
export function medalReplay(medalId: string, medals?: readonly string[], unlocked?: readonly EndingId[]): EndingId | "gallery" | null;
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
  loadedUses?: number;
  learned?: number;
  fused?: number;
  /** 嘴遁系列成就 (persuadeMedals.js); runs saved earlier lack them. */
  persuadeWins?: Record<number, number>;
  usedPersuade?: boolean;
  allBattlesPersuaded?: boolean;
  battlesWon?: number;
  [extra: string]: unknown;
}
export function newRunStats(rng?: () => number): RunStats;
export function mergeRunStats(older: any, newer: any): any;
export function takeUnluckyBonus(storage?: Store): number;
export function codexCgUnlocked(opts?: { medals?: number; dev?: boolean; paparazzi?: boolean; history?: readonly unknown[] }): boolean;
