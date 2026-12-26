import * as diceEngine from "./diceEngine.js";
import { diceMultiplier } from "../data/balance.js";

const CHEAT_CLASSES = new Set(["swordsman", "mage", "priest", "assassin"]);

/**
 * 禁忌改運・血祭灌鉛: any class may burn HP to force one result to 11 or 12.
 * It shares the single cheat use per altar visit with the class cheat.
 */
export const BLOOD_CHEAT = Object.freeze({
  hpCost: 10,
  /** HP must be strictly above the cost, so the sacrifice can never kill. */
  minHp: 11,
  /** Chance the forced result is 6+6 (12, 神明偏愛) instead of 5+6 (11). */
  divineChance: 0.5,
});

function clampDie(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(6, Math.floor(number)));
}

function randomDie(rng) {
  const value = Number(rng());
  if (!Number.isFinite(value)) return 0;
  return Math.max(
    0,
    Math.min(6, Math.floor(Math.max(0, Math.min(0.999999, value)) * 7))
  );
}

function randomBinaryDie(rng) {
  const value = Number(rng());
  return Number.isFinite(value) && value < 0.5 ? 0 : 6;
}

function fallbackDiceResult(first, second) {
  const dice = [clampDie(first), clampDie(second)];
  const total = dice[0] + dice[1];
  const quality = total <= 5 ? "weak" : total <= 8 ? "normal" : "strong";
  const multiplier = diceMultiplier(total);
  const anomaly =
    total === 0
      ? "egg"
      : dice[0] === dice[1] && dice[0] >= 1 && dice[0] <= 5
        ? "doublecast"
        : total === 12
          ? "divine"
          : null;
  return { dice, total, quality, multiplier, anomaly };
}

/** Rebuild a roll from physical faces; never carry metadata from the old roll. */
function freshDiceResult(first, second) {
  const builder = diceEngine.diceResult;
  if (typeof builder === "function") {
    return builder(clampDie(first), clampDie(second));
  }
  return fallbackDiceResult(first, second);
}

function cloneRolls(rolls) {
  return Array.isArray(rolls) ? rolls.slice() : [];
}

function disabled(rolls, message) {
  return {
    rolls: cloneRolls(rolls),
    message,
    used: false,
    disabled: true,
    reason: message,
  };
}

function indexOfLastRoll(rolls, currentIndex) {
  if (!Array.isArray(rolls) || rolls.length === 0) return -1;
  const number = Number(currentIndex);
  if (!Number.isInteger(number)) return rolls.length - 1;
  return Math.max(0, Math.min(rolls.length - 1, number));
}

function readDelta(option) {
  const raw =
    typeof option === "number" || typeof option === "string"
      ? option
      : (option?.delta ?? option?.direction ?? option?.change);
  const delta = Number(raw);
  return delta === 1 || delta === -1 ? delta : null;
}

/**
 * Settlement-phase assassin option: `{ candidates, targetIndex }`, both
 * zero-based. Without a candidates array the cheat runs in the rolling phase.
 */
function readAssassinSettlement(option, rollCount) {
  if (!option || typeof option !== "object" || !Array.isArray(option.candidates))
    return null;
  const candidates = [
    ...new Set(
      option.candidates
        .map(value => Math.trunc(Number(value)))
        .filter(value => Number.isInteger(value) && value >= 0 && value < rollCount)
    ),
  ];
  const raw = Number(option.targetIndex);
  const targetIndex = Number.isFinite(raw) ? Math.trunc(raw) : null;
  return { candidates, targetIndex };
}

function sameFaces(a, b) {
  const left = Array.isArray(a?.dice) ? a.dice.map(clampDie).sort() : [];
  const right = Array.isArray(b?.dice) ? b.dice.map(clampDie).sort() : [];
  return left.length === 2 && left[0] === right[0] && left[1] === right[1];
}

