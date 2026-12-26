import { diceResult, rollDice } from "./diceEngine.js";

/**
 * RollEngine — the battle dice "gacha".
 *
 * Every roll is still two 0～6 dice (so pairs / anomalies and the weak・normal・
 * strong multipliers keep working), but each die is drawn from a weighted face
 * table that bends with a fumble pity counter:
 *
 *   grade  F 0–2 · C 3–5 · B 6–8 · A 9–10 · S 11–12
 *
 * - Rolling an F adds one fumble layer (max 3). An A or S clears them.
 * - Each layer moves weight from the low faces (0, 1) to the high ones (5, 6).
 * - At 3 layers the next roll can't be an F: an F is re-drawn (reason "pity").
 * - With 0 layers the table is uniform, i.e. exactly the old rollDice().
 *
 * Hooks for passive relics:
 * - onFumbleRolled({ roll, fumbleCount, engine }) runs after an F. Returning
 *   `{ reroll: true }` (or "reroll") asks for one free re-draw (reason "hook").
 * - onReroll({ previous, next, reason, engine }) runs after every re-draw:
 *   "pity", "hook", or whatever reason a caller passes to reroll().
 */

export const DIE_FACES = 7;
export const MAX_FUMBLE_LAYERS = 3;
/** Weight moved per fumble layer, per low/high face. */
export const WEIGHT_STEP = 0.25;
const LOW_FACES = [0, 1];
const HIGH_FACES = [5, 6];
const PITY_MAX_DRAWS = 24;
/** Never a pair and never an F: used if the pity re-draw keeps missing. */
const PITY_FALLBACK = [1, 2];

export const GRADES = Object.freeze(["F", "C", "B", "A", "S"]);
export const GRADE_BANDS = Object.freeze({
  F: [0, 2],
  C: [3, 5],
  B: [6, 8],
  A: [9, 10],
  S: [11, 12],
});
export const GRADE_INFO = Object.freeze({
  F: { name: "F 大失敗", short: "F" },
  C: { name: "C 普普", short: "C" },
  B: { name: "B 穩定", short: "B" },
  A: { name: "A 漂亮", short: "A" },
  S: { name: "S 神骰", short: "S" },
});

export function gradeFor(total) {
  const t = Math.max(0, Math.min(12, Math.floor(Number(total) || 0)));
  if (t <= 2) return "F";
  if (t <= 5) return "C";
  if (t <= 8) return "B";
  if (t <= 10) return "A";
  return "S";
}

function clampLayers(n) {
  return Math.max(0, Math.min(MAX_FUMBLE_LAYERS, Math.floor(Number(n) || 0)));
}

/** Face weights (0..6) for a fumble layer count. Uniform at 0 layers. */
export function faceWeights(layers = 0) {
  const l = clampLayers(layers);
  return Array.from({ length: DIE_FACES }, (_, face) => {
    if (LOW_FACES.includes(face)) return 1 - WEIGHT_STEP * l;
    if (HIGH_FACES.includes(face)) return 1 + WEIGHT_STEP * l;
    return 1;
  });
}

/** Probability of each total 0..12 for two dice with these face weights. */
export function totalDistribution(weights = faceWeights(0)) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const p = weights.map(w => w / sum);
  const out = Array(13).fill(0);
  for (let a = 0; a < DIE_FACES; a++)
    for (let b = 0; b < DIE_FACES; b++) out[a + b] += p[a] * p[b];
  return out;
}

/**
 * Live grade odds for the odds bar: { F, C, B, A, S } summing to 1.
 * At the pity cap F is 0 and the rest is renormalised (an F gets re-drawn).
 */
export function gradeOdds(layers = 0) {
  const l = clampLayers(layers);
  const dist = totalDistribution(faceWeights(l));
  const odds = { F: 0, C: 0, B: 0, A: 0, S: 0 };
  dist.forEach((p, total) => {
    odds[gradeFor(total)] += p;
  });
  if (l >= MAX_FUMBLE_LAYERS) {
    const keep = 1 - odds.F;
    odds.F = 0;
    for (const g of GRADES) odds[g] = keep > 0 ? odds[g] / keep : 0;
  }
  return odds;
}

