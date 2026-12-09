import type { CastId } from "../data/cast.js";
export type Affinity = Record<CastId, number>;
export interface Romance {
  affinity: Affinity;
  jealous: boolean;
  heartMode: boolean;
  bookDelivered: boolean;
  lilithMaxSeen: boolean;
  candyChapter: number;
  debtChapter: number;
  heraldSeen: boolean;
  /** v1.1: the one extra 撒旦傳令官 visit to hand over the book was used. */
  heraldDelivery?: boolean;
}
export const AFFINITY_MIN: number;
export const AFFINITY_MAX: number;
export const AFFINITY_MAX_STAGE: number;
export const ROMANCE_RULES: Readonly<Record<string, number>>;
export const BOOK_KEY: string;
export const SUNGLASSES_KEY: string;
export function newRomance(): Romance;
export function romanceOf(player: any): Romance;
export function applyAffinity(
  player: any,
  deltas?: Partial<Affinity>
): {
  player: any;
  changes: { id: CastId; from: number; to: number; delta: number }[];
  triggers: ("lilithMax" | "jealousy")[];
  achievements: string[];
};
export function canDeliverBook(player: any): boolean;
export function deliverBook(player: any): { player: any; achievements: string[] } | null;
export function enemyDamageMultiplier(romance: Partial<Romance> | null | undefined): number;
export function merchantSurcharge(romance: Partial<Romance> | null | undefined): number;
export function debtCollectorDue(romance: Partial<Romance> | null | undefined, chapter: number): boolean;
export function chapterStartPerks(romance: Partial<Romance> | null | undefined): { gold: number; heal: number; notes: string[] };
export function candyReady(romance: Partial<Romance> | null | undefined, chapter: number): boolean;
export function satanHoldsBack(romance: Partial<Romance> | null | undefined): boolean;
export function slipperIncoming(romance: Partial<Romance> | null | undefined): boolean;
export function affinityStage(id: CastId, value: number): { title: string; perks: string[]; max: boolean; name: string };
