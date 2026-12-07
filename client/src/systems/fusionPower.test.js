import { describe, expect, it } from "vitest";
import { fusionPower, getAvailableFusions, makeSkill } from "./combatEngine.js";
import { FUSION_BY_ID } from "../data/skills.js";

const normal = { dice: [3, 3], total: 6, quality: "normal", multiplier: 1 };

describe("融合終極技跟著材料一起成長", () => {
  it("Lv.1 材料時倍率為 1，材料升級後融合技同步變強", () => {
    const slash = makeSkill("slash", normal);
    const fireball = makeSkill("fireball", normal);
    const fresh = { skills: [slash, fireball] };
    expect(fusionPower(fresh, FUSION_BY_ID.flameblade)).toBe(1);

    // 重劈斬 疊到 +12（傷害翻倍）、火球術 被女神 ×2 → 平均 ×2
    const grown = {
      skills: [
        { ...slash, bonusFlat: 12 },
        { ...fireball, permanentMultiplier: 2 },
      ],
    };
    expect(fusionPower(grown, FUSION_BY_ID.flameblade)).toBe(2);
    const view = getAvailableFusions(grown).find(f => f.id === "flameblade");
    expect(view.permanentMultiplier).toBe(2);
  });
});
