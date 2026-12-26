import { describe, expect, it } from "vitest";
import { applyAffinity, monsterStage, newRomance, romanceOf } from "./affinity.js";
import { applyRoadEventChoice } from "./roadEventEngine.js";
import { createPlayer } from "./combatEngine.js";
import { clearMedals } from "./endings.js";

const hero = () => ({ ...createPlayer("swordsman", []), romance: newRomance() });

describe("👾 魔物友善度", () => {
  it("starts at 0, moves on its own and stays inside -12..12", () => {
    const up = applyAffinity(hero(), { monsters: 2 });
    expect(up.changes).toEqual([{ id: "monsters", from: 0, to: 2, delta: 2 }]);
    expect(romanceOf(up.player).affinity).toEqual(newRomance().affinity);
    expect(romanceOf(applyAffinity(up.player, { monsters: 99 }).player).monsters).toBe(12);
  });

  it("an older save without the value reads as 0 and other affinity keeps it", () => {
    expect(romanceOf({ romance: { affinity: { lilith: 3 } } }).monsters).toBe(0);
    const { player } = applyAffinity(applyAffinity(hero(), { monsters: 2 }).player, { lilith: 1 });
    expect(romanceOf(player).monsters).toBe(2);
  });

  it("helping or bullying monsters in a side quest moves it", () => {
    const value = (id, choice) => romanceOf(applyRoadEventChoice(hero(), id, choice, { gold: 99 }).player).monsters;
    expect(value("sunglasses", "a")).toBe(2);
    expect(value("sunglasses", "b")).toBe(-1);
    expect(value("gateDog", "a")).toBe(2);
  });

  it("never counts towards the 三方端水 medal", () => {
    expect(clearMedals(applyAffinity(hero(), { monsters: 12 }).player)).toEqual([]);
    expect(monsterStage(2).title).toBe("魔物之友");
  });
});
