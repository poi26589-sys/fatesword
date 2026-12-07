import { describe, expect, it } from "vitest";
import { FUSIONS, SKILLS } from "../data/skills.js";
import { createCombat, createPlayer, makeSkill, useSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { FUSION_STYLE, VFX_TIMING, hitLabel, isFusionCast, planVfx, vfxKindFor } from "./skillVfx.js";

describe("戰鬥技能 VFX", () => {
  it("每招技能都對應到指定屬性特效", () => {
    for (const id of ["fireball", "meteor"]) expect(vfxKindFor(id)).toBe("fire");
    expect(vfxKindFor("frost")).toBe("ice");
    for (const id of ["slash", "whirlwind", "backstab"]) expect(vfxKindFor(id)).toBe("slash");
    expect(vfxKindFor("poison")).toBe("poison");
    for (const id of ["clones", "shadowlash"]) expect(vfxKindFor(id)).toBe("shadow");
    for (const id of ["smite", "judgment"]) expect(vfxKindFor(id)).toBe("holy");
    expect(vfxKindFor("heal")).toBe("heal");
    for (const id of ["guard", "magicshield", "sanctuary"]) expect(vfxKindFor(id)).toBe("shield");
    for (const id of Object.keys(SKILLS)) expect(vfxKindFor(id)).toBeTruthy();
  });

  it("6 大融合技都有雙色必殺特寫，時長 350ms", () => {
    for (const f of FUSIONS) {
      expect(isFusionCast(f.id)).toBe(true);
      expect(vfxKindFor(f.id)).toBe("fusion");
      expect(FUSION_STYLE[f.id].colors).toHaveLength(2);
    }
    expect(VFX_TIMING.cutIn).toBe(350);
    expect(VFX_TIMING.travel).toBe(450);
    expect(VFX_TIMING.shake).toBe(300);
  });

  it("漫畫狀聲詞 + 浮動傷害：SLASH! -18、BOOM! -32、CRITICAL!! -64", () => {
    expect(hitLabel("slash", 18)).toBe("SLASH! -18");
    expect(hitLabel("fire", 31.6)).toBe("BOOM! -32");
    expect(hitLabel("slash", 64, true)).toBe("CRITICAL!! -64");
  });

  it("從戰鬥前後狀態算出命中的敵人與實際傷害", () => {
    const player = createPlayer("mage", [makeSkill("fireball", diceResult(3, 4))]);
    const before = createCombat(player, 0);
    const target = before.enemies[0].id;
    const after = useSkill(before, "fireball", target, diceResult(3, 4));
    const plan = planVfx(before, after, "fireball", target);
    expect(plan.kind).toBe("fire");
    expect(plan.fusion).toBeNull();
    expect(plan.hits[0].id).toBe(target);
    expect(plan.hits[0].damage).toBe(before.enemies[0].hp - Math.max(0, after.enemies[0].hp));
    expect(plan.hits[0].label).toMatch(/^BOOM! -\d+$/);
  });

  it("治療與護盾技能讓玩家卡出現光罩，不打敵人", () => {
    const player = createPlayer("swordsman", [makeSkill("guard", diceResult(3, 4))]);
    const before = createCombat(player, 0);
    const after = useSkill(before, "guard", before.enemies[0].id, diceResult(3, 4));
    const plan = planVfx(before, after, "guard", before.enemies[0].id);
    expect(plan.support).toBe("shield");
    expect(plan.shield).toBeGreaterThan(0);
  });
});
