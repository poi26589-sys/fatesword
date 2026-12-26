export interface ClassStats { readonly hp: number; readonly attack: number; readonly shield: number }
export const CLASS_STATS: Readonly<Record<string, ClassStats>>;
export const DICE_TIERS: readonly { readonly min: number; readonly max: number; readonly multiplier: number; readonly name: string }[];
export function diceMultiplier(total: number): number;
export const CROSS_PENALTY: Readonly<Record<string, Readonly<Record<string, { attack: number; duo: number; trio: number; shield: number }>>>>;
export const FUSION_TIERS: Readonly<{ duo: number; trio: number }>;
export const PLATE_BONUS: number;
export const DARK_BONUS: number;
export const PAIR_BONUS: number;
export function attackBase(classId: string, skillClass?: string): number;
export function classFactor(classId: string | undefined, skillClass: string | undefined): number;
export function fusionTier(classId: string, classes: readonly string[], trio?: boolean): { multiplier: number; shield: number };
export const MOB_RANGE: Readonly<Record<number, { hp: readonly number[]; attack: readonly number[] }>>;
export const ELITE_STATS: Readonly<Record<number, { hp: number; attack: number }>>;
export const BOSS_STATS: Readonly<Record<string, { hp: number; attack: number }>>;
export const TUTORIAL_STATS: Readonly<{ hp: number; attack: number }>;
export const PAIR_SHARE: number;
export const CHAPTER_REST_HEAL: number;
export const BALANCE_LAW: Readonly<{ satanAttack: number; crit: number }>;
