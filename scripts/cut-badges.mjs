/**
 * node scripts/cut-badges.mjs — cut the medal art in art-source/ACH-*.png into
 * client/public/images/icons/badges/ach-XX.webp: white paper removed, leftovers of
 * neighbouring stickers dropped, one even white sticker edge, one visual size.
 *
 * ACH-sheet-1.png and ACH-sheet-2.png hold four medals each; every other file
 * holds the medal it is named after (badge-*.png: the 嘴遁系列, no number).
 * Names after the command cut only those files: node scripts/cut-badges.mjs badge-ch1-persuade
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = path.join(ROOT, "art-source");
const OUT = path.join(ROOT, "client", "public", "images", "icons", "badges");

/** Sheets, read left→right, top→bottom. */
const SHEETS = {
  "ACH-sheet-1.png": ["ach-01", "ach-02", "ach-33", "ach-34"],
  "ACH-sheet-2.png": ["ach-31", "ach-32", "ach-35", "ach-36"],
};
const SIZE = 256;
/** Longest side, and the side of the square with the same area, of the art. */
const MAX_SIDE = 244;
const TARGET = 222;
const EDGE = 5;

/** Paper: bright and colourless (the sticker's own border and shadow included). */
const isPaper = (r, g, b) => Math.min(r, g, b) > 172 && Math.max(r, g, b) - Math.min(r, g, b) < 16;

/** Marks everything the white outside can reach. */
function outside(data, w, h) {
  const out = new Uint8Array(w * h);
  const stack = [];
  const visit = i => {
    if (!out[i] && isPaper(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])) {
      out[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    if (x) visit(i - 1);
    if (x < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  return out;
}

/** Connected pieces of art, with their box and size. */
function pieces(data, out, w, h) {
  const label = new Int32Array(w * h);
  const list = [];
  for (let start = 0; start < w * h; start++) {
    if (out[start] || label[start]) continue;
    const id = list.length + 1;
    const p = { id, area: 0, ink: 0, x0: w, y0: h, x1: 0, y1: 0 };
    const stack = [start];
    label[start] = id;
    while (stack.length) {
      const i = stack.pop();
      const x = i % w, y = (i - x) / w;
      p.area++;
      const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
      if (Math.min(r, g, b) < 120 || Math.max(r, g, b) - Math.min(r, g, b) > 60) p.ink++;
      p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x);
      p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (!out[n] && !label[n]) { label[n] = id; stack.push(n); }
      }
    }
    list.push(p);
  }
  return { label, list };
}

async function cut(file, names) {
  const { data, info } = await sharp(path.join(SOURCE, file)).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const { label, list } = pieces(data, outside(data, w, h), w, h);
  const per = names.length === 4 ? 2 : 1;
  for (const [n, name] of names.entries()) {
    const cell = p => Math.floor(((p.x0 + p.x1) / 2 / w) * per) + per * Math.floor(((p.y0 + p.y1) / 2 / h) * per);
    const mine = list.filter(p => cell(p) === n);
    const main = Math.max(...mine.map(p => p.area));
    // Crumbs, bits of grey shadow, and slivers of the next sticker that stick in from the image edge.
    const keep = mine.filter(p => {
      const atEdge = p.x0 === 0 || p.y0 === 0 || p.x1 === w - 1 || p.y1 === h - 1;
      return p.area > 40 && p.ink > p.area * 0.15 && !(atEdge && p.area < main * 0.02);
    });
    const ids = new Set(keep.map(p => p.id));
    const x0 = Math.min(...keep.map(p => p.x0)), x1 = Math.max(...keep.map(p => p.x1));
    const y0 = Math.min(...keep.map(p => p.y0)), y1 = Math.max(...keep.map(p => p.y1));
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const rgba = Buffer.alloc(cw * ch * 4, 255);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const from = (y + y0) * w + x + x0, to = (y * cw + x) * 4;
      if (ids.has(label[from])) data.copy(rgba, to, from * 3, from * 3 + 3);
      else rgba[to + 3] = 0;
    }
    const scale = Math.min(TARGET / Math.sqrt(cw * ch), MAX_SIDE / Math.max(cw, ch));
    const tw = Math.round(cw * scale), th = Math.round(ch * scale);
    const left = Math.round((SIZE - tw) / 2), top = Math.round((SIZE - th) / 2);
    const art = await sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } })
      .resize(tw, th, { fit: "fill" })
      .extend({ left, top, right: SIZE - tw - left, bottom: SIZE - th - top, background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .raw().toBuffer();
    // The even white edge: the art's own shape, grown by EDGE px.
    const edge = Buffer.alloc(SIZE * SIZE * 4, 255);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      let a = 0;
      for (let dy = -EDGE; dy <= EDGE; dy++) for (let dx = -EDGE; dx <= EDGE; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
        const soft = Math.max(0, Math.min(1, EDGE + 0.5 - Math.hypot(dx, dy)));
        a = Math.max(a, art[(ny * SIZE + nx) * 4 + 3] * soft);
      }
      edge[(y * SIZE + x) * 4 + 3] = a;
    }
    const raw = { width: SIZE, height: SIZE, channels: 4 };
    await sharp(edge, { raw }).composite([{ input: art, raw }]).webp({ quality: 88 }).toFile(path.join(OUT, `${name}.webp`));
    console.log(`${file} → icons/badges/${name}.webp  art ${tw}×${th}`);
  }
}

const only = process.argv.slice(2);
const wanted = f => /^(ACH|badge)-.*\.png$/.test(f) && (!only.length || only.includes(f.replace(/\.png$/, "")));
for (const file of fs.readdirSync(SOURCE).filter(wanted).sort()) {
  await cut(file, SHEETS[file] ?? [file.replace(/\.png$/, "").toLowerCase()]);
}
