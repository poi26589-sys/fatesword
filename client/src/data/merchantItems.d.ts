export type MerchantItemId =
  | "sleepPill"
  | "whetstone"
  | "memoryCrystal"
  | "vitalityPotion"
  | "goldenDie"
  | "copyScroll"
  | "loadedDie"
  | "blindBox"
  | "flyer"
  | "bananaPeel"
  | "daifuku"
  | "bloodDie" | "heartQueen"
  | "cloverBrooch" | "luckyCoin" | "vipCard"
  | "stampSet" | "blackCoffee" | "catPillow" | "macaron" | "cuteAlbum"
  | "loveBook" | "sunglasses";
export type StashKey =
  | "sleepPill" | "loadedDie" | "flyerBonus" | "bananaPeel" | "bloodDie"
  | "heartQueen" | "cloverBrooch" | "luckyCoin" | "vipCard" | "loveBook" | "sunglasses";
export interface MerchantItem {
  readonly id: MerchantItemId;
  readonly name: string;
  readonly icon: string;
  readonly price: number;
  readonly kind: "stash" | "instant" | "relic" | "gift" | "premium" | "crystal";
  /** v1.1 高級補給: permanent attack %, max HP, or several stash items. */
  readonly attackBonus?: number;
  readonly maxHp?: number;
  readonly count?: number;
  readonly stashKey?: StashKey;
  /** Can be bought again and again (stacks in the backpack). */
  readonly repeatable?: boolean;
  readonly effect: string;
  /** Royal gifts: affinity deltas and an optional heal. */
  readonly affinity?: Readonly<Partial<Record<"lilith" | "beelzebub" | "satan", number>>>;
  readonly heal?: number;
}
export const MERCHANT: Readonly<{ name: string; line: string; meetLine: string; byeLine: string }>;
export const MERCHANT_RULES: Readonly<{
  shelfSize: number;
  relicPrice: number;
  vipDiscount: number;
  luckyCoinBonus: number;
  refreshCost: number;
  maxRefreshes: number;
  daifukuHeal: number;
  bananaSlow: number;
  bananaSeconds: number;
}>;
export const MERCHANT_ITEMS: readonly MerchantItem[];
export const RELICS: readonly MerchantItem[];
export const PREMIUM_ITEMS: readonly MerchantItem[];
export const MEMORY_CRYSTAL: MerchantItem;
export const GIFTS: readonly MerchantItem[];
export const LOVE_BOOK: MerchantItem;
export const SUNGLASSES: MerchantItem;
export const MERCHANT_ITEMS_BY_ID: Readonly<Record<MerchantItemId, MerchantItem>>;
export const STASH_BADGES: readonly { key: StashKey; icon: string; name: string }[];
export const DAIFUKU_GOSSIP: readonly string[];
