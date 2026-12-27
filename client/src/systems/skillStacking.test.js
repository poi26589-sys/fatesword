import { describe, expect, it } from "vitest";
import { makeSkill, createCombat, createPlayer, useSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import {
  GODDESS_LINE,
  formatStack,
  learnInto,
  goddessNap,
  stackSkill,
  stackValue,
  stackedDefinition,
} from "./skillStacking.js";
import { SKILLS } from "../data/skills.js";
import { skillPreview } from "../components/game/skillPreview.ts";

const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};
// slash: 12 damage. 9～10 strong 1.5× = 18; normal 1× = 12; weak 0.7× = 8.4
const strong = () => makeSkill("slash", diceResult(4, 5));
const normal = () => makeSkill("slash", diceResult(3, 4));
const weak = () => makeSkill("slash", diceResult(1, 2));

describe("同名技能疊加強化", () => {
  it("等級 +1、溫和成長（18 + 5 = 23），不升級品質時保留原本骰面", () => {
    const { skill, before, after, nap } = stackSkill(strong(), normal());
    expect(nap).toBeNull();
    expect(before).toBe(18);
    expect(after).toBe(23);
    expect(skill.level).toBe(2);
    expect(skill.quality).toBe("strong");
    expect(stackValue(skill)).toBe(23);
  });

  it("新品質較高時卡框升級，總值取新卡面與溫和成長的較高者", () => {
    const { skill, after } = stackSkill(weak(), strong());
    expect(skill.quality).toBe("strong");
    expect(skill.dice).toEqual([4, 5]);
    expect(after).toBeCloseTo(18);
    expect(skill.level).toBe(2);
  });

  it("女神睡著：不是相加，而是當前總值 ×1.5 / ×2", () => {
    const lv2 = stackSkill(strong(), normal()).skill; // 23
    expect(stackSkill(lv2, weak(), 1.5).after).toBeCloseTo(34.5);
    const x2 = stackSkill(lv2, weak(), 2);
    expect(x2.after).toBe(12 * 3 + 5); // 46 → 封頂：基礎 12 的 ×3，加 1 級成長
    expect(x2.skill.level).toBe(3);
    expect(x2.skill.napMultiplier).toBe(2);
  });

  it("雙六 ×2 與女神 ×2 同時觸發：合計最多基礎值的 ×3，次數再多也不超過", () => {
    const six = makeSkill("slash", diceResult(6, 6));
    expect(stackValue(six)).toBe(24);
    expect(stackSkill(six, weak(), 2).after).toBe(36);
    expect(stackSkill(six, weak(), 1.5).after).toBe(36);
    expect(learnInto([], six, 2).result.after).toBe(36);
    let entry = six;
    for (let i = 0; i < 4; i++) entry = stackSkill(entry, weak(), 2).skill;
    expect(entry.level).toBe(5);
    expect(stackValue(entry)).toBeLessThanOrEqual(12 * 3 + 4 * 6);
  });

  it("女神睡著不會比普通疊加差", () => {
    const low = weak(); // 8.4
    expect(stackSkill(low, normal(), 1.5).after).toBeGreaterThanOrEqual(stackSkill(low, normal()).after);
  });

  it("goddessNap：12% 睡著，睡著時 80% ×1.5、20% ×2；安眠藥強制", () => {
    expect(goddessNap(seq(0.5))).toBeNull();
    expect(goddessNap(seq(0.11, 0.5))).toBe(1.5);
    expect(goddessNap(seq(0.11, 0.1))).toBe(2);
    expect(goddessNap(seq(0.99, 0.5), { forced: true })).toBe(1.5);
    expect(GODDESS_LINE(2)).toContain("機率女神睡著了");
  });

  it("百分比技能有上限，不會因為乘法超過 95%", () => {
    const shield = makeSkill("magicshield", diceResult(3, 4));
    const { after } = stackSkill(shield, shield, 3);
    expect(after).toBeLessThanOrEqual(0.95);
    expect(formatStack("magicshield", after)).toMatch(/%$/);
  });

  it("疊加後的數值實際進入戰鬥與預估", () => {
    const stacked = stackSkill(strong(), normal()).skill; // 23 per hit
    expect(stackedDefinition(SKILLS.slash, stacked).damage).toBeCloseTo(23 / 1.5);
    expect(skillPreview(stacked).primary).toBe("預估傷害 23");

    const plain = createCombat(createPlayer("swordsman", [normal()]), 1);
    const boosted = createCombat(createPlayer("swordsman", [stacked]), 1);
    const id = plain.enemies[0].id;
    const hit = s => s.enemies[0].maxHp - useSkill(s, "slash", id, null).enemies[0].hp;
    expect(hit(boosted)).toBeGreaterThan(hit(plain) * 1.5);
  });

  it("未疊加的技能定義不變", () => {
    expect(stackedDefinition(SKILLS.slash, normal())).toBe(SKILLS.slash);
  });
});

describe("learnInto：獲得技能時自動疊加", () => {
  it("已有同名技能不佔新欄位，改為 Lv+1", () => {
    const bar = [strong(), makeSkill("guard", diceResult(3, 4))];
    const { skills, result } = learnInto(bar, normal());
    expect(skills).toHaveLength(2);
    expect(skills[0].level).toBe(2);
    expect(result.after).toBe(23);
  });
  it("指定欄位是別的技能時照常替換；新技能從 Lv.1 開始", () => {
    const bar = [strong(), makeSkill("guard", diceResult(3, 4))];
    const { skills, result } = learnInto(bar, { ...makeSkill("fireball", diceResult(3, 4)), replaceIndex: 1 });
    expect(skills[1].id).toBe("fireball");
    expect(skills[1].level).toBe(1);
    expect(result).toBeNull();
  });
  it("安眠藥作用在新技能上：數值直接 ×2", () => {
    const { skills, result } = learnInto([], normal(), 2);
    expect(result.after).toBe(24);
    expect(skillPreview(skills[0]).primary).toBe("預估傷害 24");
  });
});
