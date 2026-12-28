/**
 * pnpm run art — turn the PNG art you drop into client/public/images/ into
 * web-sized WebP files the game loads, and move the PNG originals to
 * art-source/ (kept in git, but not deployed, so the Pages site stays light).
 *
 * - Class portraits are cut-outs: put them in art-source/portraits/ and run
 *   scripts/cut-cutouts.mjs instead (this script leaves them alone).
 * - Story art (intro-*, goddess-*, ending-*, end-*, cg-end-*, e.g. intro-2a-fakecry,
 *   cg-end-a) → images/story/*.webp, wherever you dropped them.
 * - Medals (badge-*) still have their white paper: they are cut out by
 *   scripts/cut-badges.mjs → images/icons/badges/*.webp.
 * - Everything else goes to the folder its name says (FOLDERS below):
 *   vfx-* → vfx/, map-* → backgrounds/, skills-* → icons/skills/, *-battle → battle/…
 *   A PNG dropped inside a folder stays in that folder; one no rule knows is
 *   skipped with a message, so nothing ends up loose in images/.
 * Re-running is safe: a PNG is only processed when it is in public/.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "client", "public", "images");
const SOURCE = path.join(ROOT, "art-source");

const PORTRAITS = ["swordsman", "mage", "priest", "assassin"];
/** File name → folder in images/. */
const FOLDERS = [
  [/^(intro|goddess|ending|cg|true-ending|end)-|-cg$/, "story"],
  [/^vfx-/, "vfx"],
  [/^skills-/, "icons/skills"],
  [/^(map|bg)-|^(castle|title-cover|shrine-dice-altar)$/, "backgrounds"],
  [/-battle$/, "battle"],
  [/^(codex-characters|merchant-goblin|chicken)$/, "characters"],
];

function targetFor(rel) {
  const base = path.basename(rel, ".png");
  const folder = FOLDERS.find(([name]) => name.test(base))?.[1] ?? (rel.includes("/") ? path.posix.dirname(rel) : null);
  if (!folder) return null;
  const size = { "icons/skills": { width: 1024, quality: 84 }, vfx: { width: 1024, quality: 86 } }[folder];
  return { out: `${folder}/${base}.webp`, ...(size ?? { width: 1600, quality: 80 }) };
}

function pngs(dir, prefix = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return pngs(path.join(dir, entry.name), rel);
    return entry.name.toLowerCase().endsWith(".png") ? [rel] : [];
  });
}

const found = pngs(PUBLIC).filter(rel => !PORTRAITS.includes(path.basename(rel, ".png")));
if (!found.length) console.log("No PNG art in client/public/images — nothing to do.");
const badges = [];
for (const rel of found) {
  const src = path.join(PUBLIC, rel);
  if (/^badge-/.test(path.basename(rel))) {
    fs.renameSync(src, path.join(SOURCE, path.basename(rel)));
    badges.push(path.basename(rel, ".png"));
    continue;
  }
  const target = targetFor(rel);
  if (!target) {
    console.log(`${rel}: no folder for this name — put it in one (vfx/, story/, icons/…) and run again.`);
    continue;
  }
  const { out, width, quality } = target;
  const dest = path.join(PUBLIC, out);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(dest);
  const keep = path.join(SOURCE, rel);
  fs.mkdirSync(path.dirname(keep), { recursive: true });
  fs.renameSync(src, keep);
  const kb = n => `${Math.round(n / 1024)} KB`;
  if (out.startsWith("vfx/")) console.log("  effect art still has its paper: add it to FX_CUT in scripts/cut-cutouts.mjs and run that.");
  console.log(`${rel} (${kb(fs.statSync(keep).size)}) → images/${out} (${kb(fs.statSync(dest).size)})`);
}
if (badges.length)
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "cut-badges.mjs"), ...badges], { stdio: "inherit" });
