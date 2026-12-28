/**
 * Forced next rolls. `player.fate` is a queue; every roll of the run (altar,
 * event check, live battle roll, 嘴遁) takes the first entry:
 *   "high"   ≥ 10 (SQ-20 珍奶)      "zero"  0 + 0 (SQ-20 吐槽)
 *   "low"    ≤ 5 (女神好感 ≤ -3)    "floor7" at least 7 (ACH-05 保底)
 */
import { diceResult } from "./diceEngine.js";

const faces = [0, 1, 2, 3, 4, 5, 6];
const pairs = faces.flatMap(a => faces.map(b => [a, b]));
export const FATE_POOLS = {
  high: pairs.filter(([a, b]) => a + b >= 10),
  low: pairs.filter(([a, b]) => a + b >= 1 && a + b <= 5),
  zero: [[0, 0]],
  floor7: pairs.filter(([a, b]) => a + b >= 7),
};

export function pendingFate(player) {
  return Array.isArray(player?.fate) ? player.fate.filter(k => FATE_POOLS[k]) : [];
}

/**
 * Bend a natural roll. Returns { roll, player, fate } — the same objects when
 * nothing is queued. "floor7" leaves a roll of 7+ alone (and is still spent).
 */
export function takeFate(player, roll, rng = Math.random) {
  const queue = pendingFate(player);
  if (!queue.length) return { roll, player, fate: null };
  const [kind, ...rest] = queue;
  const next = { ...player };
  if (rest.length) next.fate = rest;
  else delete next.fate;
  if (kind === "floor7" && roll?.total >= 7) return { roll, player: next, fate: kind };
  const pool = FATE_POOLS[kind];
  const at = Math.floor(Math.max(0, Math.min(0.999999, Number(rng()) || 0)) * pool.length);
  return { roll: { ...diceResult(...pool[at]), fated: kind }, player: next, fate: kind };
}