function rollTotal(roll) {
  return Array.isArray(roll?.dice)
    ? clampDie(roll.dice[0]) + clampDie(roll.dice[1])
    : -1;
}

/**
 * Which history result the assassin copies during settlement (zero-based).
 * Normally the first throw; if the first throw is already a candidate, the
 * highest-total throw in the whole history instead. Ties prefer a result that
 * is not already a candidate, then the earliest one.
 */
export function assassinSwapSource(rolls, candidateIndices = []) {
  if (!Array.isArray(rolls) || rolls.length === 0) return -1;
  const candidates = new Set(candidateIndices);
  if (!candidates.has(0)) return 0;
  let best = 0;
  for (let i = 1; i < rolls.length; i += 1) {
    const total = rollTotal(rolls[i]);
    const bestTotal = rollTotal(rolls[best]);
    if (
      total > bestTotal ||
      (total === bestTotal && candidates.has(best) && !candidates.has(i))
    ) {
      best = i;
    }
  }
  return best;
}

function copyRoll(source, fromIndex, toIndex) {
  const dice = source[fromIndex].dice.map(clampDie);
  source[toIndex] = freshDiceResult(dice[0], dice[1]);
}

/**
 * Roll the next physical throw for the evil priest. Each die is loaded
 * independently, so the developer's 0/6/12 force is intentionally ignored.
 */
export function rollLoadedDice(rng = Math.random) {
  return freshDiceResult(randomBinaryDie(rng), randomBinaryDie(rng));
}

/**
 * Apply exactly one altar cheat without mutating the input: the class cheat
 * (mode "class", default) or the blood sacrifice (mode "blood"). Both use the
 * same once-per-visit  flag.
 * Indices are zero-based. `option.target` is accepted as a human-facing
 * one-based target (3 or 6); `targetIndex` is zero-based (2 or 5).
 */
