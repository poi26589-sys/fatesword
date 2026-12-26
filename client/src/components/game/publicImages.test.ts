import { readFileSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BADGE_CODES } from "./badges";

const SRC = resolve(__dirname, "../..");
const IMAGES = resolve(SRC, "../public/images");
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]
  );
const code = files(SRC)
  .filter(f => /\.(tsx?|js|css)$/.test(f) && !/\.test\.|\.d\.ts$/.test(f))
  .map(f => readFileSync(f, "utf8"))
  .join("\n")
  // Comments may name the originals in art-source/.
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");
const published = files(IMAGES).map(f => basename(f));

describe("網站圖片：只有用得到的 WebP", () => {
  it("publishes no PNG originals", () => {
    expect(published.filter(f => !f.endsWith(".webp"))).toEqual([]);
  });
  it("uses every published picture", () => {
    const badges = new Set(BADGE_CODES.map(c => `${c.toLowerCase()}.webp`));
    expect(published.filter(f => !badges.has(f) && !code.includes(f))).toEqual([]);
  });
  it("has a file (same upper/lower case) for every picture the code names", () => {
    const named = [...code.matchAll(/["'`/(]([\w-]+\.(?:webp|png|jpe?g))/g)].map(m => m[1]);
    expect(named.length).toBeGreaterThan(30);
    expect([...new Set(named)].filter(f => !published.includes(f))).toEqual([]);
  });
});
