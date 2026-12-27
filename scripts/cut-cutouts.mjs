/**
 * node scripts/cut-cutouts.mjs [name…] (all, or only names containing one of
 * the words, e.g. `battle`) — art-source/{chicken,priestevil}.png (drawn on
 * white paper) → transparent WebP, art-source/portraits/*.png → the four square
 * class portraits with one margin, vfx-*.png → trimmed
 * overlays, battle/*.png → right-facing fighters standing on the bottom edge,
 * avatars/*.png → small squares, and castle.png → 16:9 WebP.
 *
 * Paper is flooded in from the border; soft pixels next to it (glow, line
 * edges) are un-mixed from white, so no pale halo is left on dark panels.
 */
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = path.join(ROOT, "art-source");
const OUT = path.join(ROOT, "client", "public", "images");
/** How far soft light may reach into the picture, in px. */
const SOFT = 26;
/** Class portraits: size in px, and how much of it the drawing fills. */
const SQUARE = 900;
const FILL = 0.96;
const BATTLE = 720;
const words = process.argv.slice(2);
const wanted = name => !words.length || words.some(w => name.includes(w));

/**
 * `pockets`: a point in each piece of paper the drawing closes in.
 * `glow`: [x0, y0, x1, y1] where golden light fades into the paper.
 * `glowRed`: the least red that still counts as light (lower for violet light).
 * `keep`: (x, y) → true where white is part of the drawing, never paper.
 * `trim`: outlined overlay, cropped to the drawing and `trim` px wide.
 * `square`: trim the drawing and centre it on a square with one even margin;
 * `stand` puts the feet on the bottom edge instead of centring them.
 */
async function cutout(name, { pockets, glow = [0, 0, 0, 0], glowRed = 225, keep, square = false, stand = false, trim = 0, out = name }) {
  if (!wanted(name)) return;
  const { data, info } = await sharp(path.join(SOURCE, `${name}.png`)).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const low = i => Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const paper = i => low(i) > 236;
  const inside = keep ? i => keep(i % w, Math.floor(i / w)) : null;
  const near = i => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter(n => n >= 0 && n < w * h);
  const depth = new Int16Array(w * h).fill(-1);
  if (inside) for (let i = 0; i < w * h; i++) if (inside(i)) depth[i] = 999;
  const flood = seeds => {
    const found = [];
    const stack = seeds.filter(i => depth[i] < 0 && paper(i));
    for (const i of stack) depth[i] = 0;
    while (stack.length) {
      const i = stack.pop();
      found.push(i);
      for (const n of near(i)) if (depth[n] < 0 && paper(n)) { depth[n] = 0; stack.push(n); }
    }
    return found;
  };
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  let edge = flood(border);
  // Paper closed in by the drawing (between staff and sleeve, under an arm).
  for (const [x, y] of pockets) edge = edge.concat(flood([y * w + x]));
  // Walk inwards through light pixels only: outlines stop the walk.
  const inGlow = i => {
    const x = i % w, y = Math.floor(i / w);
    return x >= glow[0] && y >= glow[1] && x < glow[2] && y < glow[3];
  };
  // Light that runs off the image edge starts there as well.
  const lit = border.filter(i => depth[i] < 0 && inGlow(i));
  for (const i of lit) depth[i] = 1;
  let ring = edge.concat(lit);
  const soft = [...lit];
  // Outlined class portraits only need their edge pixels cleaned.
  const reach = square || trim ? 3 : SOFT;
  for (let d = 1; d <= (square || glow[2] ? 80 : SOFT) && ring.length; d++) {
    const next = [];
    for (const i of ring) for (const n of near(i)) {
      // Golden light: follow it only while it gets stronger, up to the bright ring itself.
      const light = inGlow(n) && data[n * 3] > glowRed && low(n) <= low(i) + 3;
      if (depth[n] >= 0 || (d > reach && !light)) continue;
      depth[n] = d;
      soft.push(n);
      // Only white and violet light carries on; gold and hair stop it too.
      if (light || (low(n) > 70 && data[n * 3 + 2] >= data[n * 3 + 1])) next.push(n);
    }
    ring = next;
  }
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data.copy(rgba, i * 4, i * 3, i * 3 + 3);
    rgba[i * 4 + 3] = depth[i] === 0 ? 0 : 255;
  }
  for (const i of soft) {
    const a = 1 - low(i) / 255;
    for (let c = 0; c < 3; c++) rgba[i * 4 + c] = a ? Math.max(0, Math.min(255, Math.round(255 - (255 - data[i * 3 + c]) / a))) : 255;
    rgba[i * 4 + 3] = Math.round(a * 255);
  }
  let cut = sharp(rgba, { raw: { width: w, height: h, channels: 4 } });
  if (square) cut = await fitSquare(cut, rgba, w, h, stand);
  if (trim) cut = sharp(await cut.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png().toBuffer());
  const done = await cut.resize({ width: trim || (stand ? BATTLE : square ? SQUARE : 1000) }).webp({ quality: 86 }).toFile(path.join(OUT, `${out}.webp`));
  console.log(`${out}.webp ${done.width}×${done.height} ${Math.round(done.size / 1024)} KB`);
}

