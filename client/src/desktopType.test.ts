import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(__dirname);
const cssFiles: string[] = [];
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith(".css")) cssFiles.push(p);
  }
})(root);

describe("桌機全站字級放大", () => {
  it("≥1024px 時 html 18px、小字下限 14px、一般字放大一級", () => {
    const css = readFileSync(join(root, "index.css"), "utf8");
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*html \{\s*font-size: 18px;/);
    expect(css).toMatch(/--fs-min: 14px;/);
    expect(css).toMatch(/--fs-up: 1\.125;/);
  });

  it("不再有寫死的 5~13px 字級（SVG 內的單位除外）", () => {
    const offenders: string[] = [];
    for (const file of cssFiles) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/font-size:\s*([0-9.]+)px\s*;/g)) {
        const px = parseFloat(m[1]);
        if (px >= 5 && px < 14) offenders.push(`${file}: ${m[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("技能卡、冒險紀錄、狀態列的桌機字級", () => {
    const css = readFileSync(join(root, "desktopType.css"), "utf8");
    expect(css).toMatch(/\.dock-card-hero h3 \{\s*font-size: 20px;/);
    expect(css).toMatch(/\.skill-estimate strong \{\s*font-size: 16px;/);
    expect(css).toMatch(/\.journal-panel \{\s*flex: 0 0 clamp\(320px, 24vw, 360px\);/);
    expect(css).toMatch(/\.health-area b \{\s*font-size: 20px;/);
  });
});
