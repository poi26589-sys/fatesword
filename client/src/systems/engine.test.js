import { describe, expect, it, vi } from "vitest";
import {
  QUALITY_RANK,
  ensureStarterRoll,
  liftRoll,
  liftWeakCandidates,
} from "./diceEngine.js";
import {
  FLOOR_LINE,
  GROWTH_FLOOR,
  learnInto,
  stackSkill,
  stackStat,
  stackValue,
  upgradeSkill,
} from "./skillStacking.js";
import { applyRoadEventChoice } from "./roadEventEngine.js";
import { CLASSES, FUSIONS, SKILLS } from "../data/skills.js";
import {
  anomalyFor,
  diceResult,
  drawSettlementCandidates,
  qualityFor,
  rollDice,
} from "./diceEngine.js";
import {
  corruptPriest,
  createCombat,
  createPlayer,
  getAvailableFusions,
  makeSkill,
  resetForBattle,
  useSkill,
} from "./combatEngine.js";

const rolled = (id, dice = [2, 4], permanentMultiplier) => ({
  id,
  ...diceResult(dice[0], dice[1]),
  ...(permanentMultiplier == null ? {} : { permanentMultiplier }),
});

const playerWith = (classId, ids, dice = [2, 4]) =>
  createPlayer(
    classId,
    ids.map(id => rolled(id, dice))
  );

