import { CLASS_IDS, SKILLS } from "../data/skills.js";
import {
  CHAPTER_EVENT_POOLS,
  ROAD_EVENTS,
  ROAD_EVENTS_BY_ID,
  ROAD_EVENT_RULES as R,
} from "../data/roadEvents.js";
import { withHero } from "../data/cast.js";
import { rollDice } from "./diceEngine.js";
import { makeSkill } from "./combatEngine.js";
import {
  ROMANCE_RULES,
  applyAffinity,
  canDeliverBook,
  deliverBook,
  romanceOf,
} from "./affinity.js";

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

/** Gold each paid choice costs (side quests declare `cost`). */
const GOLD_COSTS = {
  "sunglasses/buy": R.sunglassesCost,
  "cardsharp/bet": R.betCost,
  ...Object.fromEntries(
    ROAD_EVENTS.flatMap(event =>
      event.choices.filter(c => c.cost).map(c => [`${event.id}/${c.id}`, c.cost])
    )
  ),
};

/** Affinity shifts of the classic events (side quests declare their own). */
const CLASSIC_AFFINITY = {
  "kingWatch/home": { beelzebub: 1 },
  "kingWatch/spy": { beelzebub: 1, satan: 1 },
  "pigeonExpress/snack": { lilith: -1 },
  "pigeonExpress/tip": { lilith: 1 },
};

// ---------------- v1.0 20 則奇遇支線抽卡池 ----------------

