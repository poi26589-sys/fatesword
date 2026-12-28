export interface PersuadeStats {
  persuadeWins: Record<number, number>;
  usedPersuade?: boolean;
  allBattlesPersuaded?: boolean;
  battlesWon: number;
}
export function newPersuadeStats(): PersuadeStats;
export function mergePersuadeStats(older: any, newer: any): PersuadeStats;
export function trackPersuasion<T>(before: any, after: T): T;
export function persuadeWinMedals(before: any, after: any): string[];
export function persuadeClearMedals(stats: any): string[];
