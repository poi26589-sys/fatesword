import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillArt } from "./SkillArt";
import { SKILL_ICONS } from "./assets";
import { SKILLS } from "../../data/skills.js";

// skills-cleric-adv: 靈魂虹吸 / 墮落血腥斬 (墮落審判 art) / 腹黑詛咒 (unused) / 神聖審判
const ADV = {
  siphon: "0% 0%",
  fallenbloodyslash: "100% 0%",
  holyjudgment: "100% 100%",
};

describe("advanced cleric icon sheet", () => {
  it("ships the WebP the icons point at", () => {
    expect(
      existsSync(resolve(__dirname, "../../../public/images/icons/skills/skills-cleric-adv.webp"))
    ).toBe(true);
  });

  it("maps each advanced cleric card to its own 2×2 cell", () => {
    for (const [id, position] of Object.entries(ADV)) {
      expect(SKILL_ICONS[id]).toMatchObject({ size: "200% 200%", position });
      expect(SKILL_ICONS[id].src).toMatch(/skills\/skills-cleric-adv\.webp$/);
      const html = renderToStaticMarkup(createElement(SkillArt, { id }));
      expect(html).toContain(`data-art="sheet:${id}"`);
    }
  });

  it("leaves no cleric card (holy, dark, or gift) without painted art except 審判之光", () => {
    const cleric = Object.values(SKILLS)
      .filter((s: any) => s.classId === "priest")
      .map((s: any) => s.id);
    const missing = cleric.filter(id => !SKILL_ICONS[id]);
    expect(missing).toEqual(["judgment"]);
  });
});