export function applyShrineCheat(
  {
    classId,
    evil = false,
    rolls = [],
    currentIndex = Array.isArray(rolls) ? rolls.length - 1 : -1,
    option,
    used = false,
    hp,
    mode = "class",
  } = {},
  rng = Math.random
) {
  const source = cloneRolls(rolls);
  if (used) {
    return disabled(source, "本次進入祭壇的作弊機會已使用（1 / 1）。");
  }
  if (mode === "blood") return bloodCheat(source, currentIndex, hp, rng);
  if (!CHEAT_CLASSES.has(classId)) {
    return disabled(source, "未知職業沒有可用的祭壇作弊技。作弊次數未消耗。");
  }

  // Evil priest loads the next throw, including the first throw. It never
  // changes the count or a historical result and is unavailable at the kick.
  if (classId === "priest" && evil) {
    if (source.length >= 10) {
      return disabled(
        source,
        "已擲滿 10 次，下一擲會是第 11 次並被踢出；黑骰不再裝填。"
      );
    }
    return {
      rolls: source,
      message: "偷換灌鉛黑骰：下次擲骰兩顆各自只會落在 0 或 6。",
      used: true,
      loadedNext: true,
    };
  }

  if (classId === "assassin") return assassinCheat(source, option);

  const index = indexOfLastRoll(source, currentIndex);
  if (index < 0) {
    return disabled(source, "尚未擲出可作弊的結果；作弊次數未消耗。");
  }
  const roll = source[index];
  const dice = Array.isArray(roll?.dice)
    ? roll.dice.map(clampDie).slice(0, 2)
    : [];
  if (dice.length < 2) {
    return disabled(source, "這筆歷史結果缺少兩顆實體骰面；作弊次數未消耗。");
  }

  if (classId === "swordsman") {
    if (Number(rng()) < 0.3) {
      return {
        rolls: source,
        message: "劍士作弊失手：桌子碎了!! 祭壇把你請出去。",
        used: true,
        broken: true,
        closed: true,
      };
    }
    const dieIndex = Number(rng()) < 0.5 ? 0 : 1;
    const nextDice = [...dice];
    nextDice[dieIndex] = randomDie(rng);
    source[index] = freshDiceResult(nextDice[0], nextDice[1]);
    return {
      rolls: source,
      message: `拍桌重骰第 ${dieIndex + 1} 顆：命運被迫重算。`,
      used: true,
      modifiedIndex: index,
    };
  }

  if (classId === "mage") {
    const delta = readDelta(option);
    if (delta == null) {
      return disabled(
        source,
        "法師作弊要先選擇總和 +1 或 -1；作弊次數未消耗。"
      );
    }
    const total = dice[0] + dice[1];
    if ((delta < 0 && total <= 0) || (delta > 0 && total >= 12)) {
      return disabled(
        source,
        `總和已在 ${delta > 0 ? "12" : "0"} 邊界，不能再${delta > 0 ? "+1" : "-1"}；作弊次數未消耗。`
      );
    }
    if (Number.isFinite(hp) && hp < 10) {
      return disabled(
        source,
        "法師目前 HP 不足 10，支付不起作弊代價；作弊次數未消耗。"
      );
    }

    const candidates = [0, 1].filter(i =>
      delta > 0 ? dice[i] < 6 : dice[i] > 0
    );
    if (candidates.length === 0) {
      return disabled(
        source,
        "沒有任何一顆骰子能實際移動總和；作弊次數未消耗。"
      );
    }
    const pairIndex = candidates.find(i => {
      const next = dice[i] + delta;
      return next === dice[1 - i];
    });
    const dieIndex = pairIndex ?? candidates[0];
    const nextDice = [...dice];
    nextDice[dieIndex] += delta;

    if (hp === 10) {
      return {
        rolls: source,
        message: "法師付出最後 10 HP 改寫骰面，生命歸零，被祭壇關閉。",
        used: true,
        closed: true,
        hpCost: 10,
      };
    }

    source[index] = freshDiceResult(nextDice[0], nextDice[1]);
    return {
      rolls: source,
      message: `法師改寫總和 ${delta > 0 ? "+1" : "-1"}，實際調整第 ${dieIndex + 1} 顆並優先湊成對子。`,
      used: true,
      hpCost: 10,
      modifiedIndex: index,
    };
  }

  if (classId === "priest") {
    const dieIndex = dice[0] <= dice[1] ? 0 : 1;
    const nextDice = [...dice];
    nextDice[dieIndex] = 6;
    source[index] = freshDiceResult(nextDice[0], nextDice[1]);
    return {
      rolls: source,
      message: "虔誠祈禱：較小的骰子受到神蹟指引，變成 6。",
      used: true,
      modifiedIndex: index,
    };
  }

  return disabled(source, "這個祭壇作弊技尚未定義；作弊次數未消耗。");
}

/**
 * 偷天換日. Rolling phase: copy throw #1 onto the newest throw. Settlement
 * phase (option.candidates given): copy throw #1 — or the highest throw when
 * #1 is already a candidate — onto the candidate slot the player picked.
 */
