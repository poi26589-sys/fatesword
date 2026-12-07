import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillCard } from "./GameUI";
import { skillPreview } from "./skillPreview";
import { diceResult } from "../../systems/diceEngine.js";
import { makeSkill } from "../../systems/combatEngine.js";
import { FUSION_BY_ID } from "../../data/skills.js";

const card = (skill: any, extra: any = {}) =>
  renderToStaticMarkup(
    createElement(SkillCard, { skill, compact: true, ...extra })
  );
describe("一屏技能操作列", () => {
  it("緊湊卡保留品質、數值、冷卻與獨立施放及詳情按鈕", () => {
    const rendered = card(makeSkill("slash", diceResult(2, 4)), {
      onInspect: () => {},
    });
    expect(rendered).toContain("dock-card normal");
    expect(rendered).toContain("預估傷害 12");
    expect(rendered).toContain("CD 0");
    expect(rendered).toContain("skill-cast");
    expect(rendered).toContain("查看重劈斬詳情");
  });
  it("双倍與雞蛋顯示實際異常值，不能展示原技能虛高傷害", () => {
    expect(card(makeSkill("slash", diceResult(3, 3)))).toContain("預估傷害 24");
    const egg = card(makeSkill("meteor", diceResult(0, 0)));
    expect(egg).toContain("固定傷害 1");
    expect(egg).not.toContain("預估傷害 28");
  });
  it("融合卡和冷卻中技能仍保留完整操作資訊", () => {
    const fusion = card(
      {
        ...FUSION_BY_ID.flameblade,
        quality: "normal",
        multiplier: 1,
        cooldownLeft: 2,
      },
      { disabled: true }
    );
    expect(fusion).toContain("fusion-card");
    expect(fusion).toContain("預估傷害 24");
    expect(fusion).toContain("冷卻 2 回合");
    expect(fusion).toContain("disabled");
  });
  it("治療與護盾不套用永久傷害倍率，神明偏愛顯示最大生命回血", () => {
    expect(skillPreview(makeSkill("heal", diceResult(2, 4), 2)).primary).toBe(
      "回復 HP 15"
    );
    expect(skillPreview(makeSkill("sanctuary", diceResult(3, 3))).primary).toBe(
      "增加護盾 24"
    );
    expect(
      skillPreview(makeSkill("slash", diceResult(6, 6)), { maxHp: 120 })
        .secondary
    ).toContain("18 HP");
  });
  it("預估讀取目前攻擊加成且不修改原技能或角色", () => {
    const skill = makeSkill("slash", diceResult(2, 4));
    const player = {
      attackBonus: 0.3,
      battleAttackBonus: 0.4,
      flatAttackBonus: 2,
    };
    const before = JSON.stringify({ skill, player });
    const estimate = skillPreview(skill, player);
    expect(estimate.primary).toBe(
      `預估傷害 ${Math.round(12 * (1 + 0.3 + 0.4) + 2)}`
    );
    expect(JSON.stringify({ skill, player })).toBe(before);
  });
  it("整張卡就是施放按鈕；每招都有專屬 SVG 圖示；冷卻與神聖鎖定顯示大字遮罩", () => {
    const ready = card(makeSkill("fireball", diceResult(6, 6)), { index: 0 });
    expect(ready).toContain("is-ready");
    expect(ready).toContain('data-art="sheet:fireball"'); // painted 2x2 sheet icon
    expect(ready).toContain("skills-mage.webp");
    expect(ready).toContain("6+6 · ×1.5");
    expect(ready).toContain("[1]");
    expect(ready).toContain('aria-label="施放：火球術"');
    expect(ready).not.toContain("dock-card-mask");

    const ids = ["slash", "guard", "whirlwind", "resolve", "fireball", "frost", "magicshield", "meteor", "smite", "heal", "sanctuary", "judgment", "backstab", "poison", "smoke", "clones", "shadowlash", "siphon"];
    for (const id of ids)
      expect(card(makeSkill(id, diceResult(2, 4)))).toMatch(new RegExp(`data-art="(sheet:)?${id}"`)); // painted sheet icon, or SVG for judgment/siphon
    expect(card({ ...FUSION_BY_ID.chaoscannon, quality: "normal", multiplier: 1 })).toContain('data-art="sheet:chaoscannon"');

    const cooling = card({ ...makeSkill("guard", diceResult(2, 4)), cooldownLeft: 2 }, { disabled: true });
    expect(cooling).toContain("is-cooling");
    expect(cooling).toContain("dock-card-mask");
    expect(cooling).toContain("<b>2</b>");
    const locked = card(makeSkill("smite", diceResult(2, 4)), { locked: true });
    expect(locked).toContain("神聖鎖定");
    expect(locked).toContain("dock-card-mask");
  });
  it("技能操作區卡片直接顯示組合技配方；湊齊後顯示共鳴", () => {
    const fireball = makeSkill("fireball", diceResult(2, 4));
    const lone = card(fireball, { fusionHint: true, player: { skills: [fireball] } });
    expect(lone).toContain("dock-card-combo");
    expect(lone).toContain("+重劈斬 ➔ 烈焰魔劍");
    expect(lone).toContain("+審判之光/靈魂虹吸 ➔ 光暗混沌炮");
    expect(lone).not.toContain("is-resonant");

    const slash = makeSkill("slash", diceResult(2, 4));
    const pair = card(fireball, { fusionHint: true, player: { skills: [fireball, slash] } });
    expect(pair).toContain("is-resonant");
    expect(pair).toContain("已共鳴啟動【烈焰魔劍】");
    // Not requested (e.g. replace grids): no recipe line.
    expect(card(fireball, { player: { skills: [fireball] } })).not.toContain("dock-card-combo");
  });
});
