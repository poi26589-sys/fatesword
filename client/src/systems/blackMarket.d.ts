import type { CastId } from "../data/cast.js";
import type { MerchantItem, MerchantItemId, SellOffer } from "../data/merchantItems.js";
type Rng = () => number;
import type { DiceRoll } from "./diceEngine.js";
type Roll = DiceRoll;
export type Shop = {
  shelf: MerchantItemId[];
  sold: MerchantItemId[];
  refreshesLeft: number;
  /** v1.0 皇家好感度禮物專區 */
  gifts?: MerchantItemId[];
  /** v7 雙刃劍／秘笈／面膜 */
  specials?: MerchantItemId[];
  /** 莉莉絲 debt-list markup added to every price. */
  surcharge?: number;
  /** 阿財緊急外送窗口 (chain items only). */
  emergency?: boolean;
};
export type Items = Record<string, number>;

export function drawShelf(rng?: Rng, size?: number, items?: Items, slots?: number): MerchantItemId[];
export function giftShelf(romance?: any, items?: Items): MerchantItemId[];
export function openShop(rng?: Rng, items?: Items, opts?: { romance?: any; surcharge?: number; darkCloud?: boolean; maskBought?: string | null }): Shop;
export const STOCK_ODDS: Readonly<{ doubleEdged: number; forbiddenBook: number; mask: number }>;
export const EXPENSE_NOTE_VALUE: number;
export const LEEK_DISCOUNT: number;
export function drawSpecials(rng?: Rng, items?: Items, opts?: { darkCloud?: boolean; maskBought?: string | null; romance?: any }): MerchantItemId[];
export function sellOffers(items?: Items): SellOffer[];
export function sellItem(offerId: string, items?: Items): { items: Items; gold: number; offer: SellOffer } | null;
export function purchaseAffinity(item: MerchantItem | null | undefined, classId?: string): Partial<Record<CastId, number>>;
export function spendVouchers(items: Items, item?: MerchantItem | null): Items;
export const CHAIN_ITEMS: readonly MerchantItemId[];
export function restockGifts(shop: Shop, romance?: any, items?: Items): Shop;
export function emergencyShop(romance?: any, items?: Items, surcharge?: number): Shop;
export function isRelic(itemId: string): boolean;
export function priceFor(itemId: string, items?: Items, surcharge?: number, slots?: number): number;
export function relicRoll<T extends Roll | null | undefined>(roll: T, items?: Items): T;
export function blessedRoll<T extends Roll | null | undefined>(roll: T, player?: { holy?: boolean; items?: Items } | null, rng?: Rng): T;
export function canRefresh(shop: Shop, gold: number): boolean;
export function refreshShop(shop: Shop, gold: number, rng?: Rng, items?: Items): { shop: Shop; gold: number };
export function canBuy(shop: Shop, itemId: string, gold: number, items?: Items): boolean;
export function buyItem(shop: Shop, itemId: string, gold: number, items?: Items): { shop: Shop; gold: number; item: MerchantItem } | null;
export function itemCount(items: Items | undefined, key: string): number;
export function addItem(items: Items | undefined, key: string, n?: number): Items;
export function useItem(items: Items | undefined, key: string): Items;
export function loadedDieRoll(rng?: Rng): Roll;
export function blindBoxSkill(player: any, rng?: Rng, opts?: { crossOk?: boolean }): { id: string; roll: Roll; fusionName: string | null };
export function daifukuGossip(rng?: Rng): string;
export const FUSION_COUNT: number;
