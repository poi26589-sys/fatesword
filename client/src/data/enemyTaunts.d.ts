export interface EnemyTauntLines {
  open: string;
  hurt: string;
  low: string;
}
export const ENEMY_TAUNTS: Readonly<Record<string, EnemyTauntLines>>;
export function enemyTaunt(
  enemy: { id?: string; hp?: number; maxHp?: number; phase2Done?: boolean },
  romance?: { affinity?: Record<string, number>; jealous?: boolean; heartMode?: boolean } | null
): string;
