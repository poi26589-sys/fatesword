/**
 * 嘴遁系列成就: what one run remembers about 嘴遁 (kept in player.runStats, so
 * it is saved with the run and starts over with the next one).
 *
 * - persuadeWins: fights won by 嘴遁, per chapter { 1, 2, 3 }
 * - usedPersuade: 嘴遁 dice were thrown this run, won or not
 * - allBattlesPersuaded: no fight has been won any other way
 * - battlesWon: every won fight (the tutorial never counts)
 *
 * A run saved before these fields existed has neither flag: its earlier fights
 * are unknown, so it can earn the chapter medals but not the two clear medals.
 */
export function newPersuadeStats() {
  return { persuadeWins: { 1: 0, 2: 0, 3: 0 }, usedPersuade: false, allBattlesPersuaded: true, battlesWon: 0 };
}

const count = value => Number(value) || 0;

/** Two copies of one run's fields: counters keep the most, flags never flip back. */
export function mergePersuadeStats(older, newer) {
  const out = { battlesWon: Math.max(count(older.battlesWon), count(newer.battlesWon)), persuadeWins: {} };
  for (const ch of [1, 2, 3])
    out.persuadeWins[ch] = Math.max(count(older.persuadeWins?.[ch]), count(newer.persuadeWins?.[ch]));
  const used = older.usedPersuade || newer.usedPersuade || (newer.usedPersuade ?? older.usedPersuade);
  if (used !== undefined) out.usedPersuade = used;
  const flags = [older.allBattlesPersuaded, newer.allBattlesPersuaded].filter(f => f !== undefined);
  if (flags.length) out.allBattlesPersuaded = flags.every(Boolean);
  return out;
}

/** The fight just won, by words or not? (`before` = the state the action started from.) */
const justWon = (before, after) => after?.phase === "won" && before?.phase !== "won";

/** Write one finished battle action into the run's bookkeeping. */
export function trackPersuasion(before, after) {
  if (!after?.player || after.tutorial) return after;
  const tried = Boolean(after.persuadeUsed && !before?.persuadeUsed);
  const won = justWon(before, after);
  if (!tried && !won) return after;
  const stats = { ...(after.player.runStats ?? {}) };
  if (tried) stats.usedPersuade = true;
  if (won) {
    stats.battlesWon = count(stats.battlesWon) + 1;
    if (after.persuaded) {
      const wins = stats.persuadeWins ?? {};
      stats.persuadeWins = { ...wins, [after.chapter]: count(wins[after.chapter]) + 1 };
    } else stats.allBattlesPersuaded = false;
  }
  return { ...after, player: { ...after.player, runStats: stats } };
}

/** Chapter medal for a fight that 嘴遁 just won. */
export function persuadeWinMedals(before, after) {
  if (after?.tutorial || !after?.persuaded || !justWon(before, after)) return [];
  return [1, 2, 3].includes(after.chapter) ? [`ch${after.chapter}_persuade`] : [];
}

/** Medals for clearing the whole run on words alone, or without a word. */
export function persuadeClearMedals(stats) {
  if (!(count(stats?.battlesWon) > 0)) return [];
  if (stats.usedPersuade === true && stats.allBattlesPersuaded === true) return ["all_persuade_clear"];
  if (stats.usedPersuade === false) return ["zero_persuade_clear"];
  return [];
}
