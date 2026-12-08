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
      "王座廳的『孝順』御姐公主",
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
  it("has nine events with exactly two choices each", () => {
    expect(ROAD_EVENTS.map(e => e.id)).toEqual([
      "diary",
      "goblins",
      "pigeon",
      "vending",
      "kingWatch",
      "sunglasses",
      "cardsharp",
      "slimeCombo",
      "pigeonExpress",
    ]);
    for (const event of ROAD_EVENTS) expect(event.choices).toHaveLength(2);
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
    expect(pickRoadEvent(["bogus"], fixed(0)).event.id).toBe("diary");
  });
});

describe("road event choices", () => {
  it("diary/study heals 20 and adds +1 to one die of a random skill", () => {
    const player = swordsman({ hp: 50 });
    const out = applyRoadEventChoice(player, "diary", "study", { rng: fixed(0) });
    expect(out.player.hp).toBe(50 + R.diaryHeal);
    expect(out.upgradedSkillId).toBe("slash");
    expect(out.player.skills[0].dice).toEqual([3, 3]);
    expect(out.player.skills[0].anomaly).toBe("doublecast");
    expect(player.skills[0].dice).toEqual([2, 3]); // input untouched
    expect(player.hp).toBe(50);
  });

  it("diary/blinded costs 5 HP (never below 1) and queues +25% attack for the next battle", () => {
    const out = applyRoadEventChoice(swordsman({ hp: 3 }), "diary", "blinded");
    expect(out.player.hp).toBe(1);
    expect(out.player.pendingBattleBuffs).toEqual({ attackBonus: R.angerAttackBonus });
  });

  it("goblins/courier heals 30% of max HP; goblins/steal heals 15 and queues invulnerability", () => {
    const courier = applyRoadEventChoice(swordsman({ hp: 10 }), "goblins", "courier");
    expect(courier.player.hp).toBe(10 + Math.round(120 * R.potionMaxHpRatio));
    const steal = applyRoadEventChoice(swordsman({ hp: 118 }), "goblins", "steal");
    expect(steal.player.hp).toBe(120);
    expect(steal.player.pendingBattleBuffs).toEqual({ invulnerableTurns: 1 });
  });

  it("pigeon/reply queues a 12-point shield; pigeon/pray upgrades only on a total of 8+", () => {
    const reply = applyRoadEventChoice(swordsman(), "pigeon", "reply");
    expect(reply.player.pendingBattleBuffs).toEqual({ shield: R.replyShield });

    const miss = applyRoadEventChoice(swordsman(), "pigeon", "pray", {
      roll: rollOf(3, 4),
    });
    expect(miss.roll.total).toBe(7);
    expect(miss.upgradedSkillId).toBeUndefined();
    expect(miss.player.skills.every(s => s.quality !== "strong")).toBe(true);

    const hit = applyRoadEventChoice(swordsman(), "pigeon", "pray", {
      roll: rollOf(4, 4),
      rng: fixed(0.99),
    });
    expect(hit.roll.total).toBe(8);
    expect(hit.upgradedSkillId).toBe("guard");
    expect(hit.player.skills[1].quality).toBe("strong");
    expect(hit.player.skills[1].multiplier).toBe(1.5);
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
