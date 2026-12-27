/**
 * Side events (v7): dealing them to the ❓ nodes and resolving one choice.
 * All 39 events are declarative (data/sideQuests.js); only 「撒旦傳令官」's
 * hand-over has code of its own.
 */
import {
  CHAPTER_EVENT_POOLS,
  HERALD_ID,
  RARE_EVENT_CHANCE,
  ROAD_EVENTS,
  ROAD_EVENTS_BY_ID,
  WEDDING_EVENTS,
} from "../data/roadEvents.js";
import { BATTLE_ITEMS } from "../data/battleItems.js";
import { withHero } from "../data/cast.js";
import { rollDice } from "./diceEngine.js";
import { SUNGLASSES_KEY, applyAffinity, canDeliverBook, deliverBook, enemyDamageMultiplier, romanceOf } from "./affinity.js";
import { noteHiddenChoice } from "./hiddenEnding.js";

function unit(rng) {
  const value = Number(rng());
  return Number.isFinite(value) ? Math.max(0, Math.min(0.999999, value)) : 0;
}

function pick(list, rng) {
  return list.length ? list[Math.floor(unit(rng) * list.length)] : undefined;
}

/** Gold each paid choice costs. */
const GOLD_COSTS = Object.fromEntries(
  ROAD_EVENTS.flatMap(event =>
    event.choices.filter(c => c.cost).map(c => [`${event.id}/${c.id}`, c.cost])
  )
);

// ---------------- 奇遇支線抽卡池 ----------------

/** How many events each chapter deals per run (the wedding comes on top). */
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
 * event in two chapters. 35% of runs hide SQ-20 (機率女神本尊) in one chapter.
 */
export function buildEventDeck(rng = Math.random) {
  const deck = {};
  const taken = new Set();
  for (const ch of [3, 2, 1]) {
    const size = DECK_SIZE.min + Math.floor(unit(rng) * (DECK_SIZE.max - DECK_SIZE.min + 1));
    const pool = CHAPTER_EVENT_POOLS[ch] ?? [];
    // Half the deck comes from the chapter's own 限定 events, so each chapter
    // keeps its flavour next to the 全章節 pool.
    const own = shuffled(pool.filter(id => ROAD_EVENTS_BY_ID[id].chapters.length === 1), rng).slice(0, 3);
    const rest = shuffled(pool.filter(id => !own.includes(id) && !taken.has(id)), rng);
    deck[ch] = shuffled([...own, ...rest.slice(0, size - own.length)], rng);
    deck[ch].forEach(id => taken.add(id));
  }
  if (unit(rng) < RARE_EVENT_CHANCE) {
    const rare = ROAD_EVENTS.filter(e => e.rare).map(e => e.id);
    const ch = 1 + Math.floor(unit(rng) * 3);
    // Near the front, so the lucky run usually meets her.
    deck[ch].splice(Math.floor(unit(rng) * 2), 0, ...rare);
  }
  return deck;
}

/**
 * The event waiting at a ❓ node. Order:
 *   1. the chapter's fixed wedding rehearsal (first ❓ of the chapter)
 *   2. 撒旦傳令官 while the 108 book is in the bag (chapters 2–3)
 *   3. the chapter deck, then the chapter pool, then anything unseen
 * Returns { eventId, player } with `player.eventsSeen` updated.
 */
export function drawChapterEvent(player, chapter, rng = Math.random) {
  const romance = romanceOf(player);
  const seen = Array.isArray(player?.eventsSeen) ? player.eventsSeen : [];
  const deck = player?.eventDeck?.[chapter] ?? CHAPTER_EVENT_POOLS[chapter] ?? [];
  const wedding = WEDDING_EVENTS[chapter];
  const heraldOpen =
    chapter >= 2 &&
    canDeliverBook(player) &&
    (!seen.includes(HERALD_ID) || !romance.heraldDelivery);
  let eventId = null;
  if (wedding && !seen.includes(wedding)) eventId = wedding;
  else if (heraldOpen) eventId = HERALD_ID;
  if (!eventId) eventId = deck.find(id => !seen.includes(id) && ROAD_EVENTS_BY_ID[id]) ?? null;
  if (!eventId) {
    const special = id => id === HERALD_ID || ROAD_EVENTS_BY_ID[id].wedding;
    const unseen = list => list.filter(id => !seen.includes(id) && !special(id));
    const pool = unseen([...(CHAPTER_EVENT_POOLS[chapter] ?? [])]);
    const any = unseen(ROAD_EVENTS.map(e => e.id));
    const last = seen[seen.length - 1];
    const recycle = ROAD_EVENTS.map(e => e.id).filter(id => !special(id) && id !== last);
    eventId = pick(pool.length ? pool : any.length ? any : recycle, rng) ?? ROAD_EVENTS[0].id;
  }
  const delivery = eventId === HERALD_ID && seen.includes(HERALD_ID);
  const next = { ...player, eventsSeen: seen.includes(eventId) ? seen : [...seen, eventId] };
  if (delivery) next.romance = { ...romance, heraldDelivery: true };
  return { eventId, player: next };
}

