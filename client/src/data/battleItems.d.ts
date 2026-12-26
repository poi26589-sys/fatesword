export interface BattleItem {
  readonly key: string;
  readonly icon: string;
  readonly name: string;
  readonly effect: string;
  readonly heal?: number;
  readonly shield?: number;
  readonly stun?: number;
  readonly damage?: number | readonly [number, number];
  readonly oddDie?: boolean;
  readonly pep?: boolean;
}
export const BATTLE_ITEMS: Readonly<Record<string, BattleItem>>;
export const BATTLE_ITEM_LIST: readonly BattleItem[];
