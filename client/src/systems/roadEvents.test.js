import { describe, expect, it } from "vitest";
import { ROAD_EVENTS, ROAD_EVENT_RULES as R } from "../data/roadEvents.js";
import { CLASS_QUIPS, PROLOGUE_ACTS } from "../data/story.js";
import { diceResult } from "./diceEngine.js";
import { createCombat, createPlayer, makeSkill, useSkill } from "./combatEngine.js";
import {
  applyRoadEventChoice,
  pickRoadEvent,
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
      "王座廳的『孝順』御姐公主莉莉絲",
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

describe("road event draw", () => {
  it("has the v1.0 20-event pool with exactly two choices each", () => {
    expect(ROAD_EVENTS).toHaveLength(20);
    expect(new Set(ROAD_EVENTS.map(e => e.id)).size).toBe(20);
    for (const id of ["kingWatch", "sunglasses", "cardsharp", "slimeCombo", "pigeonExpress", "vending", "herald", "bobaGoddess"])
      expect(ROAD_EVENTS.map(e => e.id)).toContain(id);
    for (const event of ROAD_EVENTS) {
      expect(event.choices).toHaveLength(2);
      expect(event.chapters.length).toBeGreaterThan(0);
    }
  });

  it("never repeats until every event has appeared, then restarts without an immediate repeat", () => {
    const count = ROAD_EVENTS.length;
    let seen = [];
    const order = [];
    for (let i = 0; i < count; i += 1) {
      const next = pickRoadEvent(seen, Math.random);
      order.push(next.event.id);
      seen = next.seen;
    }
    expect(new Set(order).size).toBe(count);
    for (let trial = 0; trial < 50; trial += 1) {
      const next = pickRoadEvent(seen, Math.random);
      expect(next.event.id).not.toBe(order[count - 1]);
      expect(next.seen).toEqual([next.event.id]);
    }
    // Unknown ids in a stored cycle are ignored.
    expect(pickRoadEvent(["bogus"], fixed(0)).event.id).toBe(ROAD_EVENTS[0].id);
  });
});

describe("road event choices", () => {
  it("side quests resolve their declarative outcome (gold, heal, shield)", () => {
    const calc = applyRoadEventChoice(swordsman({ hp: 50 }), "witchPot", "calc");
    expect(calc.player.hp).toBe(60);
    expect(calc.player.pendingBattleBuffs).toEqual({ shield: 12 });
    const trip = applyRoadEventChoice(swordsman(), "staffTrip", "guide");
    expect(trip.goldDelta).toBe(30);
  });

  it("dice checks pick the pass or fail outcome and report the check", () => {
    const pass = applyRoadEventChoice(swordsman({ hp: 50 }), "witchPot", "drink", { roll: rollOf(3, 3) });
    expect(pass.player.hp).toBe(80);
    expect(pass.check).toEqual({ target: 6 });
    const fail = applyRoadEventChoice(swordsman({ hp: 5 }), "witchPot", "drink", { roll: rollOf(1, 2) });
    expect(fail.player.hp).toBe(1); // never below 1
  });

  it("paid choices need the gold and subtract the cost", () => {
    expect(roadChoiceAvailability(swordsman(), "bobaGoddess", "bribe", 10).ok).toBe(false);
    const bribe = applyRoadEventChoice(swordsman(), "bobaGoddess", "bribe", { gold: 50 });
    expect(bribe.goldDelta).toBe(-15);
    expect(bribe.achievements).toContain("bobaBribe");
    expect(bribe.player.pendingBattleBuffs.empowerFirst).toBe(1);
  });

  it("fills the adventurer's name into the message", () => {
    const out = applyRoadEventChoice(swordsman(), "runawayPillow", "return", { heroName: "骰子絕緣體" });
    expect(out.message).toContain("骰子絕緣體");
    expect(out.message).not.toContain("{hero}");
  });

  it("vending/smack costs 10 HP and adds another class's skill, or asks to replace when full", () => {
    const out = applyRoadEventChoice(swordsman({ hp: 40 }), "vending", "smack", {
      rng: fixed(0),
      roll: rollOf(6, 6),
    });
    expect(out.player.hp).toBe(30);
    expect(out.newSkill.id).not.toMatch(/slash|guard|whirlwind|resolve/);
    expect(out.player.skills).toHaveLength(3);
    expect(out.player.skills[2].anomaly).toBe("divine");
    expect(out.needsReplace).toBe(false);

    const full = swordsman({
      skills: ["slash", "guard", "whirlwind", "resolve"].map(id =>
        makeSkill(id, diceResult(3, 4))
      ),
    });
    const crowded = applyRoadEventChoice(full, "vending", "smack", {
      roll: rollOf(1, 2),
    });
    expect(crowded.needsReplace).toBe(true);
    expect(crowded.player.skills).toHaveLength(4);
    expect(crowded.newSkill).toBeTruthy();
  });

  it("vending/smack is unavailable at 10 HP or less; vending/bow heals 10", () => {
    const low = swordsman({ hp: 10 });
    expect(roadChoiceAvailability(low, "vending", "smack").ok).toBe(false);
    const refused = applyRoadEventChoice(low, "vending", "smack");
    expect(refused.disabled).toBe(true);
    expect(refused.player.hp).toBe(10);
    expect(applyRoadEventChoice(low, "vending", "bow").player.hp).toBe(20);
  });

  it("says HP is full instead of 'heals 0 HP' when nothing was healed", () => {
    const out = applyRoadEventChoice(swordsman(), "vending", "bow");
    expect(out.player.hp).toBe(120);
    expect(out.message).toContain("HP 已滿");
    expect(out.message).not.toContain("回復 0 HP");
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
