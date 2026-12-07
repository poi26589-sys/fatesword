export type PityTrial = "mage" | "assassin";

export interface PityCounts {
  mageShrineFailCount: number;
  assassinShrineFailCount: number;
}

export interface PityStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const PITY_STORAGE_KEY: string;
export const MAX_PITY_LAYERS: 3;
export const PITY_FIELDS: Readonly<Record<PityTrial, keyof PityCounts>>;
export const MAGE_PITY: Readonly<{
  baseSeconds: number;
  secondsPerLayer: number;
  slowPerLayer: number;
  hint: string;
}>;
export const ASSASSIN_PITY: Readonly<{
  npcTotal: number;
  baseFlyers: number;
  maxFlyers: number;
  coneShrink: number;
  hint: string;
}>;

export function readPity(storage?: PityStorage | null): PityCounts;
export function recordTrialOutcome(
  trial: PityTrial,
  success: boolean,
  storage?: PityStorage | null
): PityCounts;
export function resetPity(storage?: PityStorage | null): PityCounts;
export function restorePity(counts: Partial<PityCounts> | null | undefined, storage?: PityStorage | null): PityCounts;
export function pityLayers(
  trial: PityTrial,
  storage?: PityStorage | null
): number;
export function mageTrialSettings(layers?: number): {
  layers: number;
  seconds: number;
  speedMultiplier: number;
};
export function assassinTrialSettings(layers?: number): {
  layers: number;
  npcTotal: number;
  flyers: number;
  coneScale: number;
};
