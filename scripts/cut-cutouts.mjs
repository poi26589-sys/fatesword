/**
 * node scripts/cut-cutouts.mjs — art-source/{chicken,priestevil}.png (drawn on
 * white paper) → transparent WebP, and castle.png → 16:9 WebP.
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

async function cutout(name, { pockets }) {
  const { data, info } = await sharp(path.join(SOURCE, `${name}.png`)).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const low = i => Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const paper = i => low(i) > 236;
  const near = i => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter(n => n >= 0 && n < w * h);
  const depth = new Int16Array(w * h).fill(-1);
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
  let ring = edge;
  const soft = [];
  for (let d = 1; d <= SOFT && ring.length; d++) {
    const next = [];
    for (const i of ring) for (const n of near(i)) {
      if (depth[n] >= 0) continue;
      depth[n] = d;
      soft.push(n);
      // Only white and violet light carries on; gold and hair stop it too.
      if (low(n) > 70 && data[n * 3 + 2] >= data[n * 3 + 1]) next.push(n);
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
  const done = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).resize({ width: 1000 }).webp({ quality: 86 }).toFile(path.join(OUT, `${name}.webp`));
  console.log(`${name}.webp ${done.width}×${done.height} ${Math.round(done.size / 1024)} KB`);
}

await cutout("chicken", { pockets: [] });
await cutout("priestevil", {
  pockets: [[377, 262], [945, 588], [286, 736], [954, 734], [907, 487], [994, 581], [415, 805], [851, 822]],
});
const castle = await sharp(path.join(SOURCE, "castle.png")).resize(1600, 900, { fit: "cover" }).webp({ quality: 82 }).toFile(path.join(OUT, "castle.webp"));
console.log(`castle.webp ${castle.width}×${castle.height} ${Math.round(castle.size / 1024)} KB`);
