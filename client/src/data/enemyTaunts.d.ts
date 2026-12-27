export interface EnemyTauntLines {
  open: string;
  hurt: string;
  low: string;
}
export const ENEMY_TAUNTS: Readonly<Record<string, EnemyTauntLines>>;
export const MONSTER_MOODS: Readonly<Record<"friendly" | "angry", readonly EnemyTauntLines[]>>;
export function enemyTaunt(
  enemy: { id?: string; name?: string; rank?: string; hp?: number; maxHp?: number; phase2Done?: boolean },
  romance?: { monsters?: Record<number, number>; affinity?: Record<string, number>; jealous?: boolean; heartMode?: boolean } | null,
  chapter?: number
): string;
