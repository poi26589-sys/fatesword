import { describe, expect, it } from "vitest";
import { newRomance } from "./affinity.js";
import { createCombat, createPlayer, useSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { applyRoadEventChoice } from "./roadEventEngine.js";

const hero = (romance = {}) => ({ ...createPlayer("swordsman", []), romance: { ...newRomance(), ...romance } });
const doubleSix = player => {
  const c = createCombat(player, "chickenboss");
  return useSkill(c, "basic", c.enemies[0].id, diceResult(6, 6));
};

describe("💊 小沙必利：請女神喝過珍奶才有", () => {
  it("no treat, no pill — however fond anyone is of the hero", () => {
    for (const romance of [
      {},
      { affinity: { lilith: 12, beelzebub: 9, satan: 12, goddess: 0 } },
      { affinity: { lilith: 0, beelzebub: 0, satan: 0, goddess: 12 }, cheerleader: true },
    ]) {
      const after = doubleSix(hero(romance));
      expect(after.log.join("")).toContain("雙六");
      expect(after.player.items?.pep ?? 0).toBe(0);
      expect(after.log.join("")).not.toContain("小沙必利");
    }
  });

  it("after the 珍奶 a double six earns one, and the log says from whom and why", () => {
    const treated = applyRoadEventChoice(hero(), "bobaGoddess", "a", { gold: 50 }).player;
    expect(treated.romance.bobaTreated).toBe(true);
    const after = doubleSix({ ...treated, fate: [] });
    expect(after.player.items.pep).toBe(1);
    expect(after.log.join("")).toContain("機率女神記得你請她喝過珍奶");
  });

  it("teasing her does not count, and a new run starts untreated", () => {
    expect(applyRoadEventChoice(hero(), "bobaGoddess", "b", { gold: 50 }).player.romance.bobaTreated).toBe(false);
    expect(newRomance().bobaTreated).toBe(false);
  });
});
