// Creates smaller copies of every portfolio image (name.w640.ext and name.w1080.ext) so the
// image loader can serve a size that fits the screen instead of the full original.
// Safe to run repeatedly: existing, up to date variants are skipped.
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve("public/portfolio");
const WIDTHS = [640, 1080];
const IMAGE = /\.(webp|jpe?g|png)$/i;
const VARIANT = /\.w\d+\.(webp|jpe?g|png)$/i;

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (IMAGE.test(e.name) && !VARIANT.test(e.name)) yield p;
  }
}

let made = 0;
for await (const file of walk(ROOT)) {
  const src = await stat(file);
  const ext = path.extname(file).slice(1).toLowerCase();
  for (const w of WIDTHS) {
    const out = file.replace(/\.(\w+)$/, `.w${w}.$1`);
    const done = await stat(out).catch(() => null);
    if (done && done.mtimeMs >= src.mtimeMs) continue;
    let img = sharp(file).resize({ width: w, withoutEnlargement: true });
    img = ext === "webp" ? img.webp({ quality: 78 }) : ext === "png" ? img.png({ compressionLevel: 9 }) : img.jpeg({ quality: 80, mozjpeg: true });
    await img.toFile(out);
    made++;
  }
}
console.log(`image variants: ${made} written`);
