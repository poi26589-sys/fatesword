import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillArt } from "./SkillArt";
import { SKILL_ICONS } from "./assets";
import { FUSION_IDS } from "../../data/skills.js";

// skills-fusion: row 1 烈焰魔劍 / 聖殿十字斬 / 居合・瞬獄殺, row 2 光暗混沌炮 / 毒爆元素陣 / 暗影安魂曲
const EXPECTED: [string, string][] = [
  [FUSION_IDS.FLAMEBLADE, "0% 0%"],
  [FUSION_IDS.TEMPLE_CROSS, "50% 0%"],
  [FUSION_IDS.IAI_SATSUJIN, "100% 0%"],
  [FUSION_IDS.CHAOS_CANNON, "0% 100%"],
  [FUSION_IDS.POISON_ELEMENTAL_ARRAY, "50% 100%"],
  [FUSION_IDS.SHADOW_REQUIEM, "100% 100%"],
];

describe("融合終極技 3x2 圖示合集", () => {
  it("六招各自裁切 skills-fusion 的對應格（300% 200%），不再畫手寫 SVG", () => {
    for (const [id, position] of EXPECTED) {
      expect(SKILL_ICONS[id]).toMatchObject({ size: "300% 200%", position });
      const html = renderToStaticMarkup(createElement(SkillArt, { id }));
      expect(html).toContain("skills/skills-fusion.webp");
      expect(html).toContain("background-size:300% 200%");
      expect(html).toContain(`background-position:${position}`);
      expect(html).not.toContain("<svg");
    }
  });
});
