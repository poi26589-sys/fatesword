import { CLASS_IDS, SKILLS } from "../data/skills.js";
import {
  ROAD_EVENTS,
  ROAD_EVENTS_BY_ID,
  ROAD_EVENT_RULES as R,
} from "../data/roadEvents.js";
import { diceResult, rollDice } from "./diceEngine.js";
import { makeSkill } from "./combatEngine.js";
import { FLOOR_LINE, upgradeSkill } from "./skillStacking.js";

const BASE_CLASSES = new Set(Object.values(CLASS_IDS));

function unit(rng) {
  const value = Number(rng());
  return Number.isFinite(value) ? Math.max(0, Math.min(0.999999, value)) : 0;
}

/** "回復 N HP", or "HP 已滿" when the heal did nothing (already at max). */
function healText(healed) {
  return healed > 0 ? `回復 ${healed} HP` : "HP 已滿";
}

function pick(list, rng) {
  return list.length ? list[Math.floor(unit(rng) * list.length)] : undefined;
}

/**
 * Draw the next road event without repeats: events already in `seen` are
 * skipped until all four have appeared, then the cycle restarts (never with
 * the event that was just shown). Returns the event and the updated cycle.
 */
export function pickRoadEvent(seen = [], rng = Math.random) {
  const known = (Array.isArray(seen) ? seen : []).filter(
    id => ROAD_EVENTS_BY_ID[id]
  );
  let pool = ROAD_EVENTS.filter(event => !known.includes(event.id));
  let cycle = known;
  if (pool.length === 0) {
    const last = known[known.length - 1];
    pool = ROAD_EVENTS.filter(event => event.id !== last);
    cycle = [];
  }
  const event = pick(pool, rng);
  return { event, seen: [...cycle, event.id] };
}

/** Gold each paid choice costs. */
const GOLD_COSTS = {
  "sunglasses/buy": R.sunglassesCost,
  "cardsharp/bet": R.betCost,
};

/** Whether a choice can be taken right now (e.g. the vending machine costs HP). */
export function roadChoiceAvailability(player, eventId, choiceId, gold = Infinity) {
  const cost = GOLD_COSTS[`${eventId}/${choiceId}`];
  if (cost && (Number(gold) || 0) < cost)
    return { ok: false, reason: `需要 ${cost} 金幣才能選這個。` };
  if (eventId === "vending" && choiceId === "smack") {
    if (!player || player.hp <= R.vendingCost)
      return {
        ok: false,
        reason: `HP 需高於 ${R.vendingCost} 才拍得動販賣機。`,
      };
    if (vendingPool(player).length === 0)
      return { ok: false, reason: "販賣機裡已經沒有你沒學過的技能了。" };
  }
  return { ok: true, reason: "" };
}

function heal(player, amount) {
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + Math.max(0, Math.round(amount)));
  return player.hp - before;
}

function addBattleBuff(player, key, amount) {
  const buffs = { ...(player.pendingBattleBuffs ?? {}) };
  buffs[key] = (Number(buffs[key]) || 0) + amount;
  player.pendingBattleBuffs = buffs;
}

/**
 * Re-roll one equipped skill with new faces. 只升不降: Lv, stacked bonus and
 * lock are kept, the quality frame never drops, and a roll that would not
 * raise the value gives the +4 floor instead.
 */
function withRoll(skill, roll) {
  return upgradeSkill(skill, roll);
}

const floorNote = up => (up.floored ? `${FLOOR_LINE}（Lv.${up.skill.level}）` : "");

function vendingPool(player) {
  const owned = new Set((player.skills ?? []).map(skill => skill.id));
  return Object.values(SKILLS).filter(
    skill =>
      BASE_CLASSES.has(skill.classId) &&
      skill.classId !== player.classId &&
      !owned.has(skill.id)
  );
}

function skillName(skill) {
  return skill.displayName || SKILLS[skill.id]?.name || skill.id;
}

/**
 * Resolve one road-event choice. Never mutates the input player.
 *
 * Returns { player, message, roll?, upgradedSkillId?, newSkill?, needsReplace? }.
 * When the vending machine hands out a skill and the bar is full, `newSkill`
 * comes back with `needsReplace: true` and the caller asks which slot to swap.
 */
