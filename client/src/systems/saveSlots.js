/**
 * 皇家時光存檔庫: 9 manual save slots, kept across runs in localStorage.
 * Slots 1～3 are free; 4～9 are bought one by one with gold (or with the
 * 🔮 空間記憶水晶 from 阿財). Each slot holds a full buildSave() snapshot, so
 * loading restores the route seed, affinity, items and the run as it was.
 * The auto-save (saveGame.js SAVE_KEY) stays separate and is listed on top.
 */
import { CLASSES } from "../data/skills.js";
import { buildSave, parseSave } from "./saveGame.js";
import { chapterInfo, chapterSteps, routeStep } from "./routeMap.js";

export const SLOTS_KEY = "fatesword.saveSlots";
export const MAX_SLOTS = 9;
export const FREE_SLOTS = 3;
/** Price of unlocking slot n (index = slot number). */
export const SLOT_PRICES = Object.freeze({ 4: 40, 5: 50, 6: 60, 7: 70, 8: 80, 9: 90 });
/** 【存檔大戶】 perk: saving heals this much, once per chapter. */
export const TYCOON_SAVE_HEAL = 5;

function storageOrNull(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function clampUnlocked(n) {
  return Math.min(MAX_SLOTS, Math.max(FREE_SLOTS, Math.floor(Number(n) || FREE_SLOTS)));
}

/** Raw library: { unlocked, slots: { "1": save, … } }. */
export function readLibrary(storage) {
  const store = storageOrNull(storage);
  const empty = { unlocked: FREE_SLOTS, slots: {} };
  if (!store) return empty;
  try {
    const raw = JSON.parse(store.getItem(SLOTS_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return empty;
    return {
      unlocked: clampUnlocked(raw.unlocked),
      slots: raw.slots && typeof raw.slots === "object" ? raw.slots : {},
    };
  } catch {
    return empty;
  }
}

function writeLibrary(lib, storage) {
  const store = storageOrNull(storage);
  if (!store) return false;
  try {
    store.setItem(SLOTS_KEY, JSON.stringify(lib));
    return true;
  } catch {
    return false;
  }
}

export function unlockedSlots(storage) {
  return readLibrary(storage).unlocked;
}

/** Gold needed for the next slot, or null once all 9 are open. */
export function nextSlotPrice(unlocked) {
  const n = clampUnlocked(unlocked);
  return n >= MAX_SLOTS ? null : SLOT_PRICES[n + 1];
}

/**
 * Buy the next slot. With `gold`, checks the price and returns the gold left;
 * `free` (the 🔮 水晶, already paid at the stall) skips the price.
 * Returns null when nothing can be bought.
 */
export function unlockNextSlot({ gold = Infinity, free = false } = {}, storage) {
  const lib = readLibrary(storage);
  const price = nextSlotPrice(lib.unlocked);
  if (price == null) return null;
  const cost = free ? 0 : price;
  if ((Number(gold) || 0) < cost) return null;
  const unlocked = lib.unlocked + 1;
  writeLibrary({ ...lib, unlocked }, storage);
  return { unlocked, gold: (Number(gold) || 0) - cost, price, complete: unlocked >= MAX_SLOTS };
}

/** Save a run into slot n (1-based). False when locked or out of range. */
export function writeSlot(n, state, storage) {
  const slot = Math.floor(Number(n));
  const lib = readLibrary(storage);
  if (!(slot >= 1 && slot <= lib.unlocked)) return false;
  const save = buildSave(state);
  return writeLibrary({ ...lib, slots: { ...lib.slots, [slot]: save } }, storage);
}

/** A validated save from slot n, or null (empty, locked, finished or broken). */
export function readSlot(n, storage) {
  const lib = readLibrary(storage);
  const slot = Math.floor(Number(n));
  if (!(slot >= 1 && slot <= lib.unlocked)) return null;
  const raw = lib.slots[slot];
  return raw ? parseSave(raw) : null;
}

/** Number of slots holding a loadable save. */
export function usedSlots(storage) {
  const lib = readLibrary(storage);
  let used = 0;
  for (let n = 1; n <= lib.unlocked; n++) if (readSlot(n, storage)) used += 1;
  return used;
}

/** Card text for one slot (null = empty). */
export function slotSummary(save) {
  if (!save) return null;
  const p = save.player ?? {};
  const ch = save.route?.chapter ?? 1;
  return {
    hero: p.heroName || "無名冒險者",
    className: CLASSES.find(c => c.id === p.classId)?.name ?? p.name ?? "冒險者",
    evil: Boolean(p.evil),
    chapter: `${chapterInfo(ch).short}`,
    progress: `第 ${ch} 章 · ${routeStep(save.route)}/${chapterSteps(ch)} 步`,
    hp: `${Math.max(0, Number(p.hp) || 0)}/${Number(p.maxHp) || 0}`,
    gold: Math.max(0, Number(save.gold) || 0),
    savedAt: Number(save.savedAt) || 0,
  };
}

/** 「2026/12/11 08:05」 */
export function formatSavedAt(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
