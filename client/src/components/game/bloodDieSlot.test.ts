import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const src = readFileSync(resolve(__dirname, "ShrineFlow.tsx"), "utf8");
const home = readFileSync(resolve(__dirname, "../../pages/Home.tsx"), "utf8");

describe("祭壇禁忌改運需要黑市灌鉛魔骰", () => {
  it("沒有道具時顯示鎖定按鈕，有道具時顯示剩餘顆數", () => {
    expect(src).toContain("禁忌改運：需向黑市商人購買灌鉛骰");
    expect(src).toContain("🎲 使用黑市灌鉛骰（剩餘 ${bloodDice} 顆");
    expect(src).toContain('itemCount(player?.items, "bloodDie")');
    expect(src).not.toContain("血祭灌鉛：扣");
  });
  it("使用時消耗 1 顆，且與職業改運次數互不佔用", () => {
    const fn = src.slice(src.indexOf("function useBloodCheat"), src.indexOf("function renderCheatPanel"));
    expect(fn).toContain('onUseItem?.("bloodDie")');
    expect(fn).toContain("bloodDice <= 0");
    expect(fn).not.toContain("setCheatUsed");
    expect(src).toContain("職業改運【{name}】（{classCost} · 本次 1 次）");
  });
  it("開發者面板可以 +1 黑市灌鉛骰", () => {
    expect(home).toContain("🩸 +1 黑市灌鉛骰");
  });
});
