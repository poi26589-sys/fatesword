import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const tsx = readFileSync(resolve(__dirname, "SwordShrine.tsx"), "utf8");
const css = readFileSync(resolve(__dirname, "../game/singleScreenShrine.css"), "utf8");

describe("劍士試煉【數學題迷宮】大字版", () => {
  it("題目用金邊看板、三扇門用大字答案", () => {
    expect(tsx).toContain("sword-signboard");
    expect(tsx).toContain("sword-question");
    expect(tsx).toContain("sword-door-answer");
  });
  it("試煉選項按鈕與說明文字至少 16px", () => {
    expect(css).toMatch(/\.shrine-stage \.shrine-choice \{[^}]*font-size: (?:calc\()?16px/);
    expect(css).toMatch(/\.shrine-stage \.shrine-dialogue \{[^}]*font-size: (?:calc\()?16px/);
    expect(css).toMatch(/\.sword-door-answer \{[^}]*font-size: clamp\(22px/);
  });
});
