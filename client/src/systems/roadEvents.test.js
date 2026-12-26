import { describe, expect, it } from "vitest";
import { ROAD_EVENTS } from "../data/roadEvents.js";
import { CLASS_QUIPS, PROLOGUE_ACTS } from "../data/story.js";
import { diceResult } from "./diceEngine.js";
import { createCombat, createPlayer, makeSkill, useSkill } from "./combatEngine.js";
import {
  applyRoadEventChoice,
  roadChoiceAvailability,
} from "./roadEventEngine.js";

const fixed = value => () => value;
const rollOf = (a, b) => () => diceResult(a, b);

function swordsman(overrides = {}) {
  const player = createPlayer("swordsman", [
    makeSkill("slash", diceResult(2, 3)),
    makeSkill("guard", diceResult(4, 4)),
  ]);
  return { ...player, ...overrides };
}

describe("prologue and class quips", () => {
  it("has three acts in order with the required beats", () => {
    expect(PROLOGUE_ACTS.map(a => a.title)).toEqual([
      "月黑風高的王宮寢室",
      "王座廳的『兄妹情深』御姐公主莉莉絲",
      "世界機率的惡意與冒險者集結",
    ]);
    const text = JSON.stringify(PROLOGUE_ACTS);
    expect(text).toContain("公主抱");
    expect(text).toContain("///");
    expect(text).toContain("拍!!");
    expect(text).toContain("王位自願放棄暨繼承權移交切結書");
    expect(text).toContain("0~6");
    for (const act of PROLOGUE_ACTS) expect(act.panels.length).toBeGreaterThan(0);
  });

  it("gives all four classes a mood-tagged quip", () => {
    expect(Object.keys(CLASS_QUIPS).sort()).toEqual([
      "assassin",
      "mage",
      "priest",
      "swordsman",
    ]);
    expect(CLASS_QUIPS.swordsman.mood).toBe("💢");
    expect(CLASS_QUIPS.mage.mood).toBe("💧");
    expect(CLASS_QUIPS.priest.mood).toBe("✨");
    expect(CLASS_QUIPS.assassin.mood).toBe("💦");
  });
});

describe("road event pool", () => {
  it("has the v7 pool: 36 side quests + 3 weddings, two or three choices each", () => {
    expect(ROAD_EVENTS).toHaveLength(39);
    expect(new Set(ROAD_EVENTS.map(e => e.id)).size).toBe(39);
    expect(new Set(ROAD_EVENTS.map(e => e.code)).size).toBe(39);
    expect(ROAD_EVENTS.filter(e => e.wedding).map(e => e.wedding)).toEqual([1, 2, 3]);
    for (const event of ROAD_EVENTS) {
      expect(event.choices.length).toBeGreaterThanOrEqual(2);
      expect(event.chapters.length).toBeGreaterThan(0);
    }
  });

  it("every choice of every event resolves without leaving the player broken", () => {
    for (const event of ROAD_EVENTS)
      for (const choice of event.choices)
        for (const roll of [rollOf(0, 1), rollOf(6, 5)])
          for (const luck of [0, 0.99]) {
            const player = swordsman({ hp: 60, items: { loveBook: 1 } });
            const out = applyRoadEventChoice(player, event.id, choice.id, { gold: 200, rng: fixed(luck), roll, heroName: "骰子絕緣體" });
            const at = `${event.id}/${choice.id}`;
            expect(out.message, at).toBeTruthy();
            expect(out.message, at).not.toMatch(/\{hero\}|undefined|NaN/);
            expect(out.player.hp, at).toBeGreaterThan(0);
            expect(out.player.hp, at).toBeLessThanOrEqual(out.player.maxHp);
          }
  });
});

describe("road event choices", () => {
  it("dice checks pick the pass or fail outcome and report the check", () => {
    const pass = applyRoadEventChoice(swordsman(), "witchPot", "a", { roll: rollOf(3, 3) });
    expect(pass.player.maxHp).toBe(swordsman().maxHp + 20);
    expect(pass.check).toEqual({ target: 6 });
    const fail = applyRoadEventChoice(swordsman(), "witchPot", "a", { roll: rollOf(1, 2) });
    expect(fail.player.pendingBattleBuffs.croak).toBe(1);
  });

  it("SQ-20 needs 25 gold, then queues three great rolls and the cheerleader", () => {
    expect(roadChoiceAvailability(swordsman(), "bobaGoddess", "a", 24).ok).toBe(false);
    const treat = applyRoadEventChoice(swordsman(), "bobaGoddess", "a", { gold: 50 });
    expect(treat.goldDelta).toBe(-25);
    expect(treat.achievements).toContain("bobaBribe");
    expect(treat.player.romance.cheerleader).toBe(true);
  });

  it("fills the adventurer's name into the message", () => {
    const out = applyRoadEventChoice(swordsman(), "staffTrip", "a", { heroName: "骰子絕緣體" });
    expect(out.message).toContain("骰子絕緣體");
    expect(out.message).not.toContain("{hero}");
  });

  it("kicking the vending machine is a coin flip", () => {
    expect(applyRoadEventChoice(swordsman(), "vending", "b", { rng: fixed(0) }).goldDelta).toBe(25);
    expect(applyRoadEventChoice(swordsman(), "vending", "b", { rng: fixed(0.9) }).player.hp).toBe(swordsman().maxHp - 15);
  });
});

describe("road event buffs in the next battle", () => {
  it("applies attack, shield and invulnerability once, then clears them", () => {
    const player = {
      ...swordsman(),
      pendingBattleBuffs: { attackBonus: 0.25, shield: 12, invulnerableTurns: 1 },
    };
    const combat = createCombat(player, 1);
    expect(combat.player.battleAttackBonus).toBeCloseTo(0.25);
    expect(combat.player.shield).toBe(12);
    expect(combat.player.statuses.invulnerable).toBe(1);
    expect(combat.player.pendingBattleBuffs).toBeUndefined();
    expect(combat.log.join("")).toContain("無敵護盾");
    // Buffs are spent: the following battle starts clean.
    const after = createCombat(combat.player, 3);
    expect(after.player.shield).toBe(0);
    expect(after.player.battleAttackBonus).toBe(0);
  });

  it("invulnerability blocks the first enemy turn completely, then wears off", () => {
    const player = {
      ...swordsman(),
      pendingBattleBuffs: { invulnerableTurns: 1 },
    };
    const start = createCombat(player, 7); // elite, attack 11
    const hp = start.player.hp;
    const first = useSkill(start, "guard");
    expect(first.player.hp).toBe(hp);
    expect(first.player.statuses.invulnerable).toBeUndefined();
    const second = useSkill(first, "basic", first.enemies[0].id);
    expect(second.player.hp + second.player.shield).toBeLessThan(
      hp + first.player.shield
    );
  });
});
