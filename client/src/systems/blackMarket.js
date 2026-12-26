/**
 * Pure black-market logic: meeting the merchant, the shelf, refreshes,
 * purchases, the stash of held items, the loaded die and the fusion blind box.
 */
import { FUSIONS, SKILLS } from "../data/skills.js";
import {
  DAIFUKU_GOSSIP,
  GIFTS,
  LOVE_BOOK,
  SUNGLASSES,
  DOUBLE_EDGED,
  FORBIDDEN_BOOK,
  MASKS,
  SELL_OFFERS,
  MERCHANT_ITEMS,
  MERCHANT_ITEMS_BY_ID,
  MERCHANT_RULES,
  RELICS,
  PREMIUM_ITEMS,
  MEMORY_CRYSTAL,
} from "../data/merchantItems.js";
import { MAX_SLOTS, nextSlotPrice, unlockedSlots } from "./saveSlots.js";
import { diceResult } from "./diceEngine.js";
import { HOLY_RULES } from "./combatEngine.js";
import { fusionHintsForCandidate } from "./fusionHints.js";

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

/**
 * `size` distinct random goods (default 3), plus — in the 4th slot — one
 * random relic the player does not own yet (none once all are owned).
 */
export function drawShelf(rng = Math.random, size = MERCHANT_RULES.shelfSize, items = {}, slots = unlockedSlots()) {
  const pool = MERCHANT_ITEMS.map(item => item.id);
  const shelf = [];
  while (shelf.length < size && pool.length) {
    const index = Math.floor(rng() * pool.length) % pool.length;
    shelf.push(pool.splice(index, 1)[0]);
  }
  const relics = RELICS.filter(relic => !itemCount(items, relic.stashKey));
  if (relics.length) shelf.push(pick(relics, rng).id);
  // v1.1 金幣去化: one 高級補給 per stall.
  shelf.push(pick(PREMIUM_ITEMS, rng).id);
  // v1.2 🔮 空間記憶水晶: on sale until all 9 save slots are open.
  if (slots < MAX_SLOTS) shelf.push(MEMORY_CRYSTAL.id);
  return shelf;
}

/** v7 stock odds per stall. */
export const STOCK_ODDS = Object.freeze({ doubleEdged: 0.6, forbiddenBook: 0.25, mask: 0.35 });
/** 皇室報帳單 and 阿財的良心券. */
export const EXPENSE_NOTE_VALUE = 30;
export const LEEK_DISCOUNT = 0.1;

/**
 * 皇家好感度禮物專區: the five gifts, plus — once 撒旦 is jealous — the 108
 * 姿勢 book (100%, until delivered) and the 抗閃光墨鏡 (until owned).
 */
export function giftShelf(romance = null, items = {}) {
  const out = GIFTS.map(gift => gift.id);
  const chain = Boolean(romance?.jealous || romance?.heartMode);
  if (romance?.jealous && !romance?.bookDelivered && !itemCount(items, LOVE_BOOK.stashKey))
    out.push(LOVE_BOOK.id);
  if (chain && !itemCount(items, SUNGLASSES.stashKey)) out.push(SUNGLASSES.id);
  return out;
}

/**
 * v7 雙刃劍專區 (rolled once per visit): each double-edged good 60%, the
 * 《禁忌的跨職秘笈》 25% (once per run), and the two exclusive masks — always
 * both while 印堂發黑, otherwise 35%; never the other kind once one is bought.
 */
export function drawSpecials(rng = Math.random, items = {}, { darkCloud = false, maskBought = null, romance = null } = {}) {
  const out = DOUBLE_EDGED.filter(item => {
    if (item.stashKey && itemCount(items, item.stashKey)) return false;
    if (item.id === LOVE_BOOK.id && romance?.bookDelivered) return false;
    return rng() < STOCK_ODDS.doubleEdged;
  }).map(item => item.id);
  if (!itemCount(items, "plate") && rng() < STOCK_ODDS.forbiddenBook) out.push(FORBIDDEN_BOOK.id);
  if (darkCloud || rng() < STOCK_ODDS.mask)
    out.push(...MASKS.filter(mask => !maskBought || mask.id === maskBought).map(mask => mask.id));
  return out;
}

/** 出售道具好感度彩蛋: offers whose item is in the bag. */
export function sellOffers(items = {}) {
  return SELL_OFFERS.filter(offer => offer.keys.some(key => itemCount(items, key)));
}
/** Sell one: { items, gold, offer } or null. */
export function sellItem(offerId, items = {}) {
  const offer = sellOffers(items).find(o => o.id === offerId);
  if (!offer) return null;
  const key = offer.keys.find(k => itemCount(items, k));
  return { items: useItem(items, key), gold: offer.gold, offer };
}

