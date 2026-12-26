/**
 * Booked fights from side quests, resolved when a fight starts:
 *   nextEncounter  replaces the next normal ⚔️ fight (猴妖復仇隊 …)
 *   laterEncounter an older booking waiting behind a newer one
 *   extraFoe       joins the next fight without a 關底 Boss (皇家討債刺客)
 * A booking that does not fit this fight stays on the player for a later one.
 */
import { debtCollectorDue, romanceOf } from "./affinity.js";
import { encounterEnemies } from "./combatEngine.js";

export const DEBT_FOE = "debtcollector";

/** An event wants a fight right now: an older booking moves one place back. */
export function bookFight(player, encounter) {
  const waiting = player.nextEncounter;
  return {
    ...player,
    nextEncounter: encounter,
    ...(waiting ? { laterEncounter: waiting } : {}),
  };
}

/**
 * Decide who stands in this fight. `forced`: the encounter an event starts on
 * the spot. Returns { player, encounter, extra, debt }: `player` keeps only
 * the bookings not used here, `debt` = 莉莉絲's collector took the fight over.
 */
export function planFight(player, { type, encounter, chapter = 1 }, forced = null) {
  const { nextEncounter, laterEncounter, extraFoe, ...rest } = player;
  let key = forced ?? encounter ?? "goblin";
  let debt = false;
  const booked = forced ? nextEncounter === forced : type === "battle" && Boolean(nextEncounter);
  if (booked) key = nextEncounter;
  else if (!forced && type === "battle" && extraFoe !== DEBT_FOE && debtCollectorDue(romanceOf(player), chapter)) {
    key = DEBT_FOE;
    debt = true;
  }
  const roster = encounterEnemies(key, chapter);
  const joins =
    Boolean(extraFoe) &&
    type !== "boss" &&
    !roster.some(enemy => enemy.rank === "boss" || enemy.id === extraFoe);
  const next = { ...rest };
  const waiting = booked ? [laterEncounter] : [nextEncounter, laterEncounter];
  const [first, second] = waiting.filter(Boolean);
  if (first) next.nextEncounter = first;
  if (second) next.laterEncounter = second;
  if (extraFoe && !joins) next.extraFoe = extraFoe;
  // One collector per chapter, however it was sent.
  if (debt || (joins && extraFoe === DEBT_FOE)) next.romance = { ...romanceOf(player), debtChapter: chapter };
  return { player: next, encounter: key, extra: joins ? extraFoe : null, debt };
}
