export const SAVE_KEY: "fatesword_save_v1";
export const LEGACY_SAVE_KEYS: readonly string[];
export const SAVE_VERSION: 5;
export const FUSION_IDS: readonly string[];
export type SaveStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export interface RunState {
  player: any;
  route: import("./routeMap").RouteState;
  completed: boolean;
  combat: any;
  gold: number;
  eventId?: string | null;
  /** The black-market stall while it is open. */
  shop?: any;
  /** A blind-box skill waiting for a slot. */
  merchantPending?: any;
  pity?: { mageShrineFailCount: number; assassinShrineFailCount: number } | null;
}
export interface SaveData extends RunState {
  version: 5;
  savedAt: number;
  classId: string;
  hp: number;
  maxHp: number;
  shield: number;
  items: Record<string, number>;
  fusions: string[];
}
export function persistSkill<T>(skill: T): T;
export function buildSave(state: RunState): SaveData;
export function isFinishedRun(save: any): boolean;
export function endingPending(save: any): boolean;
export function parseSave(raw: unknown): SaveData | null;
export function readSave(storage?: SaveStorage | null): SaveData | null;
export function writeSave(state: RunState, storage?: SaveStorage | null): boolean;
export function clearSave(storage?: SaveStorage | null): void;
export const CHECKPOINT_KEY: string;
export function writeCheckpoint(state: RunState, storage?: SaveStorage | null): boolean;
export function readCheckpoint(storage?: SaveStorage | null): SaveData | null;
export function clearCheckpoint(storage?: SaveStorage | null): void;
export function saveSummary(save: SaveData | null): string;