/** All affinity a purchase causes for this class. */
export function purchaseAffinity(item, classId) {
  const out = { ...(item?.affinity ?? {}) };
  for (const [id, n] of Object.entries(item?.classAffinity?.[classId] ?? {})) out[id] = (out[id] ?? 0) + n;
  return out;
}

/**
 * A fresh visit: shelf, nothing sold yet, one refresh available.
 * `surcharge` (莉莉絲 ≤ -3 debt list) is added to every price.
 */
export function openShop(rng = Math.random, items = {}, { romance = null, surcharge = 0, darkCloud = false, maskBought = null } = {}) {
  const gifts = giftShelf(romance, items);
  return {
    shelf: drawShelf(rng, MERCHANT_RULES.shelfSize, items),
    sold: [],
    refreshesLeft: MERCHANT_RULES.maxRefreshes,
    gifts,
    specials: drawSpecials(rng, items, { darkCloud, maskBought, romance }).filter(id => !gifts.includes(id)),
    surcharge: Math.max(0, Number(surcharge) || 0),
  };
}

/** 吃醋連鎖 items: always on sale while the chain still needs them. */
export const CHAIN_ITEMS = Object.freeze([LOVE_BOOK.id, SUNGLASSES.id]);

/**
 * Re-check the gift shelf against the current romance (e.g. jealousy fired
 * during this very visit): newly needed chain items appear at once, and
 * gifts already bought this visit stay listed as sold.
 */
export function restockGifts(shop, romance = null, items = {}) {
  if (!shop) return shop;
  const wanted = giftShelf(romance, items);
  const kept = (shop.gifts ?? []).filter(id => wanted.includes(id) || shop.sold.includes(id));
  const gifts = [...kept, ...wanted.filter(id => !kept.includes(id))];
  return { ...shop, gifts, specials: (shop.specials ?? []).filter(id => !gifts.includes(id)) };
}

/**
 * 阿財緊急外送窗口: jealousy fired with no black market left on the road.
 * Only the chain items, no refresh.
 */
export function emergencyShop(romance = null, items = {}, surcharge = 0) {
  return {
    shelf: [],
    sold: [],
    refreshesLeft: 0,
    gifts: giftShelf(romance, items).filter(id => CHAIN_ITEMS.includes(id)),
    surcharge: Math.max(0, Number(surcharge) || 0),
    emergency: true,
  };
}

export function isRelic(itemId) {
  return MERCHANT_ITEMS_BY_ID[itemId]?.kind === "relic";
}

/** Price after the 皇家 VIP 折扣卡 (relics are never discounted). */
export function priceFor(itemId, items = {}, surcharge = 0, slots = unlockedSlots()) {
  const item = MERCHANT_ITEMS_BY_ID[itemId];
  if (!item) return Infinity;
  const extra = Math.max(0, Number(surcharge) || 0);
  // The crystal costs exactly what the next save slot costs (no VIP discount).
  if (item.kind === "crystal") {
    const price = nextSlotPrice(slots);
    return price == null ? Infinity : price + extra;
  }
  let price = item.price;
  if (item.kind !== "relic" && itemCount(items, "vipCard")) price *= 1 - MERCHANT_RULES.vipDiscount;
  if (itemCount(items, "leekCoupon")) price *= 1 - LEEK_DISCOUNT;
  price = Math.round(price) + extra;
  return itemCount(items, "expenseNote") ? Math.max(0, price - EXPENSE_NOTE_VALUE) : price;
}

/** One-shot vouchers are used up by the next purchase (not by the crystal). */
export function spendVouchers(items, item) {
  if (item?.kind === "crystal") return items;
  return useItem(useItem(items, "expenseNote"), "leekCoupon");
}

/** 四葉草胸針: a natural roll's 0 faces become 1 (forced rolls untouched). */
export function relicRoll(roll, items = {}) {
  if (!roll || !itemCount(items, "cloverBrooch")) return roll;
  const [a, b] = roll.dice ?? [];
  if (a !== 0 && b !== 0) return roll;
  return diceResult(Math.max(1, a), Math.max(1, b));
}

/**
 * Natural roll for a player: relics first, then the 牧師（聖光） blessing —
 * a non-pair may become a pair of the higher die (never 0+0).
 */
export function blessedRoll(roll, player, rng = Math.random) {
  const r = relicRoll(roll, player?.items ?? {});
  if (!r || !player?.holy) return r;
  const [a, b] = r.dice ?? [];
  if (a === b || rng() >= HOLY_RULES.pairChance) return r;
  const high = Math.max(a, b);
  return diceResult(high, high);
}

export function canRefresh(shop, gold) {
  return shop.refreshesLeft > 0 && gold >= MERCHANT_RULES.refreshCost;
}

