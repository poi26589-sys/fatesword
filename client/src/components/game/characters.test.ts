import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SCENES } from "./ComicArt";
import GoddessArt from "./GoddessArt";
import { BRANCH_ACTS, PROLOGUE_ACTS, ENDING_ACTS } from "../../data/story.js";
import { ROAD_EVENTS } from "../../data/roadEvents.js";
import { GODDESS_TAUNT } from "../shrines/PriestShrine";

const html = (c: any, props: any = {}) => renderToStaticMarkup(createElement(c, props));

describe("角色重塑：美男子國王・猛男魔王・御姐公主・腹黑女神", () => {
  it("所有漫畫分鏡都能繪出（含序章與結局新立繪）", () => {
    for (const [id, Scene] of Object.entries(SCENES)) {
      const out = html(Scene);
      expect(out, id).toMatch(/<svg|<div/);
    }
  });

  it("腹黑女神立繪：骰子、計算機（×2/×3）、骨頭三種道具", () => {
    expect(html(GoddessArt, { prop: "dice" })).toContain('data-goddess="dice"');
    const calc = html(GoddessArt, { prop: "calc", mult: 3 });
    expect(calc).toContain('data-goddess="calc"');
    expect(calc).toContain(">×3<");
    expect(html(GoddessArt, { prop: "bone" })).toContain("goddess-bone");
  });

  it("劇本不再出現「大叔」或大鬍子；國王台詞是哭哭貓委屈", () => {
    const text = JSON.stringify([PROLOGUE_ACTS, ENDING_ACTS, BRANCH_ACTS, ROAD_EVENTS]);
    expect(text.replace(/擦背大叔/g, "")).not.toMatch(/大叔|鬍/); // SQ-18 title is from the v7 sheet
    expect(text).toContain("美男子國王");
    expect(text).toContain("嗚嗚…人家好害怕喔…（眼角含淚）");
    expect(text).toContain("腹肌");
    expect(text).toContain("機率女神");
  });

  it("湖中女神在最後 6 秒會故意慢悠悠嘲諷", () => {
    expect(GODDESS_TAUNT).toBe("哎呀～剩不到 6 秒囉，你確定掉的是這根骨頭嗎？嘻嘻～");
  });
});
