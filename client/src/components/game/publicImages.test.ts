import { readFileSync, readdirSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BADGE_CODES, EXTRA_BADGES } from "./badges";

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
const paths = files(IMAGES).map(f => relative(IMAGES, f).replaceAll("\\", "/"));
const published = paths.map(f => basename(f));
/** One folder per kind of picture; a new kind gets its own line here. */
const FOLDERS = [
  "backgrounds",
  "battle",
  "characters",
  "characters/avatars",
  "characters/portraits",
  "icons/badges",
  "icons/skills",
  "monsters",
  "story",
  "vfx",
];

describe("網站圖片：只有用得到的 WebP", () => {
  it("publishes no PNG originals", () => {
    expect(published.filter(f => !f.endsWith(".webp"))).toEqual([]);
  });
  it("uses every published picture", () => {
    const badges = new Set([...BADGE_CODES, ...EXTRA_BADGES].map(c => `${c.toLowerCase()}.webp`));
    expect(published.filter(f => !badges.has(f) && !code.includes(f))).toEqual([]);
  });
  it("has a file (same upper/lower case) for every picture the code names", () => {
    const named = [...code.matchAll(/["'`/(]([\w-]+\.(?:webp|png|jpe?g))/g)].map(m => m[1]);
    expect(named.length).toBeGreaterThan(30);
    expect([...new Set(named)].filter(f => !published.includes(f))).toEqual([]);
  });
  it("files every picture under its category, none loose or twice", () => {
    expect([...new Set(paths.map(f => f.slice(0, Math.max(0, f.lastIndexOf("/")))))].sort()).toEqual(FOLDERS);
    expect(paths.filter(f => basename(f).startsWith("vfx-") !== f.startsWith("vfx/"))).toEqual([]);
    expect(paths.filter(f => /^(cg|intro|end|true-ending)-/.test(basename(f)) && !f.startsWith("story/"))).toEqual([]);
  });
  it("asks for each picture in the folder it is in", () => {
    const inFolder = { image: "", endingCg: "story/", monster: "monsters/", sheet: "icons/skills/" };
    const asked = [...code.matchAll(/\b(image|endingCg|monster|sheet)\("([^"]+\.webp)"/g)].map(
      m => inFolder[m[1] as keyof typeof inFolder] + m[2]
    );
    expect(asked.length).toBeGreaterThan(80);
    expect([...new Set(asked)].filter(f => !paths.includes(f))).toEqual([]);
    const drawn = paths.filter(f => !f.startsWith("icons/badges/"));
    expect(drawn.filter(f => !asked.includes(f))).toEqual([]);
  });
});