/** Pay 15 gold for a new shelf. Returns { shop, gold } (unchanged if not allowed). */
export function refreshShop(shop, gold, rng = Math.random, items = {}) {
  if (!canRefresh(shop, gold)) return { shop, gold };
  return {
    shop: {
      ...shop,
      shelf: drawShelf(rng, MERCHANT_RULES.shelfSize, items),
      // Gifts (incl. the locked 108 本 / 墨鏡) stay; bought ones stay sold.
      gifts: [...(shop.gifts ?? [])],
      sold: shop.sold.filter(id => shop.gifts?.includes(id) || shop.specials?.includes(id)),
      refreshesLeft: shop.refreshesLeft - 1,
    },
    gold: gold - MERCHANT_RULES.refreshCost,
  };
}

export function canBuy(shop, itemId, gold, items = {}) {
  const item = MERCHANT_ITEMS_BY_ID[itemId];
  return Boolean(
    item &&
      (shop.shelf.includes(itemId) || Boolean(shop.gifts?.includes(itemId)) || Boolean(shop.specials?.includes(itemId))) &&
      // 兩款面膜互斥.
      !(item.kind === "mask" && MASKS.some(m => m.id !== itemId && shop.sold.includes(m.id))) &&
      (item.repeatable || !shop.sold.includes(itemId)) &&
      !(item.kind === "relic" && itemCount(items, item.stashKey)) &&
      gold >= priceFor(itemId, items, shop.surcharge)
  );
}

/**
 * Pay and mark sold. Returns { shop, gold, item } or null when not allowed.
 * Repeatable goods (【黑市灌鉛魔骰】) stay on the shelf so they can stack.
 */
export function buyItem(shop, itemId, gold, items = {}) {
  if (!canBuy(shop, itemId, gold, items)) return null;
  const item = MERCHANT_ITEMS_BY_ID[itemId];
  const sold = item.repeatable ? shop.sold : [...shop.sold, itemId];
  return { shop: { ...shop, sold }, gold: gold - priceFor(itemId, items, shop.surcharge), item };
}

/** Held-item counts helpers (player.items). */
export function itemCount(items, key) {
  return Math.max(0, Number(items?.[key]) || 0);
}
export function addItem(items, key, n = 1) {
  return { ...(items || {}), [key]: itemCount(items, key) + n };
}
export function useItem(items, key) {
  const count = itemCount(items, key);
  if (!count) return items || {};
  const next = { ...(items || {}) };
  if (count > 1) next[key] = count - 1;
  else delete next[key];
  return next;
}

/** 【灌鉛的幸運六面骰】: 50% 6+6, otherwise 5+6 in either order. */
export function loadedDieRoll(rng = Math.random) {
  if (rng() < 0.5) return diceResult(6, 6);
  return rng() < 0.5 ? diceResult(5, 6) : diceResult(6, 5);
}

/** Random strong roll (11 or 12) for the blind-box fallback. */
function strongRoll(rng) {
  return rng() < 0.5 ? diceResult(5, 6) : diceResult(6, 6);
}

/**
 * 【缺一角融合盲盒】: a skill (not owned, other class) that completes a fusion
 * right away. If none exists (everything unlocked), any unowned skill with a
 * strong roll. Returns { id, roll, fusionName } (fusionName null on fallback).
 */
export function blindBoxSkill(player, rng = Math.random, { crossOk = true } = {}) {
  const owned = (player?.skills || []).map(skill => skill.id);
  const evil = Boolean(player?.evil);
  const own = player?.classId;
  const candidates = [];
  for (const skill of crossOk ? Object.values(SKILLS) : []) {
    if (owned.includes(skill.id) || skill.classId === own || skill.exclusive) continue;
    const { ready } = fusionHintsForCandidate(skill.id, owned, { evil });
    if (ready.length) candidates.push({ id: skill.id, fusionName: ready[0].name });
  }
  if (candidates.length) {
    const choice = pick(candidates, rng);
    return { ...choice, roll: diceResult(...pickRollFaces(rng)) };
  }
  const pool = Object.values(SKILLS)
    .filter(skill => !skill.exclusive && (crossOk || skill.classId === own))
    .map(skill => skill.id)
    .filter(id => !owned.includes(id));
  // Nothing new to hand out: strengthen a card that is already carried.
  const id = pick(pool.length ? pool : crossOk ? Object.keys(SKILLS) : owned, rng);
  return { id, roll: strongRoll(rng), fusionName: null };
}

/** Fusion blind-box rolls are fair dice (it is a blind box after all). */
function pickRollFaces(rng) {
  const die = () => Math.floor(rng() * 7) % 7;
  return [die(), die()];
}

export function daifukuGossip(rng = Math.random) {
  return pick(DAIFUKU_GOSSIP, rng);
}

/** Fusions are listed so the shop can tell whether any remain locked. */
export const FUSION_COUNT = FUSIONS.length;
