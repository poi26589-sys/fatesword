import type { CastId } from "./cast.js";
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
  | "loveBook" | "sunglasses"
  | "timecard" | "concealer" | "fakePillow" | "forbiddenBook" | "maskPearl" | "maskCharcoal";
export type StashKey =
  | "sleepPill" | "loadedDie" | "flyerBonus" | "bananaPeel" | "bloodDie"
  | "heartQueen" | "cloverBrooch" | "luckyCoin" | "vipCard" | "loveBook" | "sunglasses"
  | "timecard" | "fakePillow" | "royalPillow" | "plate" | "maskPearl" | "maskCharcoal"
  | "oddCharm" | "evenSeal" | "expenseNote" | "leekCoupon" | "vipKey"
  | "chanceBomb" | "onsenDrink" | "screamDuck" | "ironEgg" | "wildCandy" | "golemCore" | "oddDie" | "pep";
export interface MerchantItem {
  readonly id: MerchantItemId;
  readonly name: string;
  readonly icon: string;
  readonly price: number;
  readonly kind: "stash" | "instant" | "relic" | "gift" | "premium" | "crystal" | "concealer" | "forbidden" | "mask";
  /** v1.1 高級補給: permanent attack %, max HP, or several stash items. */
  readonly attackBonus?: number;
  readonly maxHp?: number;
  readonly count?: number;
  readonly stashKey?: StashKey;
  /** Shows the 「本輪限購 1 次」 tag (the rule itself covers every good). */
  readonly rare?: boolean;
  readonly effect: string;
  /** Royal gifts: affinity deltas and an optional heal. */
  readonly affinity?: Readonly<Partial<Record<CastId, number>>>;
  /** Extra affinity when this class buys it. */
  readonly classAffinity?: Readonly<Record<string, Readonly<Partial<Record<CastId, number>>>>>;
  readonly quip?: string;
  readonly heal?: number;
}
export const MERCHANT: Readonly<{ name: string; line: string; meetLine: string; byeLine: string }>;
export const MERCHANT_RULES: Readonly<{
  shelfSize: number;
  giftSize: number;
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
export const DOUBLE_EDGED: readonly MerchantItem[];
export const FORBIDDEN_BOOK: MerchantItem;
export const MASKS: readonly MerchantItem[];
export interface SellOffer {
  readonly id: "sellPillow" | "sellMask";
  readonly keys: readonly StashKey[];
  readonly icon: string;
  readonly label: string;
  readonly gold: number;
  readonly affinity: Readonly<Partial<Record<CastId, number>>>;
  readonly ledger: string;
  readonly effect: string;
  readonly quip: string;
}
export const SELL_OFFERS: readonly SellOffer[];
export const MERCHANT_ITEMS_BY_ID: Readonly<Record<MerchantItemId, MerchantItem>>;
export const STASH_BADGES: readonly { key: StashKey; icon: string; name: string }[];
export const DAIFUKU_GOSSIP: readonly string[];
