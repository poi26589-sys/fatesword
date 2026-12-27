import { describe, expect, it } from "vitest";
import { PROLOGUE_ACTS, ENDING_ACTS, endingShow } from "../../data/story.js";
import { STORY_ART } from "./assets";
import { SCENES } from "./ComicArt";
import { ENDINGS, endingLines, type EndingId } from "../../systems/endings.js";

const src = (cast?: string) => (cast ? STORY_ART[cast]?.src : undefined);

describe("劇情插畫分鏡", () => {
  it("真結局五幕：四張前置分鏡，最後是總合照", () => {
    expect(ENDING_ACTS.map(a => STORY_ART[a.art!].src.split("/").pop())).toEqual([
      "true-ending-01-human-satan.webp",
      "true-ending-02-queen-coronation.webp",
      "true-ending-03-vacation-prep.webp",
      "true-ending-04-cruise-boarding.webp",
      "cg-end-a.webp",
    ]);
  });
  it("其他結局：兩張前置分鏡依序播放，最後是該結局的大 CG；每一幕都有旁白", () => {
    const files = (id: EndingId) => endingShow(id).map(a => STORY_ART[a.art!].src.split("/").pop());
    expect(files("B1")).toEqual(["end-b1-01-parade.webp", "end-b1-02-ceremony.webp", "cg-end-b1.webp"]);
    expect(files("B2")).toEqual(["end-b2-01-aisle.webp", "end-b2-02-bouquet.webp", "cg-end-b2.webp"]);
    expect(files("B3")).toEqual(["end-b3-01-omikuji.webp", "end-b3-02-sake.webp", "cg-end-b3.webp"]);
    expect(files("C")).toEqual(["end-c-01-audit.webp", "end-c-02-corporate.webp", "cg-end-c.webp"]);
    expect(files("E")).toEqual(["end-e-01-chaos.webp", "end-e-02-party.webp", "cg-end-e.webp"]);
    for (const id of Object.keys(ENDINGS) as EndingId[]) {
      const acts = endingShow(id, null, "小測試");
      expect(acts.at(-1)!.art && STORY_ART[acts.at(-1)!.art!].src).toContain(ENDINGS[id].image);
      for (const act of acts) expect(act.panels[0].narration, `${id} ${act.id}`).toBeTruthy();
      expect(JSON.stringify(acts)).not.toContain("{hero}");
      if (id !== "A") expect(acts.at(-1)!.panels).toHaveLength(ENDINGS[id].lines.length);
    }
    // The run's own lines (no sunglasses) still reach the last act.
    const run = { bought: {}, items: {} };
    expect(endingShow("B2", run, "小測試").at(-1)!.panels[2].narration).toBe(endingLines("B2", run)[2].replace("{hero}", "小測試"));
  });
  it("每個 cast 都有 SVG 備援；有插畫的同一幕左右格不重複同一個畫面", () => {
    for (const act of PROLOGUE_ACTS) {
      for (const p of act.panels) if (p.cast) expect(SCENES).toHaveProperty(p.cast);
      const pics = act.panels.filter((p: any) => src(p.cast)).map((p: any) => `${src(p.cast)}@${STORY_ART[p.cast].position}`);
      expect(new Set(pics).size).toBe(pics.length);
    }
  });
});
