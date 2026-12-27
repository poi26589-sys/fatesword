import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CHAPTER_NODES } from "../../systems/routeMap.js";
import { ENCOUNTERS } from "../../systems/combatEngine.js";
import { ENDINGS } from "../../systems/endings.js";
import { ASSETS, SOLO_TILE, MONSTER_SHEET, MONSTER_SHEET_CH2, MONSTER_SHEET_CH3, monsterArt } from "./assets";
import { AffinityBar, RoyalCodex, SafeImage } from "./RoyalUI";
import { newRomance } from "../../systems/affinity.js";

const PUBLIC = path.resolve(__dirname, "../../../public/images");

describe("v1.0 新圖資源", () => {
  it("every new picture is shipped as WebP (the PNG originals live in art-source/)", () => {
    for (const file of [
      "monsters-ch2-sheet.webp",
      "monsters-ch3-sheet.webp",
      "vfx-heart-attack.webp",
      "vfx-europe-halo.webp",
      "vfx-africa-cloud.webp",
      "codex-characters.webp",
      "codex-honeymoon-cg.webp",
      "battle/swordsman-battle.webp",
      "skills/skills-cleric-adv.webp",
    ])
      expect(fs.existsSync(path.join(PUBLIC, file)), file).toBe(true);
    for (const file of ["monsters-ch2-sheet.png", "monsters-ch3-sheet.png", "vfx-heart-attack.png", "codex-characters.png", "codex-honeymoon-cg.png"])
      expect(fs.existsSync(path.join(PUBLIC, file)), file).toBe(false);
  });

  it("each chapter's foes come from that chapter's monster sheet", () => {
    const sheetFor = (ch: number) => [MONSTER_SHEET, MONSTER_SHEET_CH2, MONSTER_SHEET_CH3][ch - 1];
    for (const ch of [1, 2, 3]) {
      for (const node of CHAPTER_NODES[ch].filter(n => n.encounter)) {
        for (const enemy of (ENCOUNTERS as any)[node.encounter!]) {
          if (enemy.id === "chickenboss") continue; // has a picture of its own
          expect(monsterArt(enemy).src, `${node.id} ${enemy.id}`).toBe(sheetFor(ch));
          expect(monsterArt(enemy).tile).toBeGreaterThanOrEqual(0);
          expect(monsterArt(enemy).tile).toBeLessThanOrEqual(8);
        }
      }
    }
    expect(monsterArt({ id: "foxboss" })).toEqual({ src: MONSTER_SHEET_CH2, tile: 8 });
    expect(monsterArt({ id: "satanboss" })).toEqual({ src: MONSTER_SHEET_CH3, tile: 8 });
    expect(monsterArt({ id: "chickenboss" })).toEqual({ src: ASSETS.chicken, tile: SOLO_TILE });
  });

  it("ending pictures exist or fall back gracefully", () => {
    for (const ending of Object.values(ENDINGS))
      if (ending.image) expect(fs.existsSync(path.join(PUBLIC, "story", ending.image)), ending.image).toBe(true);
    const html = renderToStaticMarkup(createElement(SafeImage, { src: null, alt: "missing" }));
    expect(html).toContain("data-fallback");
    expect(html).not.toContain("<img");
  });

  it("renders the affinity chips and the codex", () => {
    const romance = { ...newRomance(), monsters: { 1: 2, 2: 0, 3: -1 } };
    const bar = renderToStaticMarkup(createElement(AffinityBar, { romance, chapter: 1 }));
    // 上方列只有目前章節的那一組魔物。
    [["魔物(中式)", "+2"], ["魔物(西式)", "0"], ["魔物(日式)", "-1"]].forEach(([name, value], i) => {
      const html = renderToStaticMarkup(createElement(AffinityBar, { romance, chapter: i + 1 }));
      expect(html.match(/data-affinity="monsters"/g)).toHaveLength(1);
      expect(html).toContain(`title="${name}好感度 ${value}"`);
    });
    for (const name of ["莉莉絲", "別西卜", "撒旦"]) expect(bar).toContain(name);
    const codex = renderToStaticMarkup(createElement(RoyalCodex, { onClose: () => {}, cgUnlocked: false }));
    expect(codex).toContain("王室與魔界機密檔案");
    expect(codex).toContain("蜜月與婚後甜寵實錄");
    expect(codex).toContain("codex-characters.webp");
  });
});
