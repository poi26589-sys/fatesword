/**
 * The real chance of a 嘴遁 roll, for the battle button. The dice run 0～6 (49
 * pairs, not the 36 of ordinary 2d6), and the page bends them in this order:
 * 失手保底 weights → 四葉草胸針 → 聖光 blessing → a queued fate.
 */
import { blessedRoll } from "./blackMarket.js";
import { HOLY_RULES } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { FATE_POOLS, pendingFate } from "./fate.js";
import { DIE_FACES, MAX_FUMBLE_LAYERS, faceWeights, gradeFor } from "./rollEngine.js";

/** Chance (0..1) that the next battle roll of `player` totals `target` or more. */
export function rollChance(target, player = null, layers = 0) {
  const weights = faceWeights(layers);
  const sum = weights.reduce((a, b) => a + b, 0);
  const noFumble = layers >= MAX_FUMBLE_LAYERS;
  const [fate] = pendingFate(player);
  const hits = roll => (roll.total >= target ? 1 : 0);
  const pool = fate ? FATE_POOLS[fate] : [];
  const fated = pool.length ? pool.filter(([a, b]) => a + b >= target).length / pool.length : 0;
  if (fate && fate !== "floor7") return fated;
  let all = 0;
  let won = 0;
  for (let a = 0; a < DIE_FACES; a++)
    for (let b = 0; b < DIE_FACES; b++) {
      const p = (weights[a] * weights[b]) / (sum * sum);
      const raw = diceResult(a, b);
      // At the pity cap an F is drawn again.
      if (noFumble && gradeFor(raw.total) === "F") continue;
      all += p;
      for (const [chance, r] of [[HOLY_RULES.pairChance, 0], [1 - HOLY_RULES.pairChance, 0.999999]]) {
        const roll = blessedRoll(raw, player, () => r);
        won += p * chance * (fate === "floor7" && roll.total < 7 ? fated : hits(roll));
      }
    }
  return all ? won / all : 0;
}
