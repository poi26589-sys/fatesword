/**
 * Auto-save / 繼續上次冒險. Pure helpers: Home.tsx decides when to call them.
 *
 * A save holds the whole run: route (chapter, node, walked path), class, HP / max HP / shield, gold,
 * every equipped skill with its growth fields (level, bonusFlat, goddess
 * marks, quality, finalPower), unlocked fusions, the black-market bag, the
 * trial pity counters, plus the battle in progress.
 */
import { CLASSES, FUSIONS } from "../data/skills.js";
import { diceResult } from "./diceEngine.js";
import { getAvailableFusions } from "./combatEngine.js";
import { GROWTH_FIELDS, withPower } from "./skillStacking.js";
import {
  chapterInfo,
  chapterSteps,
  isFinalNode,
  isValidRoute,
  routeNode,
  routeStep,
} from "./routeMap.js";

export const SAVE_KEY = "fatesword_save_v1";
/** Earlier builds wrote here; read once, then moved to SAVE_KEY. */
export const LEGACY_SAVE_KEYS = Object.freeze(["fatesword-save-v1"]);
/** v2: the linear 9-node route became the three-chapter branching map.
 *  v3: v0.5 balance (multi-hit growth, level caps).
 *  v4: v1.0 seeded routes, new chapter 2-3 maps, affinity — older saves are dropped. */
export const SAVE_VERSION = 4;

function storageOrNull(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** One skill entry ready for JSON: growth fields normalised, finalPower fresh. */
export function persistSkill(skill) {
  return withPower({ ...skill });
}

/** Snapshot of a run, safe to JSON.stringify. */
export function buildSave({ player, route, completed, combat, gold, eventId, pity }) {
  const skills = (player?.skills ?? []).map(persistSkill);
  const savedPlayer = { ...player, skills };
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    classId: player?.classId,
    route: route
      ? {
          chapter: route.chapter,
          at: route.at ?? null,
          visited: [...(route.visited ?? [])],
          ...(route.seed ? { seed: route.seed } : {}),
        }
      : null,
    completed: Boolean(completed),
    gold: Math.max(0, Number(gold) || 0),
    eventId: eventId ?? null,
    hp: player?.hp,
    maxHp: player?.maxHp,
    shield: player?.shield ?? 0,
    items: { ...(player?.items ?? {}) },
    fusions: getAvailableFusions(savedPlayer).map(f => f.id),
    pity: pity ? { ...pity } : null,
    player: savedPlayer,
    combat: combat ? { ...combat, player: combat.player ? { ...combat.player, skills: (combat.player.skills ?? []).map(persistSkill) } : combat.player } : null,
  };
}

/** A run that is over (dead, or the 魔王城 ending reached) is never offered. */
export function isFinishedRun(save) {
  if (!save?.player) return true;
  if ((Number(save.player.hp) || 0) <= 0) return true;
  if (save.combat?.phase === "lost") return true;
  return (
    isFinalNode(routeNode(save.route)) &&
    (save.completed || save.combat?.phase === "won")
  );
}

function restoreSkill(skill) {
  const face =
    Array.isArray(skill?.dice) && skill.dice.length === 2
      ? diceResult(skill.dice[0], skill.dice[1])
      : {};
  // The saved quality frame wins over the dice (只升不降 can keep a frame
  // above what the faces alone would give).
  const keep = {};
  for (const key of ["quality", "multiplier", ...GROWTH_FIELDS])
    if (skill?.[key] != null) keep[key] = skill[key];
  return withPower({ ...skill, ...face, ...keep });
}

function restorePlayer(player) {
  return { ...player, skills: player.skills.slice(0, 4).map(restoreSkill) };
}

/** Parse and validate a raw JSON string. Returns null for anything unusable. */
export function parseSave(raw) {
  let s;
  try {
    s = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (
    !s ||
    s.version !== SAVE_VERSION ||
    !s.player ||
    !isValidRoute(s.route) ||
    !CLASSES.some(c => c.id === s.player.classId) ||
    !Array.isArray(s.player.skills)
  )
    return null;
  const save = { ...s, player: restorePlayer(s.player) };
  if (s.combat?.player && Array.isArray(s.combat.player.skills))
    save.combat = { ...s.combat, player: restorePlayer(s.combat.player) };
  return isFinishedRun(save) ? null : save;
}

/** Read the current save (moving a legacy one over). */
export function readSave(storage) {
  const store = storageOrNull(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(SAVE_KEY);
    const current = parseSave(raw);
    if (current) return current;
    // An old-version / broken save can never load again: clear it out.
    if (raw != null) store.removeItem(SAVE_KEY);
    for (const key of LEGACY_SAVE_KEYS) {
      const legacy = parseSave(store.getItem(key));
      if (!legacy) continue;
      store.setItem(SAVE_KEY, JSON.stringify(legacy));
      store.removeItem(key);
      return legacy;
    }
  } catch {
    /* private mode */
  }
  return null;
}

export function writeSave(state, storage) {
  const store = storageOrNull(storage);
  if (!store) return false;
  try {
    const save = buildSave(state);
    if (isFinishedRun(save)) {
      clearSave(store);
      return false;
    }
    store.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage) {
  const store = storageOrNull(storage);
  if (!store) return;
  try {
    store.removeItem(SAVE_KEY);
    for (const key of LEGACY_SAVE_KEYS) store.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** 「初入迷霧森林 3/12 · 職業名」 for the continue button. */
export function saveSummary(save) {
  if (!save) return "";
  const className =
    CLASSES.find(c => c.id === save.player?.classId)?.name ?? save.player?.name ?? "冒險者";
  const evil = save.player?.evil ? "（黑化）" : "";
  const ch = save.route?.chapter ?? 1;
  return `${chapterInfo(ch).short} ${routeStep(save.route)}/${chapterSteps(ch)} · ${className}${evil}`;
}

export const FUSION_IDS = Object.freeze(FUSIONS.map(f => f.id));
