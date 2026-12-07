/**
 * Consecutive-failure "pity" for the mage and assassin trials. Failure counts
 * persist in localStorage (separately from the adventure save) so the bonus
 * survives restarts; a success resets that trial's count.
 *
 * Every function takes an optional Storage-like object so tests and the
 * developer panel can run without a browser.
 */

export const PITY_STORAGE_KEY = "fatesword-shrine-pity-v1";
export const MAX_PITY_LAYERS = 3;

export const PITY_FIELDS = Object.freeze({
  mage: "mageShrineFailCount",
  assassin: "assassinShrineFailCount",
});

export const MAGE_PITY = Object.freeze({
  baseSeconds: 15,
  secondsPerLayer: 4,
  slowPerLayer: 0.15,
  hint: "空手道雞上次打太猛腳抽筋了，移動變慢！",
});

export const ASSASSIN_PITY = Object.freeze({
  npcTotal: 10,
  baseFlyers: 2,
  maxFlyers: 4,
  coneShrink: 0.15,
  hint: "刺客這次多印了一疊旅遊傳單，大 E 人的視線也沒那麼刺眼了！",
});

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function fieldFor(trial) {
  const field = PITY_FIELDS[trial];
  if (!field) throw new Error(`No pity counter for trial: ${trial}`);
  return field;
}

function safeCount(value) {
  const number = Math.floor(Number(value));
  return Number.isFinite(number) && number > 0 ? number : 0;
}

/** Both raw consecutive-failure counts. Missing or corrupt data reads as 0. */
export function readPity(storage = defaultStorage()) {
  let raw = null;
  try {
    raw = JSON.parse(storage?.getItem(PITY_STORAGE_KEY) ?? "null");
  } catch {
    raw = null;
  }
  return {
    mageShrineFailCount: safeCount(raw?.mageShrineFailCount),
    assassinShrineFailCount: safeCount(raw?.assassinShrineFailCount),
  };
}

function writePity(counts, storage) {
  try {
    storage?.setItem(PITY_STORAGE_KEY, JSON.stringify(counts));
  } catch {
    /* private mode / quota: the trial still works, only without pity */
  }
  return counts;
}

/** Record one trial outcome: failure adds 1, success resets to 0. */
export function recordTrialOutcome(trial, success, storage = defaultStorage()) {
  const field = fieldFor(trial);
  const counts = readPity(storage);
  counts[field] = success ? 0 : counts[field] + 1;
  return writePity(counts, storage);
}

export function resetPity(storage = defaultStorage()) {
  return writePity(
    { mageShrineFailCount: 0, assassinShrineFailCount: 0 },
    storage
  );
}

/** Active pity layers for a trial: one per consecutive failure, capped at 3. */
export function pityLayers(trial, storage = defaultStorage()) {
  return Math.min(MAX_PITY_LAYERS, readPity(storage)[fieldFor(trial)]);
}

function clampLayers(layers) {
  return Math.max(0, Math.min(MAX_PITY_LAYERS, Math.floor(Number(layers) || 0)));
}

/**
 * 雞腳抽筋: +4 s per layer (15 → 19 → 23 → 27) and the chicken moves 15%
 * slower per layer. `speedMultiplier` scales movement speed, so the time
 * between teleports is divided by it.
 */
export function mageTrialSettings(layers = 0) {
  const n = clampLayers(layers);
  return {
    layers: n,
    seconds: MAGE_PITY.baseSeconds + MAGE_PITY.secondsPerLayer * n,
    speedMultiplier: 1 - MAGE_PITY.slowPerLayer * n,
  };
}

/**
 * 多印一疊傳單: +1 「買一送一出國旅行」 flyer per layer (2 → max 4) and,
 * while any pity is active, the 大 E 人 sight cones are 15% shorter.
 */
export function assassinTrialSettings(layers = 0) {
  const n = clampLayers(layers);
  return {
    layers: n,
    npcTotal: ASSASSIN_PITY.npcTotal,
    flyers: Math.min(ASSASSIN_PITY.maxFlyers, ASSASSIN_PITY.baseFlyers + n),
    coneScale: n > 0 ? 1 - ASSASSIN_PITY.coneShrink : 1,
  };
}

/** Put back counts from a saved run (繼續上次冒險). */
export function restorePity(counts, storage = defaultStorage()) {
  return writePity(
    {
      mageShrineFailCount: safeCount(counts?.mageShrineFailCount),
      assassinShrineFailCount: safeCount(counts?.assassinShrineFailCount),
    },
    storage
  );
}