describe("dice engine", () => {
  it("maps every quality boundary and developer forced values", () => {
    expect(qualityFor(0)).toBe("weak");
    expect(qualityFor(5)).toBe("weak");
    expect(qualityFor(6)).toBe("normal");
    expect(qualityFor(10)).toBe("normal");
    expect(qualityFor(11)).toBe("strong");
    expect(qualityFor(12)).toBe("strong");
    expect(rollDice(0)).toEqual({
      dice: [0, 0],
      total: 0,
      quality: "weak",
      multiplier: 0.7,
      anomaly: "egg",
    });
    expect(rollDice(6)).toEqual({
      dice: [3, 3],
      total: 6,
      quality: "normal",
      multiplier: 1,
      anomaly: "doublecast",
    });
    expect(rollDice(12)).toEqual({
      dice: [6, 6],
      total: 12,
      quality: "strong",
      multiplier: 1.5,
      anomaly: "divine",
    });
    expect(anomalyFor([0, 0])).toBe("egg");
    expect(anomalyFor([3, 3])).toBe("doublecast");
    expect(anomalyFor([6, 6])).toBe("divine");
    expect(anomalyFor([2, 4])).toBeNull();
  });

  it("offers every existing altar result when stopping within 1–3 rolls", () => {
    const never = () => {
      throw new Error("1–3 rolls must not consume randomness");
    };
    expect(drawSettlementCandidates(0, never)).toEqual([]);
    expect(drawSettlementCandidates(1, never)).toEqual([1]);
    expect(drawSettlementCandidates(2, never)).toEqual([1, 2]);
    expect(drawSettlementCandidates(3, never)).toEqual([1, 2, 3]);
  });

  it("draws 3 distinct existing results, keeping their roll numbers, for 4–10 rolls", () => {
    for (let count = 4; count <= 10; count += 1) {
      for (let trial = 0; trial < 200; trial += 1) {
        const drawn = drawSettlementCandidates(count);
        expect(drawn).toHaveLength(3);
        expect(new Set(drawn).size).toBe(3);
        expect(drawn).toEqual([...drawn].sort((a, b) => a - b));
        for (const n of drawn) {
          expect(Number.isInteger(n)).toBe(true);
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(count);
        }
      }
    }
    // Deterministic with an injected rng (partial Fisher–Yates): rng 0 keeps the
    // head of the pool; rng ≈ 1 keeps swapping with the tail → #10, #1, #2.
    expect(drawSettlementCandidates(10, () => 0)).toEqual([1, 2, 3]);
    expect(drawSettlementCandidates(10, () => 0.999)).toEqual([1, 2, 10]);
    // More than ten is treated as ten; the eleventh throw is a kick, not a draw.
    expect(Math.max(...drawSettlementCandidates(99, () => 0.999))).toBe(10);
  });

  it("can draw any roll number, not only the old 2/4/6 or 3/6/9 windows", () => {
    const seen = new Set();
    for (let trial = 0; trial < 2000; trial += 1) {
      drawSettlementCandidates(10).forEach(n => seen.add(n));
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe("combat engine", () => {
  it("exports the four classes, all 19 regular/dark/holy skills, and six fusions", () => {
    expect(CLASSES).toHaveLength(4);
    expect(Object.keys(SKILLS)).toHaveLength(19);
    expect(FUSIONS).toHaveLength(6);
  });

  it("keeps player actions immutable and immediately runs an enemy phase", () => {
    const player = playerWith("swordsman", ["slash", "guard"]);
    const state = createCombat(player, 1);
    const after = useSkill(state, "slash", state.enemies[0].id, null);

    expect(state.enemies[0].hp).toBe(state.enemies[0].maxHp);
    expect(after.turn).toBe(2);
    expect(after.log.every(line => typeof line === "string")).toBe(true);
    expect(after.enemies[0].hp).toBeLessThan(state.enemies[0].hp);
  });

  it("requires another skill action before a cooldown-one skill reaches zero", () => {
    const player = playerWith("swordsman", ["slash", "guard"]);
    let state = createCombat(player, 1);
    state = useSkill(state, "guard", undefined, null);
    const guard = state.player.skills.find(entry => entry.id === "guard");
    expect(guard.cooldownLeft).toBe(1);

    const blocked = useSkill(state, "guard", undefined, null);
    expect(
      blocked.player.skills.find(entry => entry.id === "guard").cooldownLeft
    ).toBe(1);
    expect(blocked.turn).toBe(2);

    const nextTurn = useSkill(blocked, "slash", blocked.enemies[0].id, null);
    expect(
      nextTurn.player.skills.find(entry => entry.id === "guard").cooldownLeft
    ).toBe(0);
    expect(nextTurn.turn).toBe(3);
  });

  it("applies burn at the start of the enemy phase and honours permanent damage only", () => {
    const player = playerWith("mage", ["fireball", "heal"]);
    player.skills[0].permanentMultiplier = 2;
    const state = createCombat(player, 1);
    const after = useSkill(state, "fireball", state.enemies[0].id, null);
    const enemy = after.enemies[0];

    expect(enemy.statuses.burn).toBeTruthy();
    expect(enemy.statuses.burn.remaining).toBe(1);
    expect(enemy.statuses.burn.damage).toBeCloseTo(3);
    expect(
      after.player.skills.find(entry => entry.id === "fireball")
        .permanentMultiplier
    ).toBe(2);
  });

  it("does not let a permanent damage mark inflate healing or shielding", () => {
    const player = playerWith("priest", ["heal", "sanctuary"]);
    player.skills[0].permanentMultiplier = 2;
    player.skills[1].permanentMultiplier = 2;
    player.hp = 50;
    let state = createCombat(player, 1);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    state = useSkill(state, "heal", undefined, null);
    vi.restoreAllMocks();
    expect(state.player.hp).toBe(59);
    state.player.hp = 50;
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    state = useSkill(state, "sanctuary", undefined, null);
    vi.restoreAllMocks();
    expect(state.player.shield).toBe(6);
  });

  it("unlocks a fusion without adding it to the four-card skill bar", () => {
    const player = playerWith("swordsman", ["slash", "fireball"]);
    const available = getAvailableFusions(player);
    expect(available.some(fusion => fusion.id === "flameblade")).toBe(true);

    const state = createCombat(player, 1);
    const after = useSkill(state, "flameblade", state.enemies[0].id, null);
    expect(after.player.skills).toHaveLength(2);
    expect(after.fusionCooldowns.flameblade).toBe(3);
    expect(after.enemies[0].statuses.burn).toBeTruthy();
  });

  it("keeps the Temple mutation exception when the priest's holy material is locked", () => {
    const player = playerWith("priest", ["slash", "smite"]);
    const evil = corruptPriest(player, [
      diceResult(2, 4),
      diceResult(2, 4),
      diceResult(2, 4),
    ]);
    const temple = getAvailableFusions(evil).find(
      fusion => fusion.id === "fallenbloodyslash"
    );

    expect(evil.evil).toBe(true);
    expect(evil.attackBonus).toBe(0.3);
    expect(
      evil.skills.some(entry => entry.id === "smite" && entry.locked)
    ).toBe(true);
    expect(evil.skills.some(entry => entry.id === "shadowlash")).toBe(true);
    expect(temple?.baseId).toBe("templecross");

    const state = createCombat(evil, 1);
    const after = useSkill(
      state,
      "fallenbloodyslash",
      state.enemies[0].id,
      null
    );
    expect(after.fusionCooldowns.templecross).toBe(3);
  });

  it("lets a strong meteor skip charging and resetForBattle clears battle-only state", () => {
    const player = playerWith("mage", ["meteor", "magicshield"], [5, 6]);
    let state = createCombat(player, 1);
    state = useSkill(state, "meteor", state.enemies[0].id, null);
    expect(state.phase).toBe("won");

    const reset = resetForBattle({
      ...state.player,
      hp: 1,
      shield: 9,
      statuses: { burn: { remaining: 1 } },
      skills: state.player.skills.map(entry => ({ ...entry, cooldownLeft: 2 })),
    });
    expect(reset.hp).toBe(reset.maxHp);
    expect(reset.shield).toBe(0);
    expect(reset.statuses).toEqual({});
    expect(reset.skills.every(entry => entry.cooldownLeft === 0)).toBe(true);
  });
});

describe("confirmed edge behavior", () => {
  it("keeps a stored base-skill quality when forced is null", () => {
    const player = playerWith("swordsman", ["slash", "guard"]);
    const state = createCombat(player, 1);
    const after = useSkill(state, "slash", state.enemies[0].id, null);
    expect(after.log.some(line => line.includes("重劈斬 造成 12 點傷害"))).toBe(
      true
    );
  });

  it("uses fixed normal quality for a fusion when no force override is supplied", () => {
    const player = playerWith("swordsman", ["slash", "fireball"]);
    const state = createCombat(player, 1);
    const after = useSkill(state, "flameblade", state.enemies[0].id, undefined);
    expect(after.enemies[0].hp).toBe(15);
    expect(after.fusionCooldowns.flameblade).toBe(3);
  });

  it("drops a normal meteor before the next player's selected action", () => {
    const player = createPlayer("mage", [
      {
        id: "meteor",
        dice: [2, 4],
        total: 6,
        quality: "normal",
        multiplier: 1,
      },
      rolled("magicshield"),
    ]);
    let state = createCombat(player, 1);
    state = useSkill(state, "meteor", state.enemies[0].id, null);
    expect(state.player.statuses.meteorCharge).toBeTruthy();
    expect(state.enemies[0].hp).toBe(state.enemies[0].maxHp);

    state = useSkill(state, "magicshield", undefined, null);
    expect(state.player.statuses.meteorCharge).toBeUndefined();
    expect(state.enemies[0].hp).toBe(14);
    expect(
      state.log.some(line => line.includes("蓄力隕石落下，造成 28 點"))
    ).toBe(true);
  });

  it("marks phase won immediately when DOT or smoke counter kills the last enemy", () => {
    const dotPlayer = playerWith("mage", ["fireball", "heal"]);
    let dotState = createCombat(dotPlayer, 1);
    dotState.enemies[0].hp = 17;
    dotState = useSkill(dotState, "fireball", dotState.enemies[0].id, null);
    expect(dotState.phase).toBe("won");

    const counterPlayer = playerWith("assassin", ["smoke", "backstab"]);
    let counterState = createCombat(counterPlayer, 1);
    counterState.enemies[0].hp = 5;
    vi.spyOn(Math, "random").mockReturnValue(0);
    counterState = useSkill(counterState, "smoke", undefined, null);
    vi.restoreAllMocks();
    expect(counterState.phase).toBe("won");
  });
});

describe("reviewed lifecycle regressions", () => {
  it("keeps the strong guard next-turn attack bonus after reflecting", () => {
    let state = createCombat(
      playerWith("swordsman", ["guard", "slash"], [5, 6]),
      8
    );
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    state = useSkill(state, "guard", undefined, null);
    vi.restoreAllMocks();
    expect(state.player.statuses.guard.nextAttackBonus).toBe(6);
    expect(state.player.statuses.guard.reflect).toBeUndefined();
    const before = state.enemies[0].hp;
    state = useSkill(state, "basic", undefined, null);
    expect(before - state.enemies[0].hp).toBe(12);
    expect(state.player.statuses.guard).toBeUndefined();
  });
  it("expires guard bonus if the next turn uses a non-basic skill", () => {
    let state = createCombat(
      playerWith("swordsman", ["guard", "slash"], [5, 6]),
      8
    );
    state = useSkill(state, "guard", undefined, null);
    state = useSkill(state, "slash", undefined, null);
    expect(state.player.statuses.guard).toBeUndefined();
    const before = state.enemies[0].hp;
    state = useSkill(state, "basic", undefined, null);
    expect(before - state.enemies[0].hp).toBe(6);
  });
  it("does not stack resolve beyond the strongest applied battle buff", () => {
    let state = createCombat(
      playerWith("swordsman", ["resolve", "slash"], [5, 6]),
      8
    );
    state = useSkill(state, "resolve", undefined, null);
    state = useSkill(state, "basic", undefined, null);
    state = useSkill(state, "basic", undefined, null);
    state = useSkill(state, "resolve", undefined, null);
    expect(state.player.battleAttackBonus).toBeCloseTo(0.6);
    expect(state.player.attackBonus).toBe(0);
  });
  it("preserves full equipped cards during corruption and queues mandatory gifts", () => {
    const player = playerWith("priest", ["smite", "heal", "slash", "frost"]);
    const evil = corruptPriest(player, [diceResult(2, 4), diceResult(2, 4)]);
    expect(evil.skills.map(s => s.id)).toEqual([
      "smite",
      "heal",
      "slash",
      "frost",
    ]);
    expect(evil.skills[0].locked).toBe(true);
    expect(evil.skills[2].locked).toBe(false);
    expect(evil.pendingSkills.map(s => s.id)).toEqual(["shadowlash", "siphon"]);
    expect(evil.skills).toHaveLength(4);
    expect(player.evil).toBe(false);
  });
});

describe("v0.2 anomaly and copy regressions", () => {
  it("derives anomaly and all roll fields from actual dice, not a stale total", () => {
    const skill = makeSkill("slash", {
      dice: [6, 6],
      total: 1,
      quality: "weak",
      multiplier: 0.7,
      anomaly: null,
    });
    expect(skill.dice).toEqual([6, 6]);
    expect(skill.total).toBe(12);
    expect(skill.quality).toBe("strong");
    expect(skill.multiplier).toBe(1.5);
    expect(skill.anomaly).toBe("divine");
    expect(skill.id).toBe("slash");
  });

  it("turns 0-0 into one unbuffed shield-piercing egg hit and a one-turn stun", () => {
    const player = createPlayer("swordsman", [
      makeSkill("slash", rollDice(0)),
      makeSkill("guard", diceResult(2, 4)),
    ]);
    const state = createCombat(player, 1);
    state.enemies[0].shield = 20;
    const hpBefore = state.player.hp;
    vi.spyOn(Math, "random").mockReturnValue(0);
    const after = useSkill(state, "slash", state.enemies[0].id, null);
    vi.restoreAllMocks();

    expect(after.enemies[0].hp).toBe(after.enemies[0].maxHp - 1);
    expect(after.enemies[0].shield).toBe(20);
    expect(after.player.hp).toBe(hpBefore);
    expect(after.comicEvents).toEqual(["手滑大失敗!!"]);
    expect(after.log.some(line => line.includes("丟生雞蛋"))).toBe(true);
    expect(player.skills[0].id).toBe("slash");
    expect(player.skills[0].displayName).toBe("丟生雞蛋");
  });

  it("doublecasts utility cards, charges cooldown once, and advances one enemy phase", () => {
    const player = createPlayer("swordsman", [
      makeSkill("guard", rollDice(6)),
      makeSkill("slash", diceResult(2, 4)),
    ]);
    const state = createCombat(player, 1);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const after = useSkill(state, "guard", undefined, null);
    vi.restoreAllMocks();

    expect(after.player.shield).toBe(14);
    expect(
      after.player.skills.find(entry => entry.id === "guard").cooldownLeft
    ).toBe(1);
    expect(after.turn).toBe(2);
    expect(after.log.filter(line => line === "敵人回合開始。 ")).toHaveLength(
      1
    );
  });

  it("queues the second normal meteor strike instead of detonating it immediately", () => {
    const player = createPlayer("mage", [
      makeSkill("meteor", rollDice(6)),
      makeSkill("magicshield", diceResult(2, 4)),
    ]);
    let state = createCombat(player, 1);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    state = useSkill(state, "meteor", state.enemies[0].id, null);
    expect(state.player.statuses.meteorCharge).toBeTruthy();
    expect(state.player.statuses.pendingstrike2).toBe(true);
    expect(state.enemies[0].hp).toBe(state.enemies[0].maxHp);

    state = useSkill(state, "magicshield", undefined, null);
    vi.restoreAllMocks();
    expect(state.phase).toBe("won");
    expect(state.player.statuses.meteorCharge).toBeUndefined();
    expect(state.player.statuses.pendingstrike2).toBeUndefined();
    expect(state.log.some(line => line.includes("蓄力隕石落下兩次"))).toBe(
      true
    );
  });

  it("applies divine healing after cooldown assignment and then resets all cooldowns", () => {
    const player = createPlayer("swordsman", [
      makeSkill("slash", rollDice(12)),
      makeSkill("guard", diceResult(2, 4)),
    ]);
    player.hp = 100;
    let state = createCombat(player, 0);
    state.player.skills[1].cooldownLeft = 2;
    state.fusionCooldowns = { flameblade: 2 };
    state.player.fusionCooldowns = { flameblade: 2 };
    vi.spyOn(Math, "random").mockReturnValue(0);
    state = useSkill(state, "slash", state.enemies[0].id, null);
    vi.restoreAllMocks();

    expect(state.player.hp).toBe(113);
    expect(state.player.skills.every(entry => entry.cooldownLeft === 0)).toBe(
      true
    );
    expect(state.fusionCooldowns).toEqual({});
    expect(state.player.fusionCooldowns).toEqual({});
    expect(state.comicEvents).toEqual(["神明偏愛!!", "冷卻歸零!!"]);
  });

  it("copies utility as utility and ticks copied DOT on the player next enemy phase", () => {
    const utilityPlayer = createPlayer("priest", [
      makeSkill("heal", diceResult(3, 3)),
      makeSkill("sanctuary", diceResult(2, 4)),
    ]);
    utilityPlayer.hp = 50;
    let utilityState = createCombat(utilityPlayer, 1);
    utilityState.enemies[0].hp = 10;
    vi.spyOn(Math, "random").mockReturnValue(0);
    utilityState = useSkill(utilityState, "heal", undefined, null);
    expect(utilityState.player.hp).toBe(80);
    expect(utilityState.enemies[0].hp).toBe(25);
    expect(utilityState.enemies[0].copy).toBeUndefined();
    expect(
      utilityState.log.some(line => line.includes("偷學了【神聖治癒】"))
    ).toBe(true);
    vi.restoreAllMocks();

    const dotPlayer = createPlayer("mage", [
      makeSkill("fireball", diceResult(3, 3)),
      makeSkill("heal", diceResult(2, 4)),
    ]);
    let dotState = createCombat(dotPlayer, 1);
    vi.spyOn(Math, "random").mockReturnValue(0);
    dotState = useSkill(dotState, "fireball", dotState.enemies[0].id, null);
    expect(dotState.player.statuses.burn).toBeTruthy();
    expect(dotState.player.statuses.burn.remaining).toBe(2);
    dotState = useSkill(dotState, "heal", undefined, null);
    vi.restoreAllMocks();
    expect(dotState.log.some(line => line.includes("你受到燃燒"))).toBe(true);
    expect(dotState.player.hp).toBe(71);
  });

  it("only doublecast can trigger the 50% enemy copy, never normal, egg or divine", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const makeBattle = roll =>
      createCombat(createPlayer("swordsman", [makeSkill("slash", roll)]), 1);
    let doubled = makeBattle(diceResult(3, 3));
    doubled = useSkill(doubled, "slash", doubled.enemies[0].id, null);
    expect(doubled.enemies[0].hp).toBe(18);
    expect(doubled.player.hp).toBe(108);
    expect(doubled.log.filter(line => line.includes("偷學了"))).toHaveLength(1);
    expect(doubled.enemies[0].copy).toBeUndefined();
    for (const roll of [diceResult(2, 4), diceResult(0, 0), diceResult(6, 6)]) {
      const before = makeBattle(roll);
      const after = useSkill(before, "slash", before.enemies[0].id, null);
      expect(after.log.some(line => line.includes("偷學了"))).toBe(false);
    }
    vi.restoreAllMocks();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const before = makeBattle(diceResult(3, 3));
    const failedCopy = useSkill(before, "slash", before.enemies[0].id, null);
    vi.restoreAllMocks();
    expect(failedCopy.log.some(line => line.includes("偷學了"))).toBe(false);
    expect(failedCopy.player.hp).toBe(114);
  });

  it("allows one enemy copy with several living enemies, replacing only that enemy's attack", () => {
    const player = createPlayer("swordsman", [
      makeSkill("slash", diceResult(3, 3)),
    ]);
    const before = createCombat(player, 1);
    before.enemies[0].hp = before.enemies[0].maxHp = 100;
    before.enemies.push({
      ...structuredClone(before.enemies[0]),
      id: "second",
      name: "第二隻哥布林",
    });
    vi.spyOn(Math, "random").mockReturnValue(0);
    const after = useSkill(before, "slash", before.enemies[0].id, null);
    vi.restoreAllMocks();
    expect(after.enemies.filter(enemy => enemy.hp > 0)).toHaveLength(2);
    expect(after.log.filter(line => line.includes("偷學了"))).toHaveLength(1);
    expect(after.player.hp).toBe(102);
    expect(after.turn).toBe(2);
  });
});

/** Every face pair 0..6 × 0..6 (49 rolls). */
const ALL_ROLLS = Array.from({ length: 49 }, (_, i) => diceResult(Math.floor(i / 7), i % 7));
/** One roll per total 0..12 for the owned copy. */
const BY_TOTAL = Array.from({ length: 13 }, (_, t) => diceResult(Math.min(6, t), t - Math.min(6, t)));
const GROWING_SKILLS = Object.keys(SKILLS).filter(id => stackStat(id));
const rank = skill => QUALITY_RANK[skill.quality];

function owned(id, roll, extra = {}) {
  return { ...makeSkill(id, roll), level: 1, bonusFlat: 0, ...extra };
}
/** Strictly up, unless a percentage skill was already at its cap. */
function expectGrowth(id, before, after) {
  const cap = stackStat(id)?.cap;
  if (cap && before >= cap - 1e-9) expect(after).toBeCloseTo(cap, 9);
  else expect(after).toBeGreaterThan(before);
}

describe("只升不降：疊加與升級保底正向成長", () => {
  it("任何疊加（含女神 ×2/×3）後 newPower > oldPower，品質外框絕不倒退", () => {
    let checked = 0;
    for (const id of GROWING_SKILLS)
      for (const base of BY_TOTAL)
        for (const bonus of [0, 7])
          for (const incoming of ALL_ROLLS)
            for (const nap of [null, 2, 3]) {
              const old = owned(id, base, stackStat(id).kind === "pct" ? {} : { level: 2, bonusFlat: bonus });
              const { skill, before, after } = stackSkill(old, makeSkill(id, incoming), nap);
              expect(before).toBe(stackValue(old));
              expectGrowth(id, before, after);
              expect(rank(skill)).toBeGreaterThanOrEqual(rank(old));
              expect(skill.level).toBe((old.level || 1) + 1);
              checked += 1;
            }
    expect(checked).toBeGreaterThan(10000);
  });

  it("任何重骰升級後 newPower > oldPower，品質外框絕不倒退，Lv 與疊加加成保留", () => {
    for (const id of GROWING_SKILLS)
      for (const base of BY_TOTAL)
        for (const roll of ALL_ROLLS) {
          const old = owned(id, base, stackStat(id).kind === "pct" ? { level: 3 } : { level: 3, bonusFlat: 12 });
          const up = upgradeSkill(old, roll);
          expectGrowth(id, up.before, up.after);
          expect(rank(up.skill)).toBeGreaterThanOrEqual(rank(old));
          expect(up.skill.level).toBe(up.floored ? 4 : 3);
          if (up.keptQuality) expect(up.skill.multiplier).toBe(old.multiplier);
        }
  });

  it("金色強效 ×1.5 骰到 0+1 弱：保留強效外框，保底 +4 並 Lv+1", () => {
    const old = owned("slash", diceResult(6, 5));
    const up = upgradeSkill(old, diceResult(0, 1));
    expect(up.keptQuality).toBe(true);
    expect(up.skill.quality).toBe("strong");
    expect(up.skill.multiplier).toBe(1.5);
    expect(up.floored).toBe(true);
    expect(up.after).toBeCloseTo(up.before + GROWTH_FLOOR, 9);
    expect(up.skill.level).toBe(2);
  });

  it("疊加弱品質副本不會讓強效外框降級", () => {
    const old = owned("fireball", diceResult(6, 6));
    const { skill } = stackSkill(old, makeSkill("fireball", diceResult(0, 2)));
    expect(skill.quality).toBe("strong");
    expect(skill.multiplier).toBe(1.5);
  });

  it("learnInto 疊加回傳 floored 旗標；提示台詞符合劇本", () => {
    const { result } = learnInto([owned("slash", diceResult(3, 4))], makeSkill("slash", diceResult(1, 1)));
    expect(result.floored).toBe(false);
    expect(result.after).toBeGreaterThan(result.before);
    expect(FLOOR_LINE).toBe("雖然骰子很臉黑，但看在你這麼努力的份上，保底 +4 威力！");
  });

  it("日記骰面 +1：6+5 → 6+6 同為強效，觸發保底 +4，並保留 Lv 與疊加加成", () => {
    const old = owned("slash", diceResult(6, 5), { level: 3, bonusFlat: 10, locked: true });
    const player = { ...createPlayer("swordsman"), skills: [old] };
    const out = applyRoadEventChoice(player, "diary", "study", { rng: () => 0 });
    const next = out.player.skills[0];
    expect(next.dice).toEqual([6, 6]);
    expect(out.floored).toBe(true);
    expect(out.message).toContain(FLOOR_LINE);
    expect(stackValue(next)).toBeCloseTo(stackValue(old) + GROWTH_FLOOR, 9);
    expect(next.level).toBe(4);
    expect(next.locked).toBe(true);
  });

  it("信鴿祝福升強效時不會吃掉原本的 Lv 與疊加加成", () => {
    const old = owned("slash", diceResult(2, 2), { level: 2, bonusFlat: 20 });
    const player = { ...createPlayer("swordsman"), skills: [old] };
    const out = applyRoadEventChoice(player, "pigeon", "pray", { rng: () => 0, roll: () => diceResult(6, 6) });
    const next = out.player.skills[0];
    expect(next.quality).toBe("strong");
    expect(next.level).toBe(2);
    expect(next.bonusFlat).toBe(20);
    expect(stackValue(next)).toBeGreaterThan(stackValue(old));
  });
});

describe("低點數保底緩衝", () => {
  it("開局第一招是弱時，第二招保底 6 點「一般」，且不會變成異象對子", () => {
    for (const roll of ALL_ROLLS.filter(r => r.quality === "weak")) {
      const lifted = ensureStarterRoll(["weak"], roll);
      expect(lifted.total).toBe(6);
      expect(lifted.quality).toBe("normal");
      expect(lifted.anomaly).toBeNull();
      expect(lifted.lifted).toBe(true);
    }
    expect(ensureStarterRoll(["normal"], diceResult(0, 1)).quality).toBe("weak");
    expect(ensureStarterRoll([], diceResult(0, 1)).quality).toBe("weak");
    const good = diceResult(5, 4);
    expect(ensureStarterRoll(["weak"], good)).toBe(good);
  });

  it("開局兩招不可能同時都是弱", () => {
    for (const first of ALL_ROLLS)
      for (const second of ALL_ROLLS) {
        const r = ensureStarterRoll([first.quality], second);
        expect(first.quality === "weak" && r.quality === "weak").toBe(false);
      }
  });

  it("祭壇結算三個候選全弱：點數最高者免費拉抬到 6 點", () => {
    const rolls = [diceResult(0, 1), diceResult(2, 2), diceResult(4, 1), diceResult(6, 6), diceResult(1, 3)];
    const { rolls: next, liftedIndex } = liftWeakCandidates(rolls, [1, 3, 5]);
    expect(liftedIndex).toBe(2);
    expect(next[2]).toMatchObject({ total: 6, quality: "normal", multiplier: 1, lifted: true });
    expect(next[0]).toBe(rolls[0]);
    expect(rolls[2].total).toBe(5); // input untouched
  });

  it("祭壇候選只要有一個不是弱就不拉抬；同分取最早的", () => {
    const rolls = [diceResult(1, 1), diceResult(3, 4), diceResult(0, 2)];
    expect(liftWeakCandidates(rolls, [1, 2, 3]).liftedIndex).toBeNull();
    const ties = [diceResult(1, 2), diceResult(2, 1), diceResult(0, 0)];
    expect(liftWeakCandidates(ties, [1, 2, 3]).liftedIndex).toBe(0);
    expect(liftRoll(diceResult(5, 5))).toMatchObject({ total: 10 });
  });
});