/** How many events each chapter deals per run. */
export const DECK_SIZE = Object.freeze({ min: 5, max: 6 });

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(unit(rng) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A run's event deck: 5～6 distinct events per chapter pool, never the same
 * event in two chapters while the pools allow it. { 1: [...], 2: [...], 3: [...] }
 */
export function buildEventDeck(rng = Math.random) {
  const deck = {};
  const taken = new Set();
  // Chapter 3 has the smallest pool: deal it first so it gets its own events.
  for (const ch of [3, 2, 1]) {
    const size = DECK_SIZE.min + Math.floor(unit(rng) * (DECK_SIZE.max - DECK_SIZE.min + 1));
    const pool = CHAPTER_EVENT_POOLS[ch] ?? [];
    const fresh = shuffled(pool.filter(id => !taken.has(id)), rng);
    const reuse = shuffled(pool.filter(id => taken.has(id)), rng);
    deck[ch] = [...fresh, ...reuse].slice(0, Math.min(size, pool.length));
    deck[ch].forEach(id => taken.add(id));
  }
  return deck;
}

/**
 * The event waiting at a ❓ node. 撒旦傳令官 jumps the queue: 80% while 撒旦
 * is jealous, and always in chapter 3 when the book is in the bag (防呆).
 * Otherwise the chapter deck is dealt in order, then the chapter pool.
 * Returns { eventId, player } with `player.eventsSeen` updated.
 */
export function drawChapterEvent(player, chapter, rng = Math.random) {
  const romance = romanceOf(player);
  const seen = Array.isArray(player?.eventsSeen) ? player.eventsSeen : [];
  const deck = player?.eventDeck?.[chapter] ?? CHAPTER_EVENT_POOLS[chapter] ?? [];
  const heraldWanted = romance.jealous && !romance.bookDelivered;
  // 撒旦傳令官 shows once per run — except one delivery visit when you
  // finally hold the book (so the chain can always finish).
  const heraldOpen = !seen.includes("herald") || (canDeliverBook(player) && !romance.heraldDelivery);
  let eventId = null;
  if (heraldWanted && heraldOpen && canDeliverBook(player)) eventId = "herald";
  else if (heraldWanted && heraldOpen && unit(rng) < ROMANCE_RULES.heraldWeight) eventId = "herald";
  if (!eventId)
    eventId = deck.find(id => !seen.includes(id) && id !== "herald" && ROAD_EVENTS_BY_ID[id]) ?? null;
  if (!eventId) {
    // Never a repeat inside a run: any unseen event from this chapter, then
    // any unseen event at all; only when all 19 are spent does it recycle.
    const unseen = list => list.filter(id => !seen.includes(id) && id !== "herald");
    const pool = unseen([...(CHAPTER_EVENT_POOLS[chapter] ?? [])]);
    const any = unseen(ROAD_EVENTS.map(e => e.id));
    const last = seen[seen.length - 1];
    const recycle = ROAD_EVENTS.map(e => e.id).filter(id => id !== "herald" && id !== last);
    eventId = pick(pool.length ? pool : any.length ? any : recycle, rng) ?? ROAD_EVENTS[0].id;
  }
  const delivery = eventId === "herald" && seen.includes("herald");
  const next = { ...player, eventsSeen: seen.includes(eventId) ? seen : [...seen, eventId] };
  if (delivery) next.romance = { ...romance, heraldDelivery: true };
  return { eventId, player: next };
}

/** Whether a choice can be taken right now (e.g. the vending machine costs HP). */
export function roadChoiceAvailability(player, eventId, choiceId, gold = Infinity) {
  const cost = GOLD_COSTS[`${eventId}/${choiceId}`];
  if (cost && (Number(gold) || 0) < cost)
    return { ok: false, reason: `需要 ${cost} 金幣才能選這個。` };
  if (eventId === "herald" && choiceId === "deliver" && !canDeliverBook(player))
    return {
      ok: false,
      reason: romanceOf(player).jealous
        ? "你手上沒有那本書……去黑市找阿財吧！"
        : "撒旦還沒吃醋，現在交出去只會被當成變態。",
    };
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
function resolveClassic(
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

  // ---- 機率 × 蜜月喜劇 side events (gold / items / achievements) ----
  if (key === "kingWatch/home") {
    addBattleBuff(player, "clumsyTurns", 1);
    return {
      player,
      goldDelta: R.kingGold,
      message: `你把別西卜哄回套房，別西卜塞給你 ${R.kingGold} 金幣封口費。不過你一路擔心別西卜，下場戰鬥首回合手忙腳亂（傷害 -${R.kingClumsy * 100}%）。`,
    };
  }
  if (key === "kingWatch/spy") {
    const healed = heal(player, R.kingHeal);
    player.items = { ...(player.items ?? {}), bloodDie: (Number(player.items?.bloodDie) || 0) + 1 };
    return {
      player,
      achievements: ["loveAdvisor"],
      message: `真相：撒旦在背《甜蜜情話 100 句》，還在縫加大版貓咪抱枕！別西卜感動到哭，賞你 1 顆【黑市灌鉛魔骰】，${healText(healed)}。`,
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

/** Apply one declarative side-quest outcome to a (copied) player. */
function applyOutcome(player, outcome) {
  const hp = Number(outcome.hp) || 0;
  if (hp > 0) heal(player, hp);
  if (hp < 0) player.hp = Math.max(1, player.hp + hp);
  if (outcome.shield) addBattleBuff(player, "shield", outcome.shield);
  if (outcome.attack) addBattleBuff(player, "attackBonus", outcome.attack);
  if (outcome.empower) addBattleBuff(player, "empowerFirst", 1);
  if (outcome.items) {
    const items = { ...(player.items ?? {}) };
    for (const [key, n] of Object.entries(outcome.items))
      items[key] = (Number(items[key]) || 0) + n;
    player.items = items;
  }
}

/**
 * Resolve one road-event choice. Never mutates the input player.
 *
 * Returns { player, message, roll?, upgradedSkillId?, newSkill?, needsReplace?,
 * goldDelta?, achievements?, affinity?, triggers? }. When the vending machine
 * hands out a skill and the bar is full, `newSkill` comes back with
 * `needsReplace: true` and the caller asks which slot to swap.
 * `affinity` lists the faction changes; `triggers` the romance pop-ups
 * ("lilithMax", "jealousy", "heart").
 */
export function applyRoadEventChoice(
  inputPlayer,
  eventId,
  choiceId,
  { rng = Math.random, roll = () => rollDice(), gold = Infinity, heroName = "" } = {}
) {
  const event = ROAD_EVENTS_BY_ID[eventId];
  const choice = event?.choices.find(c => c.id === choiceId);
  if (!event || !choice) throw new Error(`Unknown road event choice: ${eventId}/${choiceId}`);
  const availability = roadChoiceAvailability(inputPlayer, eventId, choiceId, gold);
  if (!availability.ok) {
    return { player: inputPlayer, message: availability.reason, disabled: true };
  }
  const key = `${eventId}/${choiceId}`;
  let result;
  let deltas = CLASSIC_AFFINITY[key] ?? null;
  const triggers = [];

  if (key === "herald/deliver") {
    const delivered = deliverBook(inputPlayer);
    triggers.push("heart");
    result = {
      player: delivered.player,
      achievements: delivered.achievements,
      message:
        "傳令官把《愛妻解鎖 108 姿勢（？）全圖鑑》連夜送進寢宮——遠方升起粉紅色的愛心煙火！撒旦好感暴升 MAX，魔物不再狂暴，改用……愛心閃光攻擊？！",
    };
  } else if (choice.outcome || choice.check) {
    const player = {
      ...inputPlayer,
      skills: (inputPlayer.skills ?? []).map(skill => ({ ...skill })),
    };
    let outcome = choice.outcome;
    let check;
    let dice;
    if (choice.check) {
      dice = roll();
      check = { target: choice.check.target };
      outcome = dice.total >= choice.check.target ? choice.check.pass : choice.check.fail;
    }
    applyOutcome(player, outcome);
    const cost = Number(choice.cost) || 0;
    const goldDelta = (Number(outcome.gold) || 0) - cost;
    deltas = outcome.affinity ?? null;
    const prefix = dice ? `擲骰 ${dice.total}（需要 ≥ ${check.target}）：` : "";
    result = {
      player,
      ...(dice ? { roll: dice, check } : {}),
      ...(goldDelta ? { goldDelta } : {}),
      ...(outcome.achievements?.length ? { achievements: [...outcome.achievements] } : {}),
      message: prefix + outcome.message,
    };
  } else {
    result = resolveClassic(inputPlayer, eventId, choiceId, { rng, roll, gold });
  }

  let affinity = [];
  if (deltas) {
    const applied = applyAffinity(result.player, deltas);
    result.player = applied.player;
    affinity = applied.changes;
    triggers.push(...applied.triggers);
    if (applied.achievements.length)
      result.achievements = [...(result.achievements ?? []), ...applied.achievements];
  }
  return {
    ...result,
    message: withHero(result.message, heroName),
    ...(affinity.length ? { affinity } : {}),
    ...(triggers.length ? { triggers } : {}),
  };
}