/** Crop to the drawing and pad it to a square: its longest side fills FILL of it. */
async function fitSquare(cut, rgba, w, h, stand) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] < 24) continue;
    const x = i % w, y = (i - x) / w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const side = Math.round(Math.max(cw, ch) / FILL);
  const left = Math.round((side - cw) / 2), top = stand ? side - ch : Math.round((side - ch) / 2);
  const png = await cut
    .extract({ left: x0, top: y0, width: cw, height: ch })
    .extend({ left, top, right: side - cw - left, bottom: side - ch - top, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return sharp(png);
}

/** Battle fighters: paper closed in by the drawing, and the light around the books. */
const BATTLE_CUT = {
  swordsman: { pockets: [] },
  mage: { glow: [740, 380, 1254, 700], glowRed: 200, pockets: [[690, 628]] },
  priest: { glow: [840, 50, 1254, 560], pockets: [[432, 69], [129, 597], [447, 703], [75, 677], [246, 744], [399, 739], [158, 805]] },
  "priest-evil": { pockets: [[680, 91], [477, 143], [880, 393], [784, 546], [260, 651], [148, 801], [209, 810], [80, 894], [261, 909], [249, 971], [222, 1127]] },
  assassin: { pockets: [] },
};
await cutout("chicken", { out: "characters/chicken", pockets: [] });
await cutout("priestevil", {
  out: "characters/portraits/priestevil",
  pockets: [[377, 262], [945, 588], [286, 736], [954, 734], [907, 487], [994, 581], [415, 805], [851, 822]],
});
await cutout("portraits/swordsman", { out: "characters/portraits/swordsman", square: true, pockets: [[296, 473]] });
await cutout("portraits/mage", { out: "characters/portraits/mage", square: true, pockets: [[753, 447], [993, 150]] });
await cutout("portraits/priest", {
  out: "characters/portraits/priest",
  square: true,
  glow: [380, 0, 860, 135],
  pockets: [[643, 63], [300, 656], [960, 668], [246, 828], [978, 804], [338, 947], [897, 944]],
});
await cutout("portraits/assassin", { out: "characters/portraits/assassin", square: true, pockets: [[422, 746]] });
await cutout("vfx-africa-cloud", { out: "vfx/vfx-africa-cloud", trim: 480, pockets: [] });
await cutout("vfx-europe-halo", { out: "vfx/vfx-europe-halo", trim: 600, pockets: [[627, 660]] });
await cutout("vfx-white-plate", { out: "vfx/vfx-white-plate", trim: 480, pockets: [] });
/** Battle status and event art: `glow` for the ones with soft light round them. */
const ALL = [0, 0, 1254, 1254];
const FX_CUT = {
  shield: {},
  poison: {},
  stun: { glow: ALL },
  freeze: {},
  burn: {},
  smoke: {},
  invincible: { glow: ALL, pockets: [[603, 306]] },
  sunglasses: {},
  "goddess-sleep": {},
  "divine-burst": {
    glow: ALL,
    glowRed: 150,
    pockets: [[626, 74]],
    // The white heart of the four-pointed star (tips 600 px out, waist 148).
    keep: (x, y) => {
      const [far, close] = [Math.abs(x - 627), Math.abs(y - 627)].sort((a, b) => b - a);
      return close * 452 + far * 148 < 600 * 148;
    },
  },
  "persuade-win": { glow: ALL, glowRed: 150 },
  "persuade-fail": {},
  "persuade-chat": {},
  "mask-glow": { glow: ALL, glowRed: 200, pockets: [[398, 506], [766, 541], [525, 842]] },
  "egg-splat": {},
};
for (const [id, cut] of Object.entries(FX_CUT)) await cutout(`vfx-${id}`, { out: `vfx/vfx-${id}`, trim: 480, pockets: [], ...cut });
for (const id of ["swordsman", "mage", "priest", "priest-evil", "assassin"])
  await cutout(`battle/${id}-battle`, { square: true, stand: true, ...BATTLE_CUT[id] });
// Avatars keep their painted backdrop: they fill small square frames.
for (const id of ["swordsman", "mage", "priest", "priestevil", "assassin"]) {
  if (!wanted(`avatars/${id}`)) continue;
  const done = await sharp(path.join(SOURCE, "avatars", `${id}.png`)).resize(320, 320).webp({ quality: 84 }).toFile(path.join(OUT, "characters", "avatars", `${id}.webp`));
  console.log(`characters/avatars/${id}.webp ${done.width}×${done.height} ${Math.round(done.size / 1024)} KB`);
}
if (wanted("castle")) {
  const castle = await sharp(path.join(SOURCE, "castle.png")).resize(1600, 900, { fit: "cover" }).webp({ quality: 82 }).toFile(path.join(OUT, "backgrounds", "castle.webp"));
  console.log(`castle.webp ${castle.width}×${castle.height} ${Math.round(castle.size / 1024)} KB`);
}
