import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS_BY_ID, ROYAL_ACHIEVEMENTS, countsAsTrigger, readAchievements, unlockAchievements } from "./achievements.js";
import { createCombat, createPlayer, persuade, useSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { clearMedals, mergeRunStats, newRunStats } from "./endings.js";
import { persuadeWinMedals, trackPersuasion } from "./persuadeMedals.js";
import { badgeFor } from "../components/game/badges.ts";

const IDS = ["ch1_persuade", "ch2_persuade", "ch3_persuade", "all_persuade_clear", "zero_persuade_clear"];
const hero = (runStats = newRunStats()) => ({ ...createPlayer("swordsman"), hp: 110, runStats });
const fight = (player, chapter = 1) => createCombat(player, "goblin", { chapter });
const talk = (player, chapter, roll = diceResult(6, 6)) => {
  const before = fight(player, chapter);
  const after = trackPersuasion(before, persuade(before, roll));
  return { before, after, medals: persuadeWinMedals(before, after) };
};
/** Win by hand: one blow on a foe with 1 HP left. */
const punch = (player, chapter = 1) => {
  const before = fight(player, chapter);
  before.enemies.forEach(e => (e.hp = 1));
  let state = before;
  for (let i = 0; i < 10 && state.phase === "player"; i++) {
    const foe = state.enemies.find(e => e.hp > 0);
    state = trackPersuasion(state, useSkill(state, "basic", foe.id, diceResult(6, 5)));
  }
  expect(state.phase).toBe("won");
  return state;
};

describe("嘴遁系列成就", () => {
  it("lists five medals with their own art, outside the 44 and the 「觸發成就」 count", () => {
    for (const id of IDS) {
      expect(ACHIEVEMENTS_BY_ID[id].group).toBe("persuade");
      expect(badgeFor(ACHIEVEMENTS_BY_ID[id].badge)).toContain("badge-");
      expect(countsAsTrigger(id)).toBe(false);
    }
    expect(ROYAL_ACHIEVEMENTS).toHaveLength(44);
  });

  it("each chapter's first 嘴遁 win earns that chapter's medal and is counted", () => {
    for (const ch of [1, 2, 3]) {
      const { after, medals } = talk(hero(), ch);
      expect(medals).toEqual([`ch${ch}_persuade`]);
      expect(after.player.runStats.persuadeWins[ch]).toBe(1);
      expect(after.player.runStats).toMatchObject({ usedPersuade: true, allBattlesPersuaded: true, battlesWon: 1 });
    }
  });

  it("a failed 嘴遁 earns nothing but counts as used", () => {
    const { after, medals } = talk(hero(), 1, diceResult(1, 1));
    expect(medals).toEqual([]);
    expect(after.player.runStats).toMatchObject({ usedPersuade: true, battlesWon: 0, allBattlesPersuaded: true });
  });

  it("a frozen turn throws no dice, so it is not a use", () => {
    const player = hero();
    const before = fight(player);
    before.player.statuses.frozen = 1;
    const after = trackPersuasion(before, persuade(before, diceResult(6, 6)));
    expect(after.player.runStats.usedPersuade).toBe(false);
  });

  it("the tutorial never counts", () => {
    const before = { ...fight(hero()), tutorial: true };
    const won = { ...before, phase: "won", persuaded: true, persuadeUsed: true };
    expect(trackPersuasion(before, won)).toBe(won);
    expect(persuadeWinMedals(before, won)).toEqual([]);
  });

  it("clearing on words alone → 靠一張嘴打天下; one fight won by hand loses it for good", () => {
    let p = hero();
    for (const ch of [1, 2, 3]) p = talk(p, ch).after.player;
    expect(clearMedals(p)).toContain("all_persuade_clear");
    expect(clearMedals(p)).not.toContain("zero_persuade_clear");
    p = talk(punch(p).player, 3).after.player;
    expect(p.runStats).toMatchObject({ allBattlesPersuaded: false, battlesWon: 5 });
    expect(clearMedals(p)).not.toContain("all_persuade_clear");
  });

  it("clearing without a word → 能動手絕不吵吵; one failed try loses it", () => {
    const p = punch(hero()).player;
    expect(clearMedals(p)).toContain("zero_persuade_clear");
    const tried = talk(p, 1, diceResult(1, 1)).after.player;
    expect(clearMedals(tried).filter(id => IDS.includes(id))).toEqual([]);
  });

  it("survives save/load; a stale copy cannot undo it; a new run starts clean", () => {
    const start = hero();
    const later = punch(talk(start, 1).after.player).player.runStats;
    const loaded = JSON.parse(JSON.stringify(later));
    expect(loaded).toEqual(later);
    for (const merged of [mergeRunStats(loaded, start.runStats), mergeRunStats(start.runStats, loaded)])
      expect(merged).toMatchObject({ usedPersuade: true, allBattlesPersuaded: false, battlesWon: 2, persuadeWins: { 1: 1 } });
    expect(mergeRunStats(loaded, newRunStats())).toMatchObject({ usedPersuade: false, allBattlesPersuaded: true, battlesWon: 0, persuadeWins: { 1: 0, 2: 0, 3: 0 } });
  });

  it("a run saved before the update earns chapter medals, never the clear medals it cannot prove", () => {
    const { persuadeWins, usedPersuade, allBattlesPersuaded, battlesWon, ...old } = newRunStats();
    const byHand = punch(hero(old)).player;
    expect(clearMedals({ ...byHand, runStats: mergeRunStats(old, byHand.runStats) })).not.toContain("zero_persuade_clear");
    const { after, medals } = talk(hero(old), 2);
    expect(medals).toEqual(["ch2_persuade"]);
    expect(clearMedals({ ...after.player, runStats: mergeRunStats(old, after.player.runStats) })).not.toContain("all_persuade_clear");
  });

  it("is kept on the permanent medal wall", () => {
    const data = {};
    const store = { getItem: k => data[k] ?? null, setItem: (k, v) => (data[k] = v) };
    expect(unlockAchievements(IDS, store)).toEqual(IDS);
    expect(unlockAchievements(IDS, store)).toEqual([]);
    expect(readAchievements(store)).toEqual(IDS);
  });
});
