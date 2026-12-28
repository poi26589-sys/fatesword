import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DARK_BONUS } from "../../data/balance.js";
import AssassinShrine from "./AssassinShrine";
import MageShrine from "./MageShrine";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("手機祭壇", () => {
  it("手機上收起技能區並讓試煉內容可以捲動（開始試煉曾被切掉）", () => {
    const css = read("../game/singleScreenShrine.css");
    expect(css).toMatch(/:has\(\.shrine-stage\) \.loadout-section \{ display: none; \}/);
    expect(css).toMatch(/\.shrine-stage \.shrine-content \{ overflow-y: auto;/);
  });
  it("說明文字有寫觸控玩法", () => {
    expect(renderToStaticMarkup(createElement(AssassinShrine, { onComplete: () => {} }))).toContain("用手機時按「丟傳單」按鈕再點地板");
    expect(renderToStaticMarkup(createElement(MageShrine, { onComplete: () => {} }))).toContain("滑鼠（或手指）");
  });
  it("長按（觸控）不會誤丟傳單；黑化選項的攻擊加成讀設定值", () => {
    expect(read("./AssassinShrine.tsx")).toContain('pointerKind.current === "touch"');
    expect(read("./PriestShrine.tsx")).toContain("攻擊 +{Math.round(DARK_BONUS * 100)}%");
    expect(DARK_BONUS).toBe(0.15);
  });
});