function assassinCheat(source, option) {
  if (source.length === 0) {
    return disabled(source, "尚未擲出可作弊的結果；作弊次數未消耗。");
  }
  if (source.some(entry => !Array.isArray(entry?.dice) || entry.dice.length < 2)) {
    return disabled(source, "歷史結果缺少兩顆實體骰面；作弊次數未消耗。");
  }

  const settlement = readAssassinSettlement(option, source.length);
  if (!settlement) {
    const latest = source.length - 1;
    if (latest === 0) {
      return disabled(
        source,
        "目前只擲了第 1 次，沒有可覆蓋的最新結果；作弊次數未消耗。"
      );
    }
    if (sameFaces(source[0], source[latest])) {
      return disabled(
        source,
        `第 ${latest + 1} 次已與第 1 次骰面相同，偷換沒有意義；作弊次數未消耗。`
      );
    }
    copyRoll(source, 0, latest);
    return {
      rolls: source,
      message: `偷天換日：把第 1 次結果複製到最新的第 ${latest + 1} 次，不增加擲骰次數。`,
      used: true,
      modifiedIndex: latest,
      sourceIndex: 0,
    };
  }

  const { candidates, targetIndex } = settlement;
  if (targetIndex == null || !candidates.includes(targetIndex)) {
    return disabled(
      source,
      "刺客作弊要先從目前抽出的候選結果中選一欄；作弊次數未消耗。"
    );
  }
  const sourceIndex = assassinSwapSource(source, candidates);
  if (sourceIndex === targetIndex || sameFaces(source[sourceIndex], source[targetIndex])) {
    return disabled(
      source,
      `第 ${targetIndex + 1} 次已與第 ${sourceIndex + 1} 次骰面相同，偷換沒有意義；作弊次數未消耗。`
    );
  }
  copyRoll(source, sourceIndex, targetIndex);
  return {
    rolls: source,
    message:
      sourceIndex === 0
        ? `偷天換日：第 ${targetIndex + 1} 次欄位換成第 1 次的結果。`
        : `第 1 次已在候選中，改把歷史最高的第 ${sourceIndex + 1} 次換進第 ${targetIndex + 1} 次欄位。`,
    used: true,
    modifiedIndex: targetIndex,
    sourceIndex,
  };
}

/** Whether the blood sacrifice can be offered right now, and why not. */
export function bloodCheatAvailability({
  rolls = [],
  currentIndex,
  hp,
  used = false,
} = {}) {
  if (used)
    return { ok: false, reason: "本次進入祭壇的作弊機會已使用（1 / 1）。" };
  if (!Number.isFinite(hp) || hp < BLOOD_CHEAT.minHp)
    return { ok: false, reason: "血量不足以獻祭（需要 HP 高於 10）。" };
  const index = indexOfLastRoll(rolls, currentIndex);
  if (index < 0)
    return { ok: false, reason: "尚未擲出可獻祭改寫的結果。先擲一次骰子。" };
  const roll = rolls[index];
  if (!Array.isArray(roll?.dice) || roll.dice.length < 2)
    return { ok: false, reason: "這筆結果缺少兩顆實體骰面。" };
  if (rollTotal(roll) >= 11)
    return {
      ok: false,
      reason: `第 ${index + 1} 次已經是強效 ${rollTotal(roll)} 點，不必再獻祭。`,
    };
  return { ok: true, reason: "", index };
}

/**
 * 禁忌改運・血祭灌鉛: pay 10 HP to rewrite the targeted result as 5+6 (11) or,
 * with BLOOD_CHEAT.divineChance, 6+6 (12, which carries 神明偏愛).
 */
function bloodCheat(source, currentIndex, hp, rng) {
  const check = bloodCheatAvailability({ rolls: source, currentIndex, hp });
  if (!check.ok) return disabled(source, `${check.reason}作弊次數未消耗。`);
  const index = check.index;
  const divine = Number(rng()) < BLOOD_CHEAT.divineChance;
  const dice = divine ? [6, 6] : Number(rng()) < 0.5 ? [5, 6] : [6, 5];
  source[index] = freshDiceResult(dice[0], dice[1]);
  return {
    rolls: source,
    message: divine
      ? `灌鉛魔骰發動：獻祭 ${BLOOD_CHEAT.hpCost} HP，第 ${index + 1} 次改寫為 6+6=12！神明偏愛降臨。`
      : `灌鉛魔骰發動：獻祭 ${BLOOD_CHEAT.hpCost} HP，第 ${index + 1} 次改寫為 ${dice[0]}+${dice[1]}=11，神技 ×2.2。`,
    used: true,
    hpCost: BLOOD_CHEAT.hpCost,
    modifiedIndex: index,
    blood: true,
  };
}

