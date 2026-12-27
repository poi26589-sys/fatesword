import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { battleHero } from "./assets";

const read = (file: string) => readFileSync(path.resolve(__dirname, "../..", file), "utf8");

describe("戰鬥站位：玩家在左、魔物在右", () => {
  it("四職業與黑化牧師各有自己的右向立繪，路徑帶網站的 base", () => {
    const names = [
      ...["swordsman", "mage", "priest", "assassin"].map(classId => battleHero({ classId }).src),
      battleHero({ classId: "priest", evil: true }).src,
    ];
    expect(names.map(n => n.split("/").pop())).toEqual(
      ["swordsman", "mage", "priest", "assassin", "priest-evil"].map(n => `${n}-battle.webp`)
    );
    for (const src of names) {
      expect(src.startsWith(`${import.meta.env.BASE_URL}images/battle/`)).toBe(true);
      expect(existsSync(path.resolve(__dirname, "../../../public", src.slice(import.meta.env.BASE_URL.length)))).toBe(true);
    }
    // Only the priest has a dark battle picture.
    expect(battleHero({ classId: "mage", evil: true })).toBe(battleHero({ classId: "mage" }));
  });

  it("玩家排在 VS 與魔物之前；衝刺往右、魔物撲擊往左，魔物翻面看向玩家", () => {
    const home = read("pages/Home.tsx");
    const at = ["data-hero-card", 'className="versus"', "className={`enemy-line"].map(s => home.indexOf(s));
    expect(at.every(i => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    const css = read("adventure.css");
    expect(css).toMatch(/@keyframes heroLunge \{\s*40% \{\s*translate: 26px/);
    expect(css).toMatch(/@keyframes enemyPounce \{\s*40% \{\s*translate: -34px/);
    expect(read("singleScreen.css")).toMatch(/\.enemy-art \{ scale: -1 1; \}/);
  });
});
