import { describe, expect, it } from "vitest";
import { PROLOGUE_ACTS, ENDING_ACTS } from "../../data/story.js";
import { STORY_ART } from "./assets";
import { SCENES } from "./ComicArt";

const src = (cast?: string) => (cast ? STORY_ART[cast]?.src : undefined);

describe("劇情插畫分鏡", () => {
  it("真結局四格都用結局 A 的 v7 CG，不露出其他結局的圖", () => {
    for (const act of ENDING_ACTS)
      for (const p of act.panels) expect(src(p.cast), p.cast).toContain("story/cg-end-a.webp");
  });
  it("每個 cast 都有 SVG 備援；有插畫的同一幕左右格不重複同一個畫面", () => {
    for (const act of [...PROLOGUE_ACTS, ...ENDING_ACTS]) {
      for (const p of act.panels) if (p.cast) expect(SCENES).toHaveProperty(p.cast);
      const pics = act.panels.filter((p: any) => src(p.cast)).map((p: any) => `${src(p.cast)}@${STORY_ART[p.cast].position}`);
      expect(new Set(pics).size).toBe(pics.length);
    }
  });
});

describe("結局 A 第三幕：女王登基、全員出遊", () => {
  it("左格是 v7 結局 CG 與女王台詞", async () => {
    const { ENDING_CORONATION } = await import("../../data/story.js");
    expect(src(ENDING_CORONATION.cast)).toContain("cg-end-a.webp");
    expect(ENDING_CORONATION.line).toContain("本宮只好忍痛登基了呢");
  });
});