/** A paid choice may be free for this player (SQ-05: nothing to pay at full HP). */
function choiceCost(player, choice) {
  const full = player && player.hp >= player.maxHp;
  return choice?.outcome?.whenFull && full ? 0 : Number(choice?.cost) || 0;
}

/** Whether a choice can be taken right now. */
export function roadChoiceAvailability(player, eventId, choiceId, gold = Infinity) {
  const choice = ROAD_EVENTS_BY_ID[eventId]?.choices.find(c => c.id === choiceId);
  const cost = GOLD_COSTS[`${eventId}/${choiceId}`] ? choiceCost(player, choice) : 0;
  if (cost && (Number(gold) || 0) < cost)
    return { ok: false, reason: `需要 ${cost} 金幣才能選這個。` };
  if (eventId === HERALD_ID && choiceId === "deliver" && !canDeliverBook(player))
    return { ok: false, reason: "你手上沒有那本書……去黑市找找看吧！" };
  return { ok: true, reason: "" };
}

/** 機率女神 ≥ +1 whispers the odds of a dice check. */
export function goddessHint(player, choice) {
  const target = choice?.check?.target;
  if (!target || romanceOf(player).affinity.goddess < 1) return "";
  let ways = 0;
  for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) if (a + b >= target) ways += 1;
  return `🎲 女神提示：P(成功) = ${ways}/49 ≈ ${((ways / 49) * 100).toFixed(1)}%`;
}

const NEGATIVE_BUFFS = ["stunned", "croak", "clumsyTurns", "enemyAttack"];
/** Drop every waiting debuff (完美溫泉蛋, 遮瑕膏). The black cloud needs a mask. */
export function cleansePending(player) {
  const buffs = { ...(player.pendingBattleBuffs ?? {}) };
  for (const key of NEGATIVE_BUFFS) delete buffs[key];
  for (const key of ["firstTurnPoints", "firstTurnDamage"]) if (Number(buffs[key]) < 0) delete buffs[key];
  return { ...player, pendingBattleBuffs: buffs };
}

/** Apply one declarative outcome; returns the new player. */
function applyOutcome(input, outcome) {
  let player = { ...input };
  if (outcome.cleanse) player = cleansePending(player);
  if (outcome.maxHp) {
    player.maxHp += outcome.maxHp;
    player.hp += outcome.maxHp;
  }
  if (outcome.fullHeal) player.hp = player.maxHp;
  if (outcome.hp) player.hp = Math.min(player.maxHp, player.hp + outcome.hp);
  if (outcome.hurt) player.hp = Math.max(1, player.hp - outcome.hurt);
  if (outcome.flatAttack) player.baseFlatAttack = (Number(player.baseFlatAttack) || 0) + outcome.flatAttack;
  if (outcome.armor) player.armor = (Number(player.armor) || 0) + outcome.armor;
  if (outcome.buffs) {
    const buffs = { ...(player.pendingBattleBuffs ?? {}) };
    for (const [key, n] of Object.entries(outcome.buffs)) buffs[key] = (Number(buffs[key]) || 0) + n;
    player.pendingBattleBuffs = buffs;
  }
  if (outcome.items) {
    const items = { ...(player.items ?? {}) };
    for (const [key, n] of Object.entries(outcome.items)) items[key] = (Number(items[key]) || 0) + n;
    player.items = items;
  }
  if (outcome.loot) {
    const loot = { ...(player.pendingLoot ?? {}) };
    for (const [key, n] of Object.entries(outcome.loot)) loot[key] = (Number(loot[key]) || 0) + n;
    player.pendingLoot = loot;
  }
  if (outcome.longBuff) player.longBuffs = [...(player.longBuffs ?? []), { ...outcome.longBuff }];
  if (outcome.fate) player.fate = [...outcome.fate, ...(player.fate ?? [])];
  if (outcome.cheerleader) player.romance = { ...romanceOf(player), cheerleader: true };
  if (outcome.bobaTreated) player.romance = { ...romanceOf(player), bobaTreated: true };
  if (outcome.flags) Object.assign(player, outcome.flags);
  return player;
}

