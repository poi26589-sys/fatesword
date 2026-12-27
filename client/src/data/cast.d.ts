export type CastId = "lilith" | "beelzebub" | "satan" | "goddess";
export interface CastMember {
  readonly id: CastId;
  readonly name: string;
  readonly en: string;
  readonly icon: string;
  readonly role: string;
  readonly profile: string;
}
type Store = Pick<Storage, "getItem" | "setItem"> | null | undefined;
export const CAST: Readonly<Record<CastId, CastMember>>;
export const CAST_IDS: readonly CastId[];
export const MONSTERS: Readonly<{ id: "monsters"; name: string; icon: string; role: string }>;
export interface MonsterClan { readonly name: string; readonly short: string; readonly role: string }
export const MONSTER_CLANS: Readonly<Record<number, MonsterClan>>;
export function monsterClan(chapter: number): MonsterClan;
export const FACTION_IDS: readonly CastId[];
export const HERO_NAME_KEY: string;
export const HERO_NAME_MIN: number;
export const HERO_NAME_MAX: number;
export const DEFAULT_HERO_NAME: string;
export const RANDOM_HERO_NAMES: readonly string[];
export function nameLength(name: string): number;
export function collapseName(name: string): string;
export const HERO_NAME_HINT: string;
export function heroNameError(name: string): string;
export function cleanHeroName(name: string | null | undefined): string;
export function randomHeroName(rng?: () => number, current?: string): string;
export function withHero(text: string, name: string | null | undefined): string;
export function readHeroName(storage?: Store): string;
export function writeHeroName(name: string, storage?: Store): void;
