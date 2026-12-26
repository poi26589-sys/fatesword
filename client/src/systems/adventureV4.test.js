import { describe, expect, it } from "vitest";
import { diceResult } from "./diceEngine.js";
import {
  ACHIEVEMENTS,
  readAchievements,
  rollAchievements,
  unlockAchievements,
} from "./achievements.js";
import {
  createCombat,
  createPlayer,
  CHICKEN_PHASE2,
  encounterEnemies,
  makeSkill,
  useSkill,
} from "./combatEngine.js";
import {
  applyRoadEventChoice,
  roadChoiceAvailability,
} from "./roadEventEngine.js";
import {
  CHAPTER_NODES,
  LAST_CHAPTER,
  canMoveTo,
  chapterSteps,
  isChapterBoss,
  isFinalNode,
  isValidRoute,
  moveTo,
  nextChapterRoute,
  nextChoices,
  routeNode,
  SIGHT_LAYERS,
  startRoute,
  visibleIds,
} from "./routeMap.js";
import {
  MAX_SKILL_LEVEL,
  chapterLevelCap,
  effectiveCooldown,
  learnInto,
  stackSkill,
} from "./skillStacking.js";

function memoryStore() {
  const data = new Map();
  return {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function swordsman() {
  return createPlayer("swordsman", [
    makeSkill("slash", diceResult(2, 3)),
    makeSkill("guard", diceResult(4, 4)),
  ]);
}

describe("chapter route map", () => {
  it("has 12 / 12 / 12 steps across three chapters", () => {
    expect(LAST_CHAPTER).toBe(3);
    expect([1, 2, 3].map(chapterSteps)).toEqual([12, 12, 12]);
  });

  it("opens ch1 with the goblin outpost and ends on the karate rooster boss", () => {
    const first = CHAPTER_NODES[1].filter(n => n.layer === 1);
    expect(first).toHaveLength(1);
    expect(first[0].name).toContain("迷霧入口");
    expect(first[0].encounter).toBe("goblin");
    const boss = CHAPTER_NODES[1].filter(n => n.layer === 12);
    expect(boss).toHaveLength(1);
    expect(boss[0].type).toBe("boss");
    expect(boss[0].encounter).toBe("chickenboss");
    const [rooster] = encounterEnemies("chickenboss", 1);
    expect(rooster.name).toContain("空手道公雞宗師");
    expect(rooster.hp).toBe(135);
    expect(rooster.attack).toBe(10); // v7 平衡表為 14，試玩後下修
  });

  it("mixes every node kind into ch1 (battle, shrine, merchant, camp, elite, event)", () => {
    const kinds = new Set(CHAPTER_NODES[1].map(n => n.type));
    for (const kind of ["battle", "shrine", "merchant", "camp", "elite", "event", "boss"]) {
      expect(kinds.has(kind)).toBe(true);
    }
  });

  it("links every node forward and makes every node reachable", () => {
    for (const ch of [1, 2, 3]) {
      const nodes = CHAPTER_NODES[ch];
      const steps = chapterSteps(ch);
      const reached = new Set(nodes.filter(n => n.layer === 1).map(n => n.id));
      for (const n of nodes) {
        if (n.layer < steps) expect(n.links.length).toBeGreaterThan(0);
        for (const id of n.links) {
          const target = nodes.find(m => m.id === id);
          expect(target?.layer).toBe(n.layer + 1);
          if (reached.has(n.id)) reached.add(id);
        }
      }
      expect(reached.size).toBe(nodes.length);
    }
  });

  it("walks a route, rejects skipping layers and keeps the next 2 layers clear", () => {
    let route = startRoute(1);
    expect(routeNode(route)).toBeNull();
    const seen0 = visibleIds(route);
    const boss = CHAPTER_NODES[1].find(isChapterBoss);
    expect(seen0.has(boss.id)).toBe(true);
    expect([...seen0].filter(id => id !== boss.id).every(id => /^c1-[12]-/.test(id))).toBe(true);
    expect(CHAPTER_NODES[1].filter(n => n.layer <= SIGHT_LAYERS).every(n => seen0.has(n.id))).toBe(true);
    expect(canMoveTo(route, "c1-2-1")).toBe(false);
    expect(moveTo(route, "c1-2-1")).toBe(route);

    route = moveTo(route, "c1-1-1");
    const choices = nextChoices(route);
    expect(choices.length).toBeGreaterThan(0);
    const seen1 = visibleIds(route);
    for (const c of choices) expect(seen1.has(c.id)).toBe(true);
    expect([...seen1].some(id => id.startsWith("c1-3-"))).toBe(true);
    expect([...seen1].some(id => id.startsWith("c1-4-"))).toBe(false);

    while (nextChoices(route).length) route = moveTo(route, nextChoices(route)[0].id);
    expect(route.visited).toHaveLength(12);
    expect(isChapterBoss(routeNode(route))).toBe(true);
    expect(isFinalNode(routeNode(route))).toBe(false);
    expect(isValidRoute(route)).toBe(true);

    const ch2 = nextChapterRoute(route);
    expect(ch2).toEqual({ chapter: 2, at: null, visited: [] });
  });

  it("keeps skipped forks visible instead of re-fogging them", () => {
    let route = moveTo(startRoute(1), "c1-1-1");
    route = moveTo(route, "c1-2-1");
    route = moveTo(route, "c1-3-2");
    const seen = visibleIds(route);
    expect(seen.has("c1-2-2")).toBe(true);
    expect(seen.has("c1-3-1")).toBe(true);
    expect(seen.has("c1-5-1")).toBe(true);
    expect(seen.has("c1-6-1")).toBe(false);
  });

  it("treats only the ch3 boss as the final node", () => {
    const finals = Object.values(CHAPTER_NODES).flat().filter(isFinalNode);
    expect(finals.map(n => n.encounter)).toEqual(["satanboss"]);
  });

  it("rejects malformed routes", () => {
    expect(isValidRoute(null)).toBe(false);
    expect(isValidRoute({ chapter: 9, at: null, visited: [] })).toBe(false);
    expect(isValidRoute({ chapter: 1, at: "c2-5-1", visited: ["c2-5-1"] })).toBe(false);
  });
});

describe("encounters", () => {
  it("v7: ordinary foes scale by chapter; bosses use the balance sheet as is", () => {
    const [g1] = encounterEnemies("goblin", 1);
    const [g3] = encounterEnemies("goblin", 3);
    expect(g3.hp).toBeGreaterThan(g1.hp);
    expect(g3.attack).toBeGreaterThan(g1.attack);
    expect(encounterEnemies("chickenboss", 1)[0].hp).toBe(135);
    expect(encounterEnemies("satanboss", 3)[0]).toMatchObject({ hp: 320, attack: 21 });
  });

  it("starts a combat from an encounter key with the node label in the log", () => {
    const c = createCombat(swordsman(), "imps", { chapter: 3, label: "第 1 步・惡魔前哨" });
    expect(c.enemies).toHaveLength(2);
    expect(c.enemies.map(e => e.id)).toEqual(expect.arrayContaining([expect.stringMatching(/-a$/), expect.stringMatching(/-b$/)]));
    expect(c.log.join("\n")).toContain("第 1 步・惡魔前哨");
  });
});

describe("achievements", () => {
  it("defines 44 royal medals plus the souvenirs (v7)", () => {
    expect(ACHIEVEMENTS.filter(a => a.code)).toHaveLength(44);
    expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it("persists unlocks and only reports new ones", () => {
    const store = memoryStore();
    expect(readAchievements(store)).toEqual([]);
    expect(unlockAchievements(["mathWhiz", "nope"], store)).toEqual(["mathWhiz"]);
    expect(unlockAchievements(["mathWhiz", "chapterOne"], store)).toEqual(["chapterOne"]);
    expect(readAchievements(store)).toEqual(["mathWhiz", "chapterOne"]);
  });

  it("survives missing or broken storage", () => {
    expect(unlockAchievements(["mathWhiz"], null)).toEqual(["mathWhiz"]);
    const broken = { getItem: () => "{oops", setItem: () => { throw new Error("full"); } };
    expect(readAchievements(broken)).toEqual([]);
    expect(unlockAchievements(["mathWhiz"], broken)).toEqual(["mathWhiz"]);
  });

  it("awards dice medals for natural 11+ and 0+0", () => {
    expect(rollAchievements({ dice: [6, 5] })).toEqual(["naturalGod"]);
    expect(rollAchievements({ dice: [0, 0] })).toEqual(["zeroMiracle"]);
    expect(rollAchievements({ dice: [3, 4] })).toEqual([]);
    expect(rollAchievements(null)).toEqual([]);
  });
});

describe("經典支線（v7 數值）", () => {
  const go = (id, choice, opts = {}, player = swordsman()) => applyRoadEventChoice(player, id, choice, opts);

  it("gates gold-costing choices on the purse", () => {
    const p = swordsman();
    expect(roadChoiceAvailability(p, "cardsharp", "a", 19).ok).toBe(false);
    expect(roadChoiceAvailability(p, "cardsharp", "a", 20).ok).toBe(true);
    expect(roadChoiceAvailability(p, "sunglasses", "a", 0).ok).toBe(false);
    expect(roadChoiceAvailability(p, "cardsharp", "b", 0).ok).toBe(true);
  });

  it("SQ-01: the photo pays 30 gold and shakes your hands; the tip-off grants a loaded die", () => {
    const photo = go("kingWatch", "a");
    expect(photo.goldDelta).toBe(30);
    expect(photo.player.romance.affinity.beelzebub).toBe(2);
    expect(photo.player.pendingBattleBuffs.firstTurnPoints).toBe(-1);
    const tip = go("kingWatch", "b", {}, { ...swordsman(), hp: 20 });
    expect(tip.player.items.bloodDie).toBe(1);
    expect(tip.player.hp).toBe(35);
    expect(tip.player.romance.affinity.lilith).toBe(2);
  });

  it("SQ-02: 15 gold hires an escort plus a shield; scaring them pays 25 for 8 HP", () => {
    const out = go("sunglasses", "a", { gold: 50 });
    expect(out.goldDelta).toBe(-15);
    expect(out.achievements).toEqual(["monsterSaviour"]);
    expect(out.player.escort).toBe(true);
    expect(out.player.pendingBattleBuffs.shield).toBe(15);
    const scare = go("sunglasses", "b");
    expect(scare.goldDelta).toBe(25);
    expect(scare.player.hp).toBe(swordsman().maxHp - 8);
  });

  it("SQ-03: the bet always loses 20 gold; seeing through it grants the heart-queen amulet", () => {
    const bet = go("cardsharp", "a", { gold: 50 });
    expect(bet.goldDelta).toBe(-20);
    expect(bet.achievements).toEqual(["mathTeacherCries"]);
    const flip = go("cardsharp", "b", { roll: () => diceResult(3, 3) });
    expect(flip.player.items.heartQueen).toBe(1);
    expect(flip.achievements).toEqual(["mathWhiz"]);
    const miss = go("cardsharp", "b", { roll: () => diceResult(2, 3) });
    expect(miss.player.items?.heartQueen).toBeUndefined();
    expect(miss.player.hp).toBe(swordsman().maxHp - 12);
  });

  it("SQ-04: C(5,3) heals 25 and doubles the next battle's first skill", () => {
    const out = go("slimeCombo", "a", {}, { ...swordsman(), hp: 10 });
    expect(out.player.hp).toBe(35);
    expect(out.player.pendingBattleBuffs.empowerFirst).toBe(1);
    const plain = createCombat(swordsman(), "battle");
    const boosted = createCombat(out.player, "battle");
    const target = plain.enemies[0].id;
    const dealt = s => s.enemies[0].maxHp - useSkill(s, "slash", target, diceResult(2, 4)).enemies[0].hp;
    expect(dealt(boosted)).toBeGreaterThan(dealt(plain) * 1.6);
    expect(useSkill(boosted, "slash", target, diceResult(2, 4)).player.statuses?.empower).toBeUndefined();
  });

  it("SQ-05: the macaron is free (a shield) at full HP; the stamp pays and buffs attack", () => {
    const full = go("pigeonExpress", "a", { gold: 30 });
    expect(full.goldDelta ?? 0).toBe(0);
    expect(full.player.pendingBattleBuffs.shield).toBe(20);
    const snack = go("pigeonExpress", "a", { gold: 30 }, { ...swordsman(), hp: 50 });
    expect(snack.player.hp).toBe(70);
    expect(snack.goldDelta).toBe(-5);
    const tip = go("pigeonExpress", "b");
    expect(tip.goldDelta).toBe(25);
    expect(tip.player.pendingBattleBuffs.attackBonus).toBeCloseTo(0.1);
  });
});

describe("v0.5 balance", () => {
  const strongSlash = () => makeSkill("slash", diceResult(5, 6));
  it("caps one skill at Lv.3 per chapter (Lv.5 max) with gentle +4~6 growth", () => {
    expect([1, 2, 3, 4].map(chapterLevelCap)).toEqual([3, 4, 5, 5]);
    expect(MAX_SKILL_LEVEL).toBe(5);
    let skill = strongSlash();
    const steps = [];
    for (let i = 0; i < 3; i++) {
      const out = stackSkill(skill, makeSkill("slash", diceResult(3, 4)), null, { cap: 3 });
      steps.push(out.after - out.before);
      skill = out.skill;
    }
    expect(steps[0]).toBeCloseTo(5, 9);
    expect(steps[1]).toBeCloseTo(5, 9);
    expect(skill.level).toBe(3);
    expect(steps[2]).toBe(0);
    const { result } = learnInto([skill], makeSkill("slash", diceResult(3, 4)), null, { cap: 3 });
    expect(result.capped).toBe(true);
  });

  it("gives every 28+ damage skill at least 1 turn of cooldown", () => {
    let skill = strongSlash();
    expect(effectiveCooldown(skill)).toBe(0);
    while ((skill.level ?? 1) < 3) skill = stackSkill(skill, strongSlash()).skill;
    expect(skill.level).toBe(3);
    expect(effectiveCooldown({ ...skill, bonusFlat: (skill.bonusFlat ?? 0) + 10 })).toBeGreaterThanOrEqual(1);
  });

  it("chicken boss has 135 HP and enters phase 2 once HP drops low", () => {
    const state = createCombat(swordsman(), "chickenboss");
    const boss = state.enemies[0];
    expect(boss.maxHp).toBe(135);
    boss.hp = Math.floor(boss.maxHp * CHICKEN_PHASE2.at) + 3;
    const next = useSkill(state, "basic", boss.id, null);
    const after = next.enemies[0];
    expect(after.phase2Done).toBe(true);
    expect(after.flatAttackBonus).toBe(CHICKEN_PHASE2.attack);
    expect(next.log.join("\n")).toContain("熱身結束——燃燒吧，必勝雞冠鬥氣！");
  });

  it("forces an elite fight at ch1 layer 8 (no shrine bypass)", () => {
    const layer8 = CHAPTER_NODES[1].filter(n => n.layer === 8);
    expect(layer8.length).toBeGreaterThan(1);
    expect(layer8.every(n => n.type === "elite")).toBe(true);
    expect(layer8.map(n => n.encounter).sort()).toEqual(["gargoyle", "wraithlord"]);
  });
});

describe("v0.5 multi-hit growth", () => {
  it("splits the stack step across hits so 影分身 can't snowball", () => {
    let clones = makeSkill("clones", diceResult(3, 4));
    for (let i = 0; i < 2; i++) clones = stackSkill(clones, makeSkill("clones", diceResult(3, 4))).skill;
    expect(clones.level).toBe(3);
    // 4 hits × (5 + 1 + 1) = 28 total, not 4 × (5 + 5 + 5) = 60.
    expect(clones.bonusFlat ?? 0).toBeLessThanOrEqual(2);
    expect(effectiveCooldown(clones)).toBeGreaterThanOrEqual(1);
  });
});
