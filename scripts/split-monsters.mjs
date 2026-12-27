/**
 * pnpm run art:monsters — art-source/monsters{,-ch2,-ch3}-sheet.png (3×3, a gold
 * frame round every tile) → 27 single pictures in client/public/images/monsters/,
 * frame cut off and turned to face left, because foes stand on the right of the
 * battle stage. Also writes the turned tiles back as 3×3 sheets for checking:
 * art-source/monsters-flipped/ (not shipped).
 *
 * The tiles are not exactly a third of the sheet, so FRAMES holds the measured
 * centre of each frame line: [left, right] per column, [top, bottom] per row.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = path.join(ROOT, "art-source");
const OUT = path.join(ROOT, "client", "public", "images", "monsters");
const CHECK = path.join(SOURCE, "monsters-flipped");
/** Cut this far inside the frame line; the round corners remove its ornaments. */
const INSET = 10;
const CORNER = 60;
/** Drawn facing left already: turning these would show the hero their back. */
const FACES_LEFT = new Set(["knight"]);

const SHEETS = [
  {
    file: "monsters-sheet",
    cols: [[7, 412], [424, 829], [842, 1246]],
    rows: [[8, 393], [406, 800], [813, 1244]],
    names: ["goblin", "slime", "skeleton", "wolf", "rooster", "wraith", "gargoyle", "knight", "kingguard"],
  },
  {
    file: "monsters-ch2-sheet",
    cols: [[3, 414], [421, 832], [838, 1251]],
    rows: [[4, 389], [396, 776], [782, 1248]],
    names: ["duckslime", "monkey", "toad", "eggslime", "oni", "deer", "tanuki", "duckking", "foxboss"],
  },
  {
    file: "monsters-ch3-sheet",
    cols: [[4, 414], [422, 832], [839, 1249]],
    rows: [[5, 411], [419, 827], [835, 1248]],
    names: ["maid", "letterbat", "cakemimic", "heartknight", "pillowghost", "cerberus", "secretary", "general", "satanboss"],
  },
];

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(CHECK, { recursive: true });
for (const { file, cols, rows, names } of SHEETS) {
  const cell = { w: 420, h: 460 };
  const tiles = [];
  for (const [i, name] of names.entries()) {
    const [left, right] = cols[i % 3];
    const [top, bottom] = rows[Math.floor(i / 3)];
    const width = right - left - INSET * 2;
    const height = bottom - top - INSET * 2;
    const corners = Buffer.from(
      `<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${CORNER}"/></svg>`
    );
    const cut = sharp(path.join(SOURCE, `${file}.png`)).extract({ left: left + INSET, top: top + INSET, width, height });
    if (!FACES_LEFT.has(name)) cut.flop();
    const tile = await cut.ensureAlpha().composite([{ input: corners, blend: "dest-in" }]).png().toBuffer();
    const { size } = await sharp(tile).webp({ quality: 88 }).toFile(path.join(OUT, `${name}.webp`));
    console.log(`${name}.webp ${width}×${height} ${Math.round(size / 1024)} KB${FACES_LEFT.has(name) ? " (already faced left)" : ""}`);
    tiles.push({
      input: tile,
      left: (i % 3) * cell.w + Math.round((cell.w - width) / 2),
      top: Math.floor(i / 3) * cell.h + Math.round((cell.h - height) / 2),
    });
  }
  await sharp({ create: { width: cell.w * 3, height: cell.h * 3, channels: 4, background: "#1a1230" } })
    .composite(tiles)
    .webp({ quality: 95 })
    .toFile(path.join(CHECK, `${file}-flipped.webp`));
}

// 空手道公雞宗師 (Boss) has a cut-out of its own; it is drawn facing right as well.
await sharp(path.join(OUT, "..", "characters", "chicken.webp")).flop().webp({ quality: 90 }).toFile(path.join(OUT, "chickenboss.webp"));
console.log("chickenboss.webp (from chicken.webp)");
