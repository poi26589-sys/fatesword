import type { CastId } from "../data/cast.js";
export type Affinity = Record<CastId, number>;
export interface Romance {
  affinity: Affinity;
  /** 👾 魔物好感度 per chapter: 中式 / 西式 / 日式 (see MONSTER_RULES). */
  monsters: Record<number, number>;
  jealous: boolean;
  heartMode: boolean;
  bookDelivered: boolean;
  lilithMaxSeen: boolean;
  candyChapter: number;
  debtChapter: number;
  heraldSeen: boolean;
  cheerleader: boolean;
  /** 機率女神 was treated to 珍奶 this run. */
  bobaTreated: boolean;
  goddessAngry: boolean;
  /** v1.1: the one extra 撒旦傳令官 visit to hand over the book was used. */
  heraldDelivery?: boolean;
  /** 傳令官 already flew in because no ❓ was left. */
  heraldStranded?: boolean;
  /** 阿財緊急外送 came by; "short" = the book was not affordable then. */
  rescueServed?: "done" | "short";
  /** Same for the 墨鏡 delivery after the book was handed over. */
  shadesServed?: "done" | "short";
}
export const AFFINITY_MIN: number;
export const AFFINITY_MAX: number;
export const AFFINITY_MAX_STAGE: number;
export const AFFINITY_NEGATIVE: number;
export const AFFINITY_CLOSE: number;
export const CHEERLEADER_STAGE: number;
export function cheerleaderReady(player: any): boolean;
export const ROMANCE_RULES: Readonly<Record<string, number>>;
export const BOOK_KEY: string;
export const SUNGLASSES_KEY: string;
export function newRomance(): Romance;
export function romanceOf(player: any): Romance;
export function applyAffinity(
  player: any,
  deltas?: Partial<Affinity> & { monsters?: number },
  chapter?: number
): {
  player: any;
  changes: { id: CastId | "monsters"; chapter?: number; from: number; to: number; delta: number }[];
  triggers: ("lilithMax" | "jealousy" | "cheerleader" | "goddessAngry")[];
  achievements: string[];
};
export function canDeliverBook(player: any): boolean;
export function deliverBook(player: any): { player: any; achievements: string[] } | null;
export function jealousyRescue(
  player: any,
  road: { chapter: number; merchantAhead: boolean; eventAhead: boolean; gold?: number; bookPrice?: number; shadesPrice?: number }
): "merchant" | "herald" | "shades" | null;
export function enemyDamageMultiplier(romance: Partial<Romance> | null | undefined): number;
export function merchantSurcharge(romance: Partial<Romance> | null | undefined): number;
export function debtCollectorDue(romance: Partial<Romance> | null | undefined, chapter: number): boolean;
export function chapterStartPerks(romance: Partial<Romance> | null | undefined): { gold: number; heal: number; notes: string[] };
export function candyReady(romance: Partial<Romance> | null | undefined, chapter: number): boolean;
export function satanHoldsBack(romance: Partial<Romance> | null | undefined): boolean;
export function slipperIncoming(romance: Partial<Romance> | null | undefined): boolean;
export function affinityStage(id: CastId, value: number): { title: string; perks: string[]; max: boolean; name: string };
export const MONSTER_RULES: Readonly<{ talkSteps: readonly (readonly [number, number])[]; friendlyAt: number; angryAt: number; angryPoints: number; tipChance: number; tipGold: number }>;
export const PERSUADE_TARGETS: Readonly<{ mob: number; elite: number; boss: number; floor: number }>;
export function talkTarget(rank: "mob" | "elite" | "boss", player: any, chapter?: number): { base: number; target: number };
export function monsterTalkBonus(player: any, chapter?: number): number;
export function monsterValue(romance: { monsters?: any } | null | undefined, chapter?: number): number;
export function monsterMood(romance: { monsters?: any } | null | undefined, chapter?: number): "friendly" | "angry" | null;
export function monsterStage(value: number, chapter?: number): { title: string; perks: string[]; max: boolean; name: string };
