export type VfxKind = "fire" | "ice" | "slash" | "poison" | "shadow" | "holy" | "heal" | "shield" | "fusion";
export interface VfxHit {
  id: string;
  damage: number;
  crit: boolean;
  label: string;
}
export interface VfxPlan {
  kind: VfxKind;
  fusion: { id: string; name: string; colors: [string, string]; kind: VfxKind } | null;
  targetId: string | null;
  hits: VfxHit[];
  heal: number;
  shield: number;
  support: "heal" | "shield" | null;
}
export const VFX_KIND: Readonly<Record<string, VfxKind>>;
export const HIT_WORDS: Readonly<Record<string, string>>;
export const CRIT_WORD: string;
export const FUSION_STYLE: Readonly<Record<string, { colors: [string, string]; kind: VfxKind }>>;
export const VFX_TIMING: Readonly<{
  travel: number;
  hitAt: number;
  shake: number;
  cutIn: number;
  fusionHitAt: number;
  fusionDone: number;
  done: number;
}>;
export function fusionIdOf(id: string): string | null;
export function isFusionCast(id: string): boolean;
export function vfxKindFor(id: string): VfxKind;
export function hitLabel(kind: string, damage: number, crit?: boolean): string;
export function planVfx(before: any, after: any, skillId: string, targetId?: string | null): VfxPlan;
