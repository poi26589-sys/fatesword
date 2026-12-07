export type MerchantItemId =
  | "sleepPill"
  | "copyScroll"
  | "loadedDie"
  | "blindBox"
  | "flyer"
  | "bananaPeel"
  | "daifuku"
  | "bloodDie";
export type StashKey = "sleepPill" | "loadedDie" | "flyerBonus" | "bananaPeel" | "bloodDie";
export interface MerchantItem {
  readonly id: MerchantItemId;
  readonly name: string;
  readonly icon: string;
  readonly price: number;
  readonly kind: "stash" | "instant";
  readonly stashKey?: StashKey;
  /** Can be bought again and again (stacks in the backpack). */
  readonly repeatable?: boolean;
  readonly effect: string;
}
export const MERCHANT: Readonly<{ name: string; line: string; meetLine: string; byeLine: string }>;
export const MERCHANT_RULES: Readonly<{
  meetChance: number;
  shelfSize: number;
  refreshCost: number;
  maxRefreshes: number;
  daifukuHeal: number;
  bananaSlow: number;
  bananaSeconds: number;
}>;
export const MERCHANT_ITEMS: readonly MerchantItem[];
export const MERCHANT_ITEMS_BY_ID: Readonly<Record<MerchantItemId, MerchantItem>>;
export const STASH_BADGES: readonly { key: StashKey; icon: string; name: string }[];
export const DAIFUKU_GOSSIP: readonly string[];
