import { afterEach, describe, expect, it, vi } from "vitest";
import { SKILLS } from "../data/skills.js";
import {
  HOLY_RULES,
  corruptPriest,
  createCombat,
  createPlayer,
  getAvailableFusions,
  holyAmount,
  makeSkill,
  sanctifyPriest,
  useSkill,
} from "./combatEngine.js";
import { blessedRoll, blindBoxSkill } from "./blackMarket.js";
import { diceResult } from "./diceEngine.js";
import { shrineSkillPool } from "./shrineTargets.js";

const priestWith = ids =>
  createPlayer(
    "priest",
    ids.map(id => makeSkill(id, diceResult(2, 4)))
  );

afterEach(() => vi.restoreAllMocks());

describe("牧師聖光路線 (sanctifyPriest)", () => {
  it("keeps holy skills usable, sets the title, and gifts 神聖審判", () => {
    const holy = sanctifyPriest(priestWith(["smite", "heal"]), diceResult(5, 5));
    expect(holy.name).toBe("牧師（聖光）");
    expect(holy.holy).toBe(true);
    expect(holy.evil).toBe(false);
    expect(holy.skills.map(s => s.id)).toEqual(["smite", "heal", "holyjudgment"]);
    expect(holy.skills.some(s => s.locked)).toBe(false);
    expect(holy.pendingSkills).toEqual([]);
  });

  it("queues the gift when all four slots are full", () => {
    const holy = sanctifyPriest(
      priestWith(["smite", "heal", "sanctuary", "judgment"]),
      diceResult(3, 3)
    );
    expect(holy.skills).toHaveLength(4);
    expect(holy.pendingSkills.map(s => s.id)).toEqual(["holyjudgment"]);
  });

  it("stacks 神聖審判 on a second blessing instead of duplicating it", () => {
    const once = sanctifyPriest(priestWith(["smite"]), diceResult(2, 4));
    const twice = sanctifyPriest(once, diceResult(2, 4));
    expect(twice.name).toBe("牧師（聖光）");
    expect(twice.skills.filter(s => s.id === "holyjudgment")).toHaveLength(1);
    expect(twice.skills.find(s => s.id === "holyjudgment").level).toBe(2);
  });

  it("the dark path still corrupts and clears any holy blessing", () => {
    const evil = corruptPriest(priestWith(["smite", "heal"]), [
      diceResult(2, 4),
      diceResult(2, 4),
    ]);
    expect(evil.name).toBe("牧師（邪惡）");
    expect(evil.evil).toBe(true);
    expect(evil.holy).toBe(false);
    expect(evil.attackBonus).toBe(0.15);
    expect(evil.skills.find(s => s.id === "smite").locked).toBe(true);
  });
});

describe("聖光加成 +25% 治療與護盾", () => {
  it("scales heal and shield amounts only for the holy priest", () => {
    expect(HOLY_RULES.healBonus).toBe(0.25);
    expect(holyAmount({ holy: true }, 20)).toBe(25);
    expect(holyAmount({ holy: false }, 20)).toBe(20);
    expect(holyAmount(null, 20)).toBe(20);
  });

  it("神聖治癒 heals 25% more in battle once holy", () => {
    const healedBy = player => {
      player.hp = 30;
      vi.spyOn(Math, "random").mockReturnValue(0.5);
      const state = useSkill(createCombat(player, 1), "heal", undefined, null);
      vi.restoreAllMocks();
      const line = state.log.find(l => l.startsWith("神聖治癒 回復"));
      return Number(line.match(/回復 ([0-9]+) 點/)[1]);
    };
    const base = priestWith(["heal", "sanctuary"]);
    const holy = sanctifyPriest(base, diceResult(2, 4));
    expect(healedBy(holy)).toBe(Math.round(healedBy(base) * 1.25));
  });

  it("神聖審判 damages every enemy and heals the caster", () => {
    const holy = sanctifyPriest(priestWith(["smite"]), diceResult(2, 4));
    holy.hp = 20;
    const state = createCombat(holy, 1);
    const before = state.enemies.map(e => e.hp);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const after = useSkill(state, "holyjudgment", undefined, null);
    after.enemies.forEach((e, i) => expect(e.hp).toBeLessThan(before[i]));
    expect(after.player.hp).toBeGreaterThan(20);
  });
});

describe("聖光祝福：對子機率提升", () => {
  it("turns a non-pair into a pair of the higher die, at most 4+4", () => {
    const r = blessedRoll(diceResult(2, 5), { holy: true }, () => 0);
    expect(r.dice).toEqual([4, 4]);
    expect(blessedRoll(diceResult(2, 3), { holy: true }, () => 0).dice).toEqual([3, 3]);
    expect(r.anomaly).toBe("doublecast");
  });

  it("祝福不會變出雙六或 5+5：聖光的雙六機率和一般狀態一樣是 1/49", () => {
    let sixes = 0;
    for (let a = 0; a <= 6; a++)
      for (let b = 0; b <= 6; b++) if (blessedRoll(diceResult(a, b), { holy: true }, () => 0).total === 12) sixes += 1;
    expect(sixes).toBe(1);
  });

  it("已經是強效的點數（9 以上）不會被改成較弱的對子", () => {
    for (let a = 0; a <= 6; a++)
      for (let b = 0; b <= 6; b++) {
        const roll = diceResult(a, b);
        expect(blessedRoll(roll, { holy: true }, () => 0).multiplier).toBeGreaterThanOrEqual(roll.multiplier);
      }
  });

  it("never blesses into 0+0, and leaves rolls alone when it misses", () => {
    expect(blessedRoll(diceResult(0, 3), { holy: true }, () => 0).dice).toEqual([3, 3]);
    expect(blessedRoll(diceResult(2, 5), { holy: true }, () => 0.99).dice).toEqual([2, 5]);
  });

  it("does nothing for non-holy players", () => {
    expect(blessedRoll(diceResult(2, 5), { holy: false }, () => 0).dice).toEqual([2, 5]);
    expect(blessedRoll(diceResult(2, 5), null, () => 0).dice).toEqual([2, 5]);
  });
});

describe("神聖審判 stays exclusive but still fuses", () => {
  it("is never offered in shrine pools", () => {
    expect(SKILLS.holyjudgment.exclusive).toBe(true);
    expect(shrineSkillPool("priest", SKILLS).map(s => s.id)).not.toContain("holyjudgment");
    expect(
      shrineSkillPool("priest", SKILLS, { bonus: true }).map(s => s.id)
    ).not.toContain("holyjudgment");
  });

  it("is never drawn from the black-market blind box", () => {
    const swordsman = createPlayer("swordsman", [makeSkill("slash", diceResult(2, 4))]);
    for (let i = 0; i < 40; i += 1)
      expect(blindBoxSkill(swordsman, () => i / 40).id).not.toBe("holyjudgment");
  });

  it("counts as the holy material for light fusions", () => {
    const holy = sanctifyPriest(
      createPlayer("priest", [
        makeSkill("slash", diceResult(2, 4)),
        makeSkill("fireball", diceResult(2, 4)),
      ]),
      diceResult(2, 4)
    );
    const ids = getAvailableFusions(holy).map(f => f.id);
    expect(ids).toContain("templecross");
    expect(ids).toContain("chaoscannon");
  });
});