/**
 * Resolve one road-event choice. Never mutates the input player.
 *
 * Returns { player, message, roll?, check?, goldDelta?, achievements?,
 * affinity?, triggers?, fight?, revealHint? }. `affinity` lists the changes;
 * `triggers` the romance pop-ups; `fight` an encounter to start right away.
 */
export function applyRoadEventChoice(
  inputPlayer,
  eventId,
  choiceId,
  { rng = Math.random, roll = () => rollDice(), gold = Infinity, heroName = "", chapter = 1 } = {}
) {
  const event = ROAD_EVENTS_BY_ID[eventId];
  const choice = event?.choices.find(c => c.id === choiceId);
  if (!event || !choice) throw new Error(`Unknown road event choice: ${eventId}/${choiceId}`);
  const availability = roadChoiceAvailability(inputPlayer, eventId, choiceId, gold);
  if (!availability.ok) {
    return { player: inputPlayer, message: availability.reason, disabled: true };
  }
  const triggers = [];
  const achievements = [];
  let affinity = [];
  let result;

  if (eventId === HERALD_ID && choiceId === "deliver") {
    const wasJealous = enemyDamageMultiplier(inputPlayer.romance) > 1;
    const shaded = Number(inputPlayer.items?.[SUNGLASSES_KEY]) > 0;
    const delivered = deliverBook(inputPlayer);
    triggers.push("heart");
    achievements.push(...delivered.achievements);
    result = {
      player: delivered.player,
      message:
        "傳令官把《愛妻解鎖 108 姿勢（？）全圖鑑》連夜送進寢宮——遠方升起粉紅色的愛心煙火！撒旦好感暴升 MAX" +
        (wasJealous ? "，醋意全消，魔物傷害 ×2 解除！" : "，樂得全軍一起放閃！") +
        (shaded
          ? "魔物從此改用愛心閃光攻擊——還好你有墨鏡，完全免疫。"
          : "魔物從此改用愛心閃光攻擊：沒戴抗閃光墨鏡，每次被打多扣 4 HP。（黑市阿財開始賣墨鏡了！）"),
    };
  } else {
    let outcome = choice.outcome;
    let dice;
    let check;
    if (choice.check) {
      dice = roll();
      check = { target: choice.check.target };
      outcome = dice.total >= choice.check.target ? choice.check.pass : choice.check.fail;
    } else if (choice.random) outcome = pick(choice.random, rng);
    else if (choice.ifItem)
      outcome = Number(inputPlayer.items?.[choice.ifItem.key]) > 0 ? choice.ifItem.yes : choice.ifItem.no;
    const cost = choiceCost(inputPlayer, choice);
    if (outcome.whenFull && inputPlayer.hp >= inputPlayer.maxHp) outcome = outcome.whenFull;

    let player = applyOutcome(inputPlayer, outcome);
    if (outcome.wedding)
      player.weddings = { ...(player.weddings ?? {}), [event.wedding]: outcome.wedding };
    achievements.push(...(outcome.achievements ?? []));
    if (outcome.affinity) {
      const applied = applyAffinity(
        player,
        outcome.affinity,
        // A 限定 event always counts for its own chapter's monsters.
        event.chapters.length === 1 ? event.chapters[0] : chapter
      );
      player = applied.player;
      affinity = applied.changes;
      triggers.push(...applied.triggers);
      achievements.push(...applied.achievements);
    }
    const goldDelta = (Number(outcome.gold) || 0) - cost;
    result = {
      player,
      ...(dice ? { roll: dice, check } : {}),
      ...(goldDelta ? { goldDelta } : {}),
      ...(outcome.fight ? { fight: outcome.fight } : {}),
      ...(outcome.revealHint ? { revealHint: true } : {}),
      message: (dice ? `擲骰 ${dice.total}（需要 ≥ ${check.target}）：` : "") + outcome.message,
    };
  }

  result.player = noteHiddenChoice(result.player, `${eventId}/${choiceId}`);
  return {
    ...result,
    message: withHero(result.message, heroName),
    ...(achievements.length ? { achievements: [...new Set(achievements)] } : {}),
    ...(affinity.length ? { affinity } : {}),
    ...(triggers.length ? { triggers } : {}),
  };
}

/** Names for a bag key that came from an event (toasts, badges). */
export function eventItemName(key) {
  return BATTLE_ITEMS[key]?.name ?? key;
}
