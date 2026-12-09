/**
 * Pure black-market logic: meeting the merchant, the shelf, refreshes,
 * purchases, the stash of held items, the loaded die and the fusion blind box.
 */
import { FUSIONS, SKILLS } from "../data/skills.js";
import {
  DAIFUKU_GOSSIP,
  MERCHANT_ITEMS,
  MERCHANT_ITEMS_BY_ID,
  MERCHANT_RULES,
  RELICS,
} from "../data/merchantItems.js";
import { diceResult } from "./diceEngine.js";
import { HOLY_RULES } from "./combatEngine.js";
import { fusionHintsForCandidate } from "./fusionHints.js";

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

/**
 * `size` distinct random goods (default 3), plus — in the 4th slot — one
 * random relic the player does not own yet (none once all are owned).
 */
export function drawShelf(rng = Math.random, size = MERCHANT_RULES.shelfSize, items = {}) {
  const pool = MERCHANT_ITEMS.map(item => item.id);
  const shelf = [];
  while (shelf.length < size && pool.length) {
    const index = Math.floor(rng() * pool.length) % pool.length;
    shelf.push(pool.splice(index, 1)[0]);
  }
  const relics = RELICS.filter(relic => !itemCount(items, relic.stashKey));
  if (relics.length) shelf.push(pick(relics, rng).id);
  return shelf;
}

/** A fresh visit: shelf, nothing sold yet, one refresh available. */
export function openShop(rng = Math.random, items = {}) {
  return {
    shelf: drawShelf(rng, MERCHANT_RULES.shelfSize, items),
    sold: [],
    refreshesLeft: MERCHANT_RULES.maxRefreshes,
  };
}

export function isRelic(itemId) {
  return MERCHANT_ITEMS_BY_ID[itemId]?.kind === "relic";
}

/** Price after the 皇家 VIP 折扣卡 (relics are never discounted). */
export function priceFor(itemId, items = {}) {
  const item = MERCHANT_ITEMS_BY_ID[itemId];
  if (!item) return Infinity;
  if (item.kind === "relic" || !itemCount(items, "vipCard")) return item.price;
  return Math.round(item.price * (1 - MERCHANT_RULES.vipDiscount));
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
      shelf: drawShelf(rng, MERCHANT_RULES.shelfSize, items),
      sold: [],
      refreshesLeft: shop.refreshesLeft - 1,
    },
    gold: gold - MERCHANT_RULES.refreshCost,
  };
}

export function canBuy(shop, itemId, gold, items = {}) {
  const item = MERCHANT_ITEMS_BY_ID[itemId];
  return Boolean(
    item &&
      shop.shelf.includes(itemId) &&
      (item.repeatable || !shop.sold.includes(itemId)) &&
      !(item.kind === "relic" && itemCount(items, item.stashKey)) &&
      gold >= priceFor(itemId, items)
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
  return { shop: { ...shop, sold }, gold: gold - priceFor(itemId, items), item };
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
export function blindBoxSkill(player, rng = Math.random) {
  const owned = (player?.skills || []).map(skill => skill.id);
  const evil = Boolean(player?.evil);
  const own = player?.classId;
  const candidates = [];
  for (const skill of Object.values(SKILLS)) {
    if (owned.includes(skill.id) || skill.classId === own || skill.exclusive) continue;
    const { ready } = fusionHintsForCandidate(skill.id, owned, { evil });
    if (ready.length) candidates.push({ id: skill.id, fusionName: ready[0].name });
  }
  if (candidates.length) {
    const choice = pick(candidates, rng);
    return { ...choice, roll: diceResult(...pickRollFaces(rng)) };
  }
  const pool = Object.values(SKILLS)
    .filter(skill => !skill.exclusive)
    .map(skill => skill.id)
    .filter(id => !owned.includes(id));
  const id = pick(pool.length ? pool : Object.keys(SKILLS), rng);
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
