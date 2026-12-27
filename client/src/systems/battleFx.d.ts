export type LastingFx = "invincible" | "smoke" | "poison" | "burn" | "freeze" | "shield" | "stun";
export type FxKind =
  | LastingFx
  | "sunglasses"
  | "goddess-sleep"
  | "divine-burst"
  | "egg-splat"
  | "persuade-win"
  | "persuade-fail"
  | "mask-glow";
export interface FxFlash {
  who: string;
  kind: FxKind;
}
export function lastingFx(fighter: unknown): LastingFx[];
export function flashFx(before: unknown, after: unknown): FxFlash[];
export function comicFx(text: string): FxKind | null;