/** Weighted face pick. With uniform weights this is floor(r × 7). */
function pickFace(weights, r) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const unit = Number.isFinite(r) ? Math.max(0, Math.min(0.999999, r)) : 0;
  let x = unit * sum;
  for (let face = 0; face < weights.length; face++) {
    x -= weights[face];
    if (x < 0) return face;
  }
  return weights.length - 1;
}

function graded(roll, extra = {}) {
  return { ...roll, grade: gradeFor(roll.total), ...extra };
}

export class RollEngine {
  constructor({
    rng = () => Math.random(),
    fumbleCount = 0,
    onFumbleRolled,
    onReroll,
  } = {}) {
    this.rng = rng;
    this._fumbles = clampLayers(fumbleCount);
    this._hooks = { fumbleRolled: new Set(), reroll: new Set() };
    if (onFumbleRolled) this.on("fumbleRolled", onFumbleRolled);
    if (onReroll) this.on("reroll", onReroll);
  }

  get fumbleCount() {
    return this._fumbles;
  }
  setFumbleCount(n) {
    this._fumbles = clampLayers(n);
  }
  reset() {
    this._fumbles = 0;
  }

  /** Subscribe to "fumbleRolled" or "reroll". Returns an unsubscribe function. */
  on(event, fn) {
    const set = this._hooks[event];
    if (!set) throw new Error(`Unknown RollEngine event: ${event}`);
    set.add(fn);
    return () => set.delete(fn);
  }
  onFumbleRolled(fn) {
    return this.on("fumbleRolled", fn);
  }
  onReroll(fn) {
    return this.on("reroll", fn);
  }

  weights() {
    return faceWeights(this._fumbles);
  }
  odds() {
    return gradeOdds(this._fumbles);
  }

  /** One weighted draw, no bookkeeping. */
  draw() {
    const w = this.weights();
    return diceResult(pickFace(w, this.rng()), pickFace(w, this.rng()));
  }

  /**
   * Roll for a battle action. `forced` (0 / 6 / 12, dev panel and tests)
   * bypasses the weights and leaves the pity counter untouched.
   */
  roll({ forced = null } = {}) {
    if (forced != null) return graded(rollDice(forced), { fumbleLayers: this._fumbles, forced: true });
    return this._settle(this.draw(), 0);
  }

  /** Re-draw a finished roll (e.g. a relic or a cheat). Emits onReroll. */
  reroll(previous, reason = "manual") {
    const next = this._settle(this.draw(), 1);
    this._emit("reroll", { previous, next, reason, engine: this });
    return { ...next, rerolled: reason };
  }

  _settle(raw, depth) {
    const layersBefore = this._fumbles;
    let roll = graded(raw, { fumbleLayers: layersBefore });

    // 3-layer pity: an F is not allowed, draw again.
    if (roll.grade === "F" && layersBefore >= MAX_FUMBLE_LAYERS) {
      const previous = roll;
      let next = null;
      for (let i = 0; i < PITY_MAX_DRAWS && !next; i++) {
        const tryRoll = this.draw();
        if (gradeFor(tryRoll.total) !== "F") next = tryRoll;
      }
      roll = graded(next ?? diceResult(...PITY_FALLBACK), {
        fumbleLayers: layersBefore,
        pity: true,
      });
      this._emit("reroll", { previous, next: roll, reason: "pity", engine: this });
    }

    if (roll.grade === "F") {
      this._fumbles = clampLayers(this._fumbles + 1);
      const answers = this._emit("fumbleRolled", {
        roll,
        fumbleCount: this._fumbles,
        engine: this,
      });
      const wantsReroll = answers.some(
        a => a === "reroll" || (a && typeof a === "object" && a.reroll)
      );
      if (wantsReroll && depth === 0) return this.reroll(roll, "hook");
    } else if (roll.grade === "A" || roll.grade === "S") {
      this._fumbles = 0;
    }
    return roll;
  }

  _emit(event, payload) {
    const answers = [];
    for (const fn of [...this._hooks[event]]) {
      try {
        answers.push(fn(payload));
      } catch (error) {
        // A broken relic must never break a roll.
        if (typeof console !== "undefined") console.error(error);
      }
    }
    return answers;
  }
}

/** The shared battle engine: in-combat skill dice and the post-battle reward roll. */
export const battleRolls = new RollEngine();
