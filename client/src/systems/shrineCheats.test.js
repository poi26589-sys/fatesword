import { describe, expect, it } from "vitest";
import { diceResult } from "./diceEngine.js";
import {
  applyShrineCheat,
  assassinSwapSource,
  BLOOD_CHEAT,
  bloodCheatAvailability,
  rollLoadedDice,
} from "./shrineCheats.js";

const roll = (a, b, extra = {}) => ({ ...diceResult(a, b), ...extra });
const rolls = (...pairs) => pairs.map(([a, b]) => roll(a, b));

function fixedRandom(...values) {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

describe("shrine cheats", () => {
  it("uses the swordsman's 30% edge and closes only below the edge", () => {
    const broken = applyShrineCheat(
      { classId: "swordsman", rolls: rolls([2, 4]) },
      fixedRandom(0.299999)
    );
    expect(broken.used).toBe(true);
    expect(broken.broken).toBe(true);
    expect(broken.closed).toBe(true);
    expect(broken.rolls[0].dice).toEqual([2, 4]);

    const rerolled = applyShrineCheat(
      { classId: "swordsman", rolls: rolls([2, 4]) },
      fixedRandom(0.3, 0, 6 / 7)
    );
    expect(rerolled.used).toBe(true);
    expect(rerolled.broken).toBeUndefined();
    expect(rerolled.modifiedIndex).toBe(0);
    expect(rerolled.rolls[0].dice).toEqual([6, 4]);
  });

  it("enforces one quota without mutating the existing history", () => {
    const history = rolls([1, 2]);
    const result = applyShrineCheat(
      { classId: "priest", rolls: history, used: true },
      () => 0
    );
    expect(result.disabled).toBe(true);
    expect(result.used).toBe(false);
    expect(result.rolls).toEqual(history);
    expect(history[0].dice).toEqual([1, 2]);
  });

  it("lets a mage make a real one-face +1/-1 and prefers a pair", () => {
    const plus = applyShrineCheat(
      { classId: "mage", rolls: rolls([2, 3]), option: { delta: 1 }, hp: 20 },
      () => 0
    );
    expect(plus.used).toBe(true);
    expect(plus.hpCost).toBe(10);
    expect(plus.rolls[0].dice).toEqual([3, 3]);
    expect(plus.rolls[0].anomaly).toBe("doublecast");

    const minus = applyShrineCheat(
      { classId: "mage", rolls: rolls([3, 3]), option: { delta: -1 }, hp: 20 },
      () => 0
    );
    expect(minus.rolls[0].dice).toEqual([2, 3]);
    expect(minus.rolls[0].anomaly).toBeNull();
  });

  it("disables mage at 0/12 or below 10 HP, and closes after paying final 10 HP", () => {
    const zero = applyShrineCheat({
      classId: "mage",
      rolls: rolls([0, 0]),
      option: { delta: -1 },
      hp: 20,
    });
    expect(zero.disabled).toBe(true);
    expect(zero.used).toBe(false);

    const twelve = applyShrineCheat({
      classId: "mage",
      rolls: rolls([6, 6]),
      option: { delta: 1 },
      hp: 20,
    });
    expect(twelve.disabled).toBe(true);

    const lowHp = applyShrineCheat({
      classId: "mage",
      rolls: rolls([2, 3]),
      option: { delta: 1 },
      hp: 9,
    });
    expect(lowHp.disabled).toBe(true);
    expect(lowHp.hpCost).toBeUndefined();

    const death = applyShrineCheat({
      classId: "mage",
      rolls: rolls([2, 3]),
      option: { delta: 1 },
      hp: 10,
    });
    expect(death.used).toBe(true);
    expect(death.hpCost).toBe(10);
    expect(death.closed).toBe(true);
  });

  it("raises the smaller priest die and keeps the rebuilt anomaly metadata", () => {
    const result = applyShrineCheat({
      classId: "priest",
      rolls: rolls([2, 5]),
    });
    expect(result.used).toBe(true);
    expect(result.rolls[0].dice).toEqual([6, 5]);
    expect(result.rolls[0].anomaly).toBeNull();

    const equal = applyShrineCheat({
      classId: "priest",
      rolls: rolls([6, 6]),
    });
    expect(equal.rolls[0]).toEqual(diceResult(6, 6));
  });

  it("loads evil priest dice independently at 0 or 6 and overrides developer force", () => {
    const applied = applyShrineCheat({
      classId: "priest",
      evil: true,
      rolls: [],
    });
    expect(applied.used).toBe(true);
    expect(applied.loadedNext).toBe(true);
    expect(applied.rolls).toEqual([]);

    const loaded = rollLoadedDice(fixedRandom(0.1, 0.9));
    expect(loaded.dice).toEqual([0, 6]);
    expect(loaded.anomaly).toBeNull();
  });

  it("does not spend the evil quota when the next throw would be the kick", () => {
    const result = applyShrineCheat({
      classId: "priest",
      evil: true,
      rolls: Array.from({ length: 10 }, () => roll(1, 2)),
    });
    expect(result.disabled).toBe(true);
    expect(result.used).toBe(false);
    expect(result.message).toContain("第 11 次");
  });

  it("assassin rolling phase copies throw #1 onto the newest throw", () => {
    const history = rolls([6, 6], [2, 5], [1, 0]);
    const copied = applyShrineCheat({ classId: "assassin", rolls: history });
    expect(copied.used).toBe(true);
    expect(copied.modifiedIndex).toBe(2);
    expect(copied.sourceIndex).toBe(0);
    expect(copied.rolls).toHaveLength(3);
    expect(copied.rolls[2]).toEqual(diceResult(6, 6));
    expect(copied.rolls[2].anomaly).toBe("divine");
    expect(copied.rolls[1].dice).toEqual([2, 5]);
    // input history is never mutated
    expect(history[2].dice).toEqual([1, 0]);
  });

  it("assassin rolling phase refuses without a second throw or when faces already match", () => {
    const none = applyShrineCheat({ classId: "assassin", rolls: [] });
    expect(none.disabled).toBe(true);
    expect(none.used).toBe(false);

    const onlyFirst = applyShrineCheat({ classId: "assassin", rolls: rolls([3, 4]) });
    expect(onlyFirst.disabled).toBe(true);
    expect(onlyFirst.used).toBe(false);
    expect(onlyFirst.message).toContain("第 1 次");

    const same = applyShrineCheat({
      classId: "assassin",
      rolls: rolls([3, 4], [1, 1], [4, 3]),
    });
    expect(same.disabled).toBe(true);
    expect(same.used).toBe(false);
  });

  it("assassin settlement swaps throw #1 into the chosen candidate slot", () => {
    // Candidates are roll #2, #5, #7 (zero-based 1, 4, 6); #1 is not among them.
    const history = rolls([5, 5], [1, 2], [3, 3], [2, 2], [4, 1], [6, 0], [0, 1]);
    const result = applyShrineCheat({
      classId: "assassin",
      rolls: history,
      option: { candidates: [1, 4, 6], targetIndex: 4 },
    });
    expect(result.used).toBe(true);
    expect(result.sourceIndex).toBe(0);
    expect(result.modifiedIndex).toBe(4);
    expect(result.rolls[4]).toEqual(diceResult(5, 5));
    expect(result.rolls).toHaveLength(7);
  });

  it("assassin settlement uses the highest throw when #1 is already a candidate", () => {
    // Candidates #1, #3, #6; history highest total is #4 (6+5 = 11).
    const history = rolls([1, 2], [2, 2], [3, 3], [6, 5], [0, 0], [2, 1]);
    expect(assassinSwapSource(history, [0, 2, 5])).toBe(3);
    const result = applyShrineCheat({
      classId: "assassin",
      rolls: history,
      option: { candidates: [0, 2, 5], targetIndex: 0 },
    });
    expect(result.used).toBe(true);
    expect(result.sourceIndex).toBe(3);
    expect(result.modifiedIndex).toBe(0);
    expect(result.rolls[0]).toEqual(diceResult(6, 5));
    expect(result.message).toContain("歷史最高");
  });

  it("assassin settlement prefers a non-candidate on ties and is used at most once", () => {
    // #2 (in candidates) and #4 (not) both total 9: pick #4.
    const history = rolls([1, 1], [4, 5], [0, 2], [3, 6]);
    expect(assassinSwapSource(history, [0, 1, 2])).toBe(3);
    // #1 not a candidate: always copy #1 even if it is low.
    expect(assassinSwapSource(history, [1, 2, 3])).toBe(0);

    const spent = applyShrineCheat({
      classId: "assassin",
      rolls: history,
      option: { candidates: [1, 2, 3], targetIndex: 1 },
      used: true,
    });
    expect(spent.disabled).toBe(true);
    expect(spent.used).toBe(false);
  });

  it("assassin settlement only targets drawn candidates and skips no-op swaps", () => {
    const history = rolls([2, 3], [1, 1], [3, 2], [6, 6]);
    const outside = applyShrineCheat({
      classId: "assassin",
      rolls: history,
      option: { candidates: [1, 2, 3], targetIndex: 0 },
    });
    expect(outside.disabled).toBe(true);
    expect(outside.used).toBe(false);
    expect(outside.message).toContain("候選");

    // #3 holds 3+2, the same faces as #1 (2+3): nothing would change.
    const noop = applyShrineCheat({
      classId: "assassin",
      rolls: history,
      option: { candidates: [1, 2, 3], targetIndex: 2 },
    });
    expect(noop.disabled).toBe(true);
    expect(noop.used).toBe(false);
  });
});

describe("血祭灌鉛 blood cheat", () => {
  const blood = (input, rng) => applyShrineCheat({ classId: "swordsman", mode: "blood", ...input }, rng);

  it("HP > 10: costs exactly 10 HP and forces 11 or a divine 12 on the chosen roll", () => {
    expect(BLOOD_CHEAT.hpCost).toBe(10);
    const history = rolls([1, 2], [3, 3]);
    const snapshot = JSON.stringify(history);

    const divine = blood({ rolls: history, currentIndex: 0, hp: 106 }, fixedRandom(0));
    expect(divine.used).toBe(true);
    expect(divine.blood).toBe(true);
    expect(divine.hpCost).toBe(10);
    expect(divine.modifiedIndex).toBe(0);
    expect(divine.rolls[0].dice).toEqual([6, 6]);
    expect(divine.rolls[0].total).toBe(12);
    expect(divine.rolls[0].anomaly).toBe("divine");
    expect(divine.rolls[0].quality).toBe("strong");
    expect(divine.rolls[1]).toEqual(history[1]);

    const eleven = blood({ rolls: history, currentIndex: 1, hp: 11 }, fixedRandom(0.9, 0.2));
    expect(eleven.used).toBe(true);
    expect(eleven.hpCost).toBe(10);
    expect(eleven.rolls[1].total).toBe(11);
    expect([...eleven.rolls[1].dice].sort()).toEqual([5, 6]);
    expect(eleven.rolls[1].anomaly).not.toBe("divine");
    expect(eleven.rolls[1].quality).toBe("strong");

    expect(JSON.stringify(history)).toBe(snapshot); // never mutates input
  });

  it("result is always 11 or 12 across the whole rng range", () => {
    for (let i = 0; i < 50; i += 1) {
      const r = i / 50;
      const result = blood({ rolls: rolls([0, 1]), hp: 50 }, fixedRandom(r, 1 - r));
      expect([11, 12]).toContain(result.rolls[0].total);
      if (result.rolls[0].total === 12) expect(result.rolls[0].dice).toEqual([6, 6]);
    }
  });

  it("HP ≤ 10: refuses, costs nothing, and can never kill the player", () => {
    for (const hp of [10, 5, 1, 0, -3, Number.NaN, undefined]) {
      const result = blood({ rolls: rolls([2, 2]), hp }, fixedRandom(0));
      expect(result.disabled).toBe(true);
      expect(result.used).toBe(false);
      expect(result.hpCost ?? 0).toBe(0);
      expect(result.rolls[0].dice).toEqual([2, 2]);
      expect(result.message).toContain("血量不足以獻祭");
    }
    expect(bloodCheatAvailability({ rolls: rolls([2, 2]), hp: 10 }).ok).toBe(false);
    expect(bloodCheatAvailability({ rolls: rolls([2, 2]), hp: 11 }).ok).toBe(true);
  });

  it("does not waste blood on a roll that is already strong", () => {
    const result = blood({ rolls: rolls([6, 5]), hp: 80 }, fixedRandom(0));
    expect(result.disabled).toBe(true);
    expect(result.used).toBe(false);
    expect(result.hpCost ?? 0).toBe(0);
  });

  it("only one cheat per altar visit, whichever option was picked first", () => {
    // Blood first → both blood and class cheat are locked.
    const first = blood({ rolls: rolls([2, 3]), hp: 50 }, fixedRandom(0));
    expect(first.used).toBe(true);
    const bloodAgain = blood({ rolls: first.rolls, hp: 40, used: true }, fixedRandom(0));
    const classAfter = applyShrineCheat(
      { classId: "swordsman", rolls: first.rolls, used: true },
      fixedRandom(0.9, 0, 0)
    );
    for (const locked of [bloodAgain, classAfter]) {
      expect(locked.disabled).toBe(true);
      expect(locked.used).toBe(false); // no second use is consumed
      expect(locked.hpCost ?? 0).toBe(0);
      expect(locked.rolls).toEqual(first.rolls);
      expect(locked.message).toContain("1 / 1");
    }

    // Class cheat first → blood is locked and HP is untouched.
    const classFirst = applyShrineCheat(
      { classId: "swordsman", rolls: rolls([2, 4]) },
      fixedRandom(0.3, 0, 6 / 7)
    );
    expect(classFirst.used).toBe(true);
    const bloodAfter = blood({ rolls: classFirst.rolls, hp: 90, used: true }, fixedRandom(0));
    expect(bloodAfter.disabled).toBe(true);
    expect(bloodAfter.hpCost ?? 0).toBe(0);
    expect(bloodCheatAvailability({ rolls: classFirst.rolls, hp: 90, used: true }).ok).toBe(false);
  });
});