export function applyRoadEventChoice(
  inputPlayer,
  eventId,
  choiceId,
  { rng = Math.random, roll = () => rollDice(), gold = Infinity } = {}
) {
  const event = ROAD_EVENTS_BY_ID[eventId];
  if (!event || !event.choices.some(choice => choice.id === choiceId)) {
    throw new Error(`Unknown road event choice: ${eventId}/${choiceId}`);
  }
  const availability = roadChoiceAvailability(inputPlayer, eventId, choiceId, gold);
  if (!availability.ok) {
    return { player: inputPlayer, message: availability.reason, disabled: true };
  }
  const player = {
    ...inputPlayer,
    skills: (inputPlayer.skills ?? []).map(skill => ({ ...skill })),
  };
  const key = `${eventId}/${choiceId}`;

  if (key === "diary/study") {
    const healed = heal(player, R.diaryHeal);
    const candidates = player.skills
      .map((skill, index) => ({ skill, index }))
      .filter(({ skill }) => Math.min(...skill.dice) < 6);
    const target = pick(candidates, rng);
    if (!target) {
      return {
        player,
        message: `你讀懂了彈簧床的魔力結構，${healText(healed)}。但你的技能骰子已經全是 6，沒得加了。`,
      };
    }
    const [a, b] = target.skill.dice;
    const next = a <= b ? diceResult(a + 1, b) : diceResult(a, b + 1);
    const up = withRoll(target.skill, next);
    player.skills[target.index] = up.skill;
    return {
      player,
      roll: next,
      upgradedSkillId: target.skill.id,
      floored: up.floored,
      message: `你讀懂了彈簧床的魔力結構，${healText(healed)}；「${skillName(target.skill)}」骰面 ${a}+${b} → ${next.dice[0]}+${next.dice[1]}。${floorNote(up)}`,
    };
  }

  if (key === "diary/blinded") {
    player.hp = Math.max(1, player.hp - R.blindedDamage);
    addBattleBuff(player, "attackBonus", R.angerAttackBonus);
    return {
      player,
      message: `閃光彈級的戀愛日記造成 ${R.blindedDamage} 點精神傷害。你獲得「憤怒之力」：下場戰鬥攻擊力 +${R.angerAttackBonus * 100}%。`,
    };
  }

  if (key === "goblins/courier") {
    const healed = heal(player, player.maxHp * R.potionMaxHpRatio);
    return {
      player,
      message: `哥布林感激地塞給你一瓶治療藥水，${healText(healed)}。「外送員辛苦了！」`,
    };
  }

  if (key === "goblins/steal") {
    const healed = heal(player, R.daifukuHeal);
    addBattleBuff(player, "invulnerableTurns", R.invulnerableTurns);
    return {
      player,
      message: `草莓大福甜到讓你無所畏懼：${healText(healed)}，下場戰鬥首回合無敵護盾。哥布林哭著回去重新排隊。`,
    };
  }

  if (key === "pigeon/reply") {
    addBattleBuff(player, "shield", R.replyShield);
    return {
      player,
      message: `你回信：「好的公主，簽名在路上了（大概）。」信鴿滿意地啄了你一下，下場戰鬥開場帶 ${R.replyShield} 點護盾。`,
    };
  }

  if (key === "pigeon/pray") {
    const result = roll();
    if (result.total < R.prayThreshold) {
      return {
        player,
        roll: result,
        message: `信鴿看著 ${result.dice[0]}+${result.dice[1]}=${result.total}，翻了個白眼飛走了。（需要 ≥ ${R.prayThreshold}）`,
      };
    }
    const candidates = player.skills
      .map((skill, index) => ({ skill, index }))
      .filter(({ skill }) => skill.quality !== "strong");
    const target = pick(candidates, rng);
    if (!target) {
      return {
        player,
        roll: result,
        message: `擲出 ${result.total}！信鴿想幫忙，但你的技能已經全是強效了。`,
      };
    }
    const strong = diceResult(6, 5);
    const up = withRoll(target.skill, strong);
    player.skills[target.index] = up.skill;
    return {
      player,
      roll: result,
      upgradedSkillId: target.skill.id,
      floored: up.floored,
      message: `擲出 ${result.total}！信鴿降下祝福：「${skillName(target.skill)}」升為強效（6+5 · ×1.5）。${floorNote(up)}`,
    };
  }

  // ---- 機率 × 蜜月喜劇 side events (gold / items / achievements) ----
  if (key === "kingWatch/home") {
    addBattleBuff(player, "clumsyTurns", 1);
    return {
      player,
      goldDelta: R.kingGold,
      message: `你把國王哄回套房，國王塞給你 ${R.kingGold} 金幣封口費。不過你一路擔心國王，下場戰鬥首回合手忙腳亂（傷害 -${R.kingClumsy * 100}%）。`,
    };
  }
  if (key === "kingWatch/spy") {
    const healed = heal(player, R.kingHeal);
    player.items = { ...(player.items ?? {}), bloodDie: (Number(player.items?.bloodDie) || 0) + 1 };
    return {
      player,
      achievements: ["loveAdvisor"],
      message: `真相：魔王在背《甜蜜情話 100 句》，還在縫加大版貓咪抱枕！國王感動到哭，賞你 1 顆【黑市灌鉛魔骰】，${healText(healed)}。`,
    };
  }
  if (key === "sunglasses/buy") {
    player.escort = true;
    addBattleBuff(player, "shield", R.sunglassesShield);
    return {
      player,
      goldDelta: -R.sunglassesCost,
      achievements: ["monsterSaviour"],
      message: `魔物們戴上墨鏡酷到不行，答應護送你：下一場小怪戰鬥直接放行（金幣照領），下場開打時再送你 ${R.sunglassesShield} 點護盾！`,
    };
  }
  if (key === "sunglasses/tease") {
    player.hp = Math.max(1, player.hp - R.teaseDamage);
    return {
      player,
      goldDelta: R.teaseGold,
      message: `「前面溫泉鄉更閃喔～」魔物們尖叫著逃走，掉了 ${R.teaseGold} 金幣——但逃跑前丟石頭砸你，-${R.teaseDamage} HP。`,
    };
  }
  if (key === "cardsharp/bet") {
    return {
      player,
      goldDelta: -R.betCost,
      achievements: ["mathTeacherCries"],
      message: `你翻開——黑桃。再翻——還是黑桃。紅心根本不在桌上，P(A) = 0。${R.betCost} 金幣就這樣沒了。`,
    };
  }
  if (key === "cardsharp/flip") {
    const insight = roll();
    if (insight.total >= R.insightTarget) {
      player.items = { ...(player.items ?? {}), heartQueen: 1 };
      return {
        player,
        roll: insight,
        check: { target: R.insightTarget },
        achievements: ["mathWhiz"],
        message: `洞察擲骰 ${insight.total} ≥ ${R.insightTarget}，識破！你一把掀桌，從骷髏袖口抽出紅心王后：獲得【紅心王后護身符】，本局攻擊有 ${R.heartQueenCrit * 100}% 機率暴擊 ×1.5。`,
      };
    }
    player.hp = Math.max(1, player.hp - R.ambushDamage);
    return {
      player,
      roll: insight,
      check: { target: R.insightTarget },
      message: `洞察擲骰 ${insight.total} < ${R.insightTarget}……你看漏了袖口！老千趁亂偷襲，-${R.ambushDamage} HP，然後捲走折疊桌跑了。`,
    };
  }
  if (key === "slimeCombo/answer") {
    const healed = heal(player, R.slimeHeal);
    addBattleBuff(player, "empowerFirst", 1);
    return {
      player,
      achievements: ["mathWhiz"],
      message: `「C(5,3) = 5×4×3 ÷ 3! = 10 種！」史萊姆情侶感動到融化，送你一包果凍豆：${healText(healed)}，下一場戰鬥第一招技能 ×2 強效！`,
    };
  }
  if (key === "slimeCombo/guess") {
    return {
      player,
      goldDelta: R.guessGold,
      message: `「120 種？那是排列 P(5,3)…不對那是 60…」史萊姆算到當機，你撿走地上的 ${R.guessGold} 金幣溜了。`,
    };
  }
  if (key === "pigeonExpress/snack") {
    if (player.hp >= player.maxHp) {
      addBattleBuff(player, "shield", R.snackShield);
      return {
        player,
        message: `你已經滿血，馬卡龍的糖分直接化成鬥志：下場戰鬥開場護盾 +${R.snackShield}！信鴿看你吃得開心，這次沒啄你。`,
      };
    }
    const healed = heal(player, R.snackHeal);
    return {
      player,
      goldDelta: -R.snackGoldLoss,
      message: `馬卡龍好好吃，${healText(healed)}！信鴿氣得啄走你 ${R.snackGoldLoss} 金幣當賠償。`,
    };
  }
  if (key === "pigeonExpress/tip") {
    addBattleBuff(player, "attackBonus", R.tipAttack);
    return {
      player,
      goldDelta: R.tipGold,
      message: `你收下 ${R.tipGold} 金幣小費，成為「催簽工具人」：下場戰鬥攻擊 +${R.tipAttack * 100}%。`,
    };
  }

  if (key === "vending/smack") {
    player.hp -= R.vendingCost;
    const definition = pick(vendingPool(player), rng);
    const result = roll();
    const newSkill = makeSkill(definition.id, result, 1);
    const full = player.skills.length >= 4;
    if (!full) player.skills.push(newSkill);
    return {
      player,
      roll: result,
      newSkill,
      needsReplace: full,
      message: `販賣機吐出一張技能卡：「${definition.name}」（${result.dice[0]}+${result.dice[1]}）。拍打代價 ${R.vendingCost} HP。${full ? "技能欄已滿，選一格替換或放棄。" : ""}`,
    };
  }

  // vending/bow
  const healed = heal(player, R.bowHeal);
  return {
    player,
    message: `你禮貌鞠躬。販賣機沒有回應，但你心情變好，${healText(healed)}。`,
  };
}
