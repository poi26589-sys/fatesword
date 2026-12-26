import { describe, expect, it } from "vitest";
import {
  classFusionUnlocks,
  fusionHintsForCandidate,
  fusionHintsForSkill,
  recipeLabel,
} from "./fusionHints.js";
import { shrineSkillPool, shrineTargetOptions } from "./shrineTargets.js";
import { SKILLS } from "../data/skills.js";

const byId = (hints, id) => hints.find(h => h.fusionId === id);

describe("組合技即時配方提示", () => {
  it("技能卡顯示缺少的另一半（含 OR 配方）", () => {
    const hints = fusionHintsForSkill("fireball", ["fireball"]);
    expect(recipeLabel(byId(hints, "flameblade"))).toBe("+重劈斬 ➔ 烈焰魔劍");
    expect(recipeLabel(byId(hints, "chaoscannon"))).toBe(
      "+審判之光/靈魂虹吸 ➔ 光暗混沌炮"
    );
    expect(hints.every(h => !h.complete)).toBe(true);
    // A card that is in no recipe gets no hint.
    expect(fusionHintsForSkill("heal", ["heal"])).toEqual([]);
  });

  it("湊齊後標記為已共鳴；被鎖定（黑化神聖技）的卡不算數", () => {
    const owned = [{ id: "slash" }, { id: "fireball" }];
    expect(byId(fusionHintsForSkill("slash", owned), "flameblade").complete).toBe(true);
    expect(byId(fusionHintsForSkill("fireball", owned), "flameblade").complete).toBe(true);
    const locked = [{ id: "slash" }, { id: "smite", locked: true }];
    expect(byId(fusionHintsForSkill("slash", locked), "templecross").complete).toBe(false);
  });

  it("祭壇候選卡：能立即湊成就是 ready，否則列出潛在搭檔", () => {
    const ready = fusionHintsForCandidate("slash", [{ id: "fireball" }]);
    expect(ready.ready.map(h => h.name)).toEqual(["烈焰魔劍"]);
    expect(ready.ready[0].partners).toEqual(["火球術"]);

    const later = fusionHintsForCandidate("whirlwind", [{ id: "fireball" }]);
    expect(later.ready).toEqual([]);
    expect(later.potential[0].name).toBe("居合・瞬獄殺");
    expect(later.potential[0].partners).toEqual(["背刺"]);

    // Already unlocked: nothing new to advertise.
    const done = fusionHintsForCandidate("slash", [{ id: "slash" }, { id: "fireball" }]);
    expect(done.ready).toEqual([]);
  });

  it("目標職業徽章：學一招該職技能就能解鎖的組合技", () => {
    expect(classFusionUnlocks("swordsman", ["fireball"])).toContain("烈焰魔劍");
    expect(classFusionUnlocks("mage", ["slash"])).toContain("烈焰魔劍");
    // Priest target also hands out dark gifts (siphon) → chaos cannon.
    expect(classFusionUnlocks("priest", ["fireball"])).toContain("光暗混沌炮");
    expect(classFusionUnlocks("assassin", ["heal"])).toEqual([]);
    expect(classFusionUnlocks("assassin", ["frost"])).toEqual(["毒爆元素陣"]);
  });
});

describe("跨職祭壇：自由選擇目標職業", () => {
  it("四職業都可選，本職標示 own", () => {
    expect(shrineTargetOptions("swordsman").filter(t => t.own).map(t => t.id)).toEqual(["swordsman"]);
    expect(shrineTargetOptions("swordsman").map(t => t.id)).toEqual([
      "swordsman",
      "mage",
      "priest",
      "assassin",
    ]);
    expect(shrineTargetOptions("mage").filter(t => !t.own).map(t => t.trial)).toEqual([
      "數學題迷宮",
      "湖中女神與社恐骷髏",
      "超社恐派對找鑰匙",
    ]);
  });

  it("未黑化牧師保留黑化誘惑；黑化後不再出現", () => {
    const pure = shrineTargetOptions("priest", false);
    expect(pure.map(t => t.id)).toEqual(["swordsman", "mage", "priest", "assassin"]);
    expect(pure.find(t => t.id === "priest").temptation).toBe(true);
    expect(shrineTargetOptions("priest", true).some(t => t.temptation)).toBe(false);
  });

  it("試煉後只能選目標職業的技能；黑化贈禮抽取不限職業", () => {
    const mage = shrineSkillPool("mage", SKILLS);
    expect(mage.map(s => s.id)).toEqual(["fireball", "frost", "magicshield", "meteor"]);
    const bonus = shrineSkillPool("priest", SKILLS, { bonus: true });
    expect(new Set(bonus.map(s => s.classId))).toEqual(
      new Set(["swordsman", "mage", "priest", "assassin"])
    );
    expect(bonus.some(s => s.classId === "dark")).toBe(false);
  });
});
