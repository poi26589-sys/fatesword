/**
 * pnpm run art — turn the PNG art you drop into client/public/images/ into
 * web-sized WebP files the game loads, and move the PNG originals to
 * art-source/ (kept in git, but not deployed, so the Pages site stays light).
 *
 * - Portraits (swordsman / mage / cleric / assassin.png) → images/portraits/*.webp
 *   (cleric is the priest).
 * - Story art (intro-1-kidnap, intro-2-princess, goddess-smug,
 *   ending-human-couple) → images/story/*.webp, wherever you dropped them.
 * - Skill sheets in images/skills/ → images/skills/*.webp
 * Re-running is safe: a PNG is only processed when it is in public/.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "client", "public", "images");
const SOURCE = path.join(ROOT, "art-source");

const PORTRAITS = { swordsman: "swordsman", mage: "mage", cleric: "priest", priest: "priest", assassin: "assassin" };
const STORY = new Set(["intro-1-kidnap", "intro-2-princess", "goddess-smug", "ending-human-couple"]);

function targetFor(rel) {
  const base = path.basename(rel, ".png");
  if (STORY.has(base)) return { out: `story/${base}.webp`, width: 1600, quality: 80 };
  if (rel.startsWith("skills/")) return { out: `skills/${base}.webp`, width: 1024, quality: 84 };
  if (PORTRAITS[base]) return { out: `portraits/${PORTRAITS[base]}.webp`, width: 900, quality: 82 };
  return { out: rel.replace(/\.png$/, ".webp"), width: 1600, quality: 80 };
}

function pngs(dir, prefix = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return pngs(path.join(dir, entry.name), rel);
    return entry.name.toLowerCase().endsWith(".png") ? [rel] : [];
  });
}

const found = pngs(PUBLIC);
if (!found.length) console.log("No PNG art in client/public/images — nothing to do.");
for (const rel of found) {
  const src = path.join(PUBLIC, rel);
  const { out, width, quality } = targetFor(rel);
  const dest = path.join(PUBLIC, out);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(dest);
  const keep = path.join(SOURCE, rel);
  fs.mkdirSync(path.dirname(keep), { recursive: true });
  fs.renameSync(src, keep);
  const kb = n => `${Math.round(n / 1024)} KB`;
  console.log(`${rel} (${kb(fs.statSync(keep).size)}) → images/${out} (${kb(fs.statSync(dest).size)})`);
}
