import { describe, expect, it } from "vitest";
import { PROLOGUE_ACTS, ENDING_ACTS } from "../../data/story.js";
import { STORY_ART } from "./assets";
import { SCENES } from "./ComicArt";

const src = (cast?: string) => (cast ? STORY_ART[cast]?.src : undefined);

describe("劇情插畫分鏡", () => {
  it("真結局第一幕：左格魔力淨化、右格變回人類的相擁圖，不再借用序章破窗圖", () => {
    const [left, right] = ENDING_ACTS[0].panels;
    expect(left.cast).toBe("purify");
    expect(src(left.cast)).toContain("story/ending-1a-purify.png");
    expect(src(right.cast)).toContain("story/ending-human-couple.png");
    expect(src(left.cast)).not.toBe(STORY_ART.demon.src);
  });
  it("真結局第二幕：左格抱緊用相擁圖、右格刷刷簽名用專用插畫", () => {
    const [left, right] = ENDING_ACTS[1].panels;
    expect(src(left.cast)).toContain("story/ending-human-couple.png");
    expect(src(right.cast)).toContain("story/ending-2b-sign.png");
  });
  it("每個 cast 都有 SVG 備援；有插畫的同一幕左右格不重複同一張圖", () => {
    for (const act of [...PROLOGUE_ACTS, ...ENDING_ACTS]) {
      for (const p of act.panels) if (p.cast) expect(SCENES).toHaveProperty(p.cast);
      const pics = act.panels.map((p: any) => src(p.cast)).filter(Boolean);
      expect(new Set(pics).size).toBe(pics.length);
    }
  });
});

describe("真結局第三幕：御姐公主登基", () => {
  it("左格是加冕插畫與女王台詞，有 SVG 備援", async () => {
    const { ENDING_CORONATION } = await import("../../data/story.js");
    expect(src(ENDING_CORONATION.cast)).toContain("story/ending-3-coronation.png");
    expect(SCENES).toHaveProperty(ENDING_CORONATION.cast as string);
    expect(ENDING_CORONATION.line).toContain("本宮只好忍痛繼承大統了呢");
  });
});
