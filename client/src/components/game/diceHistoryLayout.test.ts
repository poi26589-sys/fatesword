import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const tsx = readFileSync(resolve(__dirname, "ShrineFlow.tsx"), "utf8");
const css = readFileSync(resolve(__dirname, "singleScreenShrine.css"), "utf8");

describe("祭壇擲骰右半邊大字版", () => {
  it("擲骰次數看板含爆骰警示，歷史欄固定 10 格（未擲顯示空位）", () => {
    expect(tsx).toContain("第 11 次將強制退出（爆骰懲罰）");
    expect(tsx).toContain("history-die is-empty");
    expect(css).toMatch(/\.roll-history \{[^}]*repeat\(5, minmax\(0, 1fr\)\)/);
  });
  it("擲骰／收手主按鈕至少 48px 高、18px 粗體；規則橫幅 16px", () => {
    expect(css).toMatch(/\.dice-main-button \{[^}]*min-height: 48px[^}]*font-size: (?:calc\()?18px/);
    expect(css).toMatch(/\.shrine-roll-rule \{[^}]*font-size: (?:calc\()?16px/);
  });
});
