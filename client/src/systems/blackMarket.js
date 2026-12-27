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
import { EXPENSE_NOTE_VALUE } from "../data/economy.js";
import { enemyDamageMultiplier } from "./affinity.js";
import { HOLY_RULES } from "./combatEngine.js";
import { fusionHintsForCandidate } from "./fusionHints.js";

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

/**
 * 一輪限購一次: `bought` (player.bought, saved with the run) never comes back.
 * `seen` = goods already shown on this visit; they return only when nothing
 * else is left to fill the shelf.
 */
function drawGoods(pool, size, rng, { bought = {}, seen = [] } = {}) {
  const open = pool.filter(id => !bought?.[id]);
  const fresh = open.filter(id => !seen.includes(id));
  const rest = open.filter(id => seen.includes(id));
  const out = [];
  while (out.length < size && (fresh.length || rest.length)) {
    const from = fresh.length ? fresh : rest;
    out.push(from.splice(Math.floor(rng() * from.length) % from.length, 1)[0]);
  }
  return out;
}

/** Everything the main shelf may sell now: goods, 高級補給, unowned relics, 水晶. */
function shelfPool(items = {}, slots = unlockedSlots()) {
  return [
    ...MERCHANT_ITEMS,
    ...PREMIUM_ITEMS,
    ...RELICS.filter(relic => !itemCount(items, relic.stashKey)),
    // v1.2 🔮 空間記憶水晶: on sale until all 9 save slots are open.
    ...(slots < MAX_SLOTS ? [MEMORY_CRYSTAL] : []),
  ].map(item => item.id);
}

/** The main shelf: up to `size` (3) different goods from one pool. */
export function drawShelf(rng = Math.random, size = MERCHANT_RULES.shelfSize, items = {}, slots = unlockedSlots(), limits = {}) {
  return drawGoods(shelfPool(items, slots), size, rng, limits);
}

/** Stock odds per stall for goods the story does not need: 雙刃劍 is a surprise, not a fixture. */
export const STOCK_ODDS = Object.freeze({ doubleEdged: 0.25, forbiddenBook: 0.25, mask: 0.1 });
/** 皇室報帳單 and 阿財的良心券. */
export { EXPENSE_NOTE_VALUE };
export const LEEK_DISCOUNT = 0.1;

/** 皇家好感度禮物專區: up to three of the five gifts. */
export function giftShelf(rng = Math.random, limits = {}) {
  return drawGoods(GIFTS.map(gift => gift.id), MERCHANT_RULES.giftSize, rng, limits);
}

/** 吃醋連鎖 items: story goods, never sold before their moment. */
export const CHAIN_ITEMS = Object.freeze([LOVE_BOOK.id, SUNGLASSES.id]);

/**
 * Story-gated 雙刃劍, 100% in stock while the story needs them:
 *   《愛妻解鎖 108 姿勢（？）全圖鑑》 — only while 撒旦 is raging (魔物傷害 ×2)
 *   《絕對抗閃光・加厚黑墨鏡》       — only once 愛心閃光攻擊 is on
 */
export function chainGoods(romance = null, items = {}) {
  const out = [];
  if (enemyDamageMultiplier(romance) > 1 && !romance?.bookDelivered && !itemCount(items, LOVE_BOOK.stashKey))
    out.push(LOVE_BOOK.id);
  if (romance?.heartMode && !itemCount(items, SUNGLASSES.stashKey)) out.push(SUNGLASSES.id);
  return out;
}

/** 遮瑕膏 (+35 HP) turns up when the hero is this hurt. */
export const CONCEALER_HP = 0.7;
/** When the other 雙刃劍 make sense: by chapter or by need. */
const SPECIAL_WHEN = Object.freeze({
  // Pays on entering a new chapter: useless in the last one.
  timecard: ({ chapter }) => chapter < 3,
  fakePillow: ({ chapter }) => chapter >= 2,
  concealer: ({ hpRatio }) => hpRatio <= CONCEALER_HP,
});

/**
 * v7 雙刃劍專區 (rolled once per visit): the story goods (chainGoods), each
 * other double-edged good (once per run) 25% when its chapter／need fits, the 《禁忌的跨職秘笈》
 * 25% (once per run), and the two exclusive masks — always both while 印堂發黑,
 * otherwise 10% for a single one (to resell); gone for the run once one is bought.
 */
export function drawSpecials(
  rng = Math.random,
  items = {},
  { darkCloud = false, maskBought = null, romance = null, chapter = 1, hpRatio = 1, bought = {} } = {}
) {
  const out = chainGoods(romance, items);
  for (const item of DOUBLE_EDGED) {
    if (CHAIN_ITEMS.includes(item.id) || bought?.[item.id] || (item.stashKey && itemCount(items, item.stashKey))) continue;
    if (SPECIAL_WHEN[item.id]?.({ chapter, hpRatio }) === false) continue;
    if (rng() < STOCK_ODDS.doubleEdged) out.push(item.id);
  }
  if (!bought?.[FORBIDDEN_BOOK.id] && !itemCount(items, "plate") && rng() < STOCK_ODDS.forbiddenBook) out.push(FORBIDDEN_BOOK.id);
  const maskDone = maskBought || MASKS.some(mask => bought?.[mask.id]);
  if (!maskDone && darkCloud) out.push(...MASKS.map(mask => mask.id));
  else if (!maskDone && rng() < STOCK_ODDS.mask) out.push(MASKS[rng() < 0.5 ? 0 : 1].id);
  return out;
}

