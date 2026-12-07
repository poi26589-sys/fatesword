import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillArt } from "./SkillArt";
import { SKILL_ICONS, fusionCrop } from "./assets";
import { FUSION_IDS, FUSIONS } from "../../data/skills.js";

// skills-fusion: row 1 烈焰魔劍 / 聖殿十字斬 / 居合・瞬獄殺, row 2 光暗混沌炮 / 毒爆元素陣 / 暗影安魂曲
const ORDER = [
  FUSION_IDS.FLAMEBLADE,
  FUSION_IDS.TEMPLE_CROSS,
  FUSION_IDS.IAI_SATSUJIN,
  FUSION_IDS.CHAOS_CANNON,
  FUSION_IDS.POISON_ELEMENTAL_ARRAY,
  FUSION_IDS.SHADOW_REQUIEM,
];
// Tile bounds measured from the 1536×1024 original (dark gutters between them).
const SHEET = { w: 1536, h: 1024 };
const TILE_X = [[14, 507], [524, 1011], [1029, 1521]];
const TILE_Y = [[13, 501], [518, 997]];

/** Undo background-size / background-position percentages into sheet pixels. */
function cropRect(size: string, position: string) {
  const [sw, sh] = size.split(" ").map(parseFloat);
  const [px, py] = position.split(" ").map(parseFloat);
  const w = (SHEET.w * 100) / sw;
  const h = (SHEET.h * 100) / sh;
  return { x: ((SHEET.w - w) * px) / 100, y: ((SHEET.h - h) * py) / 100, w, h };
}

describe("融合終極技 3x2 圖示合集", () => {
  it("6 大融合技全部使用 skills-fusion 宮格，沒有任何一招殘留手寫 SVG", () => {
    expect(Object.keys(FUSIONS)).toHaveLength(6);
    for (const id of ORDER) {
      const html = renderToStaticMarkup(createElement(SkillArt, { id }));
      expect(html).toContain("skills/skills-fusion.webp");
      expect(html).toContain(`data-art="sheet:${id}"`);
      expect(html).not.toContain("<svg");
    }
  });
  it("每格裁成正方形、置中於自己的宮格，不切到間隙或相鄰格子", () => {
    ORDER.forEach((id, i) => {
      expect(SKILL_ICONS[id]).toMatchObject(fusionCrop(i));
      const r = cropRect(SKILL_ICONS[id].size, SKILL_ICONS[id].position);
      const [x0, x1] = TILE_X[i % 3];
      const [y0, y1] = TILE_Y[Math.floor(i / 3)];
      expect(Math.abs(r.w - r.h)).toBeLessThan(1); // square: no stretching
      expect(r.x).toBeGreaterThanOrEqual(x0);
      expect(r.x + r.w).toBeLessThanOrEqual(x1);
      expect(r.y).toBeGreaterThanOrEqual(y0);
      expect(r.y + r.h).toBeLessThanOrEqual(y1);
      expect(Math.abs(r.x + r.w / 2 - (x0 + x1) / 2)).toBeLessThan(2); // centred
      expect(Math.abs(r.y + r.h / 2 - (y0 + y1) / 2)).toBeLessThan(2);
    });
  });
});
