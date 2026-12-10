import type { RunState, SaveData, SaveStorage } from "./saveGame";
export const SLOTS_KEY: string;
export const MAX_SLOTS: number;
export const FREE_SLOTS: number;
export const SLOT_PRICES: Readonly<Record<number, number>>;
export const TYCOON_SAVE_HEAL: number;
export interface SlotLibrary {
  unlocked: number;
  slots: Record<string, unknown>;
}
export interface SlotSummary {
  hero: string;
  className: string;
  evil: boolean;
  chapter: string;
  progress: string;
  hp: string;
  gold: number;
  savedAt: number;
}
export function readLibrary(storage?: SaveStorage | null): SlotLibrary;
export function unlockedSlots(storage?: SaveStorage | null): number;
export function nextSlotPrice(unlocked: number): number | null;
export function unlockNextSlot(
  opts?: { gold?: number; free?: boolean },
  storage?: SaveStorage | null
): { unlocked: number; gold: number; price: number; complete: boolean } | null;
export function writeSlot(n: number, state: RunState, storage?: SaveStorage | null): boolean;
export function readSlot(n: number, storage?: SaveStorage | null): SaveData | null;
export function usedSlots(storage?: SaveStorage | null): number;
export function slotSummary(save: SaveData | null): SlotSummary | null;
export function formatSavedAt(ms: number): string;