/** Whether 雙刃劍專區 still has something to sell; if not, it is not shown. */
export function specialsOpen(shop) {
  const maskSold = MASKS.some(mask => shop?.sold?.includes(mask.id));
  return (shop?.specials ?? []).some(
    id => !shop.sold.includes(id) && !(maskSold && MERCHANT_ITEMS_BY_ID[id]?.kind === "mask")
  );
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
export function openShop(
  rng = Math.random,
  items = {},
  { romance = null, surcharge = 0, darkCloud = false, maskBought = null, chapter = 1, hpRatio = 1, bought = {} } = {}
) {
  const shelf = drawShelf(rng, MERCHANT_RULES.shelfSize, items, unlockedSlots(), { bought });
  const gifts = giftShelf(rng, { bought });
  return {
    shelf,
    sold: [],
    refreshesLeft: MERCHANT_RULES.maxRefreshes,
    gifts,
    seen: [...shelf, ...gifts],
    specials: drawSpecials(rng, items, { darkCloud, maskBought, romance, chapter, hpRatio, bought }),
    surcharge: Math.max(0, Number(surcharge) || 0),
  };
}

/**
 * Re-check the story goods against the current romance (jealousy fired during
 * this very visit, or a stall from an older save): needed ones appear at once,
 * unneeded ones go, and those bought this visit stay listed as sold.
 */
export function restockChain(shop, romance = null, items = {}, bought = null) {
  if (!shop) return shop;
  if (bought) {
    // A stall from an older save may still offer what this run already bought.
    const again = [...shop.shelf, ...(shop.gifts ?? []), ...(shop.specials ?? [])].filter(
      id => bought[id] && !shop.sold.includes(id) && !CHAIN_ITEMS.includes(id)
    );
    if (again.length) shop = { ...shop, sold: [...shop.sold, ...again] };
  }
  const rest = (shop.specials ?? []).filter(id => !CHAIN_ITEMS.includes(id));
  const listed = [...(shop.gifts ?? []), ...(shop.specials ?? [])];
  const wanted = chainGoods(romance, items);
  const chain = CHAIN_ITEMS.filter(id => wanted.includes(id) || (listed.includes(id) && shop.sold.includes(id)));
  return {
    ...shop,
    gifts: (shop.gifts ?? []).filter(id => !CHAIN_ITEMS.includes(id)),
    specials: [...chain, ...rest],
  };
}

/**
 * 阿財緊急外送窗口: a story good is needed with no black market left on the
 * road. Only the chain items, no refresh.
 */
export function emergencyShop(romance = null, items = {}, surcharge = 0) {
  return {
    shelf: [],
    sold: [],
    refreshesLeft: 0,
    gifts: [],
    specials: chainGoods(romance, items),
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
 * a non-pair may become a pair of the higher die, at most 4+4 (never 0+0). It
 * favours ordinary pairs only: 5+5 and 雙六 keep their natural odds, and a roll
 * that is already strong (9+) is left alone, so the blessing never hurts.
 */
export function blessedRoll(roll, player, rng = Math.random) {
  const r = relicRoll(roll, player?.items ?? {});
  if (!r || !player?.holy) return r;
  const [a, b] = r.dice ?? [];
  if (a === b || rng() >= HOLY_RULES.pairChance) return r;
  const high = Math.min(HOLY_RULES.pairFaceMax, Math.max(a, b));
  const pair = diceResult(high, high);
  return pair.multiplier < r.multiplier ? r : pair;
}

/** What this run may no longer buy: the run's record plus this visit's sales. */
function boughtNow(shop, bought = {}) {
  return { ...(bought ?? {}), ...Object.fromEntries((shop.sold ?? []).map(id => [id, true])) };
}

/** Whether a refresh would bring anything that is not on the stall already. */
export function hasFreshGoods(shop, items = {}, bought = {}) {
  const gone = boughtNow(shop, bought);
  const shown = [...shop.shelf, ...(shop.gifts ?? [])];
  return [...shelfPool(items), ...GIFTS.map(gift => gift.id)].some(id => !gone[id] && !shown.includes(id));
}

export function canRefresh(shop, gold, items = {}, bought = {}) {
  return shop.refreshesLeft > 0 && gold >= MERCHANT_RULES.refreshCost && hasFreshGoods(shop, items, bought);
}

/**
 * Pay 15 gold for a new shelf and new gifts; 雙刃劍 stay. Goods bought this run
 * never return. Returns { shop, gold } (unchanged if not allowed).
 */
export function refreshShop(shop, gold, rng = Math.random, items = {}, bought = {}) {
  if (!canRefresh(shop, gold, items, bought)) return { shop, gold };
  const limits = { bought: boughtNow(shop, bought), seen: shop.seen ?? [...shop.shelf, ...(shop.gifts ?? [])] };
  const shelf = drawShelf(rng, MERCHANT_RULES.shelfSize, items, unlockedSlots(), limits);
  const gifts = giftShelf(rng, limits);
  return {
    shop: {
      ...shop,
      shelf,
      gifts,
      seen: [...new Set([...limits.seen, ...shelf, ...gifts])],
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
      !shop.sold.includes(itemId) &&
      !(item.kind === "relic" && itemCount(items, item.stashKey)) &&
      gold >= priceFor(itemId, items, shop.surcharge)
  );
}

/** Pay and mark sold. Returns { shop, gold, item } or null when not allowed. */
export function buyItem(shop, itemId, gold, items = {}) {
  if (!canBuy(shop, itemId, gold, items)) return null;
  const item = MERCHANT_ITEMS_BY_ID[itemId];
  return { shop: { ...shop, sold: [...shop.sold, itemId] }, gold: gold - priceFor(itemId, items, shop.surcharge), item };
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
