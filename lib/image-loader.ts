/**
 * next/image loader for the static export: there's no image optimiser on GitHub Pages, so
 * portfolio images come in three pre-made sizes (scripts/image-variants.mjs writes
 * name.w640.ext and name.w1080.ext next to each original) and this picks the smallest one
 * that covers the width the browser asked for. Everything else is served as-is.
 */
const SIZED = /^\/portfolio\/.+\.(webp|jpe?g|png)$/i;

export default function staticImageLoader({ src, width }: { src: string; width: number }) {
  if (/^https?:\/\//.test(src)) return src;
  let file = src;
  if (SIZED.test(src) && !/\.w\d+\.\w+$/.test(src)) {
    const w = width <= 640 ? 640 : width <= 1080 ? 1080 : 0;
    if (w) file = src.replace(/\.(\w+)$/, `.w${w}.$1`);
  }
  // The width query keeps each srcset entry distinct; the version changes on every deploy,
  // so browsers never keep a replaced screenshot.
  const v = process.env.NEXT_PUBLIC_ASSET_VERSION;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${file}?w=${width}${v ? `&v=${v}` : ""}`;
}
