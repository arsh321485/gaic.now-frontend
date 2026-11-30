// Logo source of truth: the gaic.now mark (a framed "Ai" with a spark breaking the frame)
// and the wordmark (g·ai·c.now with "ai" highlighted). Used by the build scripts and to
// export public/brand/*.svg. Run: node scripts/brand-assets.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const C = { cob: '#2140ff', ink: '#0d1433', mint: '#3dffc0', mintInk: '#04261b', white: '#ffffff' };

const A = 'M30 88L43 42H53L66 88H57L54.2 78H41.8L39 88ZM44 70H52L48 55Z';
const SPARK = (cx, cy, r) => `M${cx} ${cy - r}C${cx + r * 0.09} ${cy - r * 0.36} ${cx + r * 0.36} ${cy - r * 0.09} ${cx + r} ${cy}C${cx + r * 0.36} ${cy + r * 0.09} ${cx + r * 0.09} ${cy + r * 0.36} ${cx} ${cy + r}C${cx - r * 0.09} ${cy + r * 0.36} ${cx - r * 0.36} ${cy + r * 0.09} ${cx - r} ${cy}C${cx - r * 0.36} ${cy - r * 0.09} ${cx - r * 0.09} ${cy - r * 0.36} ${cx} ${cy - r}Z`;

// The framed "Ai" symbol. It stands in for the letters "ai" in the wordmark, and alone it is the app icon.
// The frame opens at its top-right corner, where the spark sits.
const FRAME = 'M74 24H35A17 17 0 0 0 18 41V87A17 17 0 0 0 35 104H79A17 17 0 0 0 96 87V47';
export const GLYPH_VIEWBOX = '13 2 108 108';

/** The symbol's inner shapes; color applies to frame and letters, spark to the spark and the i's dot. */
export function glyphShapes({ color = 'currentColor', spark = 'currentColor' } = {}) {
  return `<path d="${FRAME}" fill="none" stroke="${color}" stroke-width="7.5" stroke-linecap="round"/><path d="${A}" fill="${color}"/><rect x="72" y="58" width="9.5" height="30" rx="1.5" fill="${color}"/><circle cx="76.75" cy="47" r="5.8" fill="${spark}"/><path d="${SPARK(97, 24, 19)}" fill="${spark}"/>`;
}
export const glyphSvg = (opts = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${GLYPH_VIEWBOX}"${opts.cls ? ` class="${opts.cls}"` : ''} aria-hidden="true" focusable="false">${glyphShapes(opts)}</svg>`;

/** App icon: the symbol on a cobalt tile ('tile'), or the bare symbol in ink ('mono'). */
export function markSvg({ variant = 'tile', size } = {}) {
  const sz = size ? ` width="${size}" height="${size}"` : '';
  if (variant === 'mono') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${GLYPH_VIEWBOX}"${sz} role="img" aria-label="gaic.now">${glyphShapes({ color: C.ink, spark: C.ink })}</svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"${sz} role="img" aria-label="gaic.now"><rect width="120" height="120" rx="28" fill="${C.cob}"/><g transform="translate(6 7) scale(.9)">${glyphShapes({ color: C.white, spark: C.mint })}</g></svg>`;
}

/** The spark on its own, centred on 0,0 with radius 1 (for the HTML wordmark). */
export const sparkSvg = (cls = 'gsp') => `<svg class="${cls}" viewBox="-1.05 -1.05 2.1 2.1" aria-hidden="true" focusable="false"><path d="${SPARK(0, 0, 1)}" fill="currentColor"/></svg>`;

/**
 * Horizontal logo: "gaic" framed in a box like the Ai symbol (spark at the open top-right corner,
 * "ai" in the accent colour), then ".now", then the tagline.
 * Advances are Outfit ExtraBold at 58px, measured in a browser (scripts/brand-measure.cjs).
 */
const W = { g: 34.1, ai: 50.9, gaic: 114.1, now: 131.1 };
export function logoSvg({ theme = 'light' } = {}) {
  const ink = theme === 'dark' ? C.white : C.ink;
  const sub = theme === 'dark' ? '#c9d0f5' : '#4b557a';
  const acc = theme === 'dark' ? C.mint : C.cob;
  const font = "Outfit, 'Avenir Next', 'Segoe UI', system-ui, sans-serif";
  const L = 6, T = 24, pad = 13, r = 18, gap = 28;
  const R = L + pad * 2 + W.gaic, B = 104, tx = L + pad, base = 80;
  const frame = `M${R - gap} ${T}H${L + r}A${r} ${r} 0 0 0 ${L} ${T + r}V${B - r}A${r} ${r} 0 0 0 ${L + r} ${B}H${R - r}A${r} ${r} 0 0 0 ${R} ${B - r}V${T + gap}`;
  const nowX = R + 8;
  const width = Math.ceil(nowX + W.now + 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 146" role="img" aria-label="gaic.now, Get AI Compliant Now"><path d="${frame}" fill="none" stroke="${acc}" stroke-width="6.5" stroke-linecap="round"/><path d="${SPARK(R - 2, T + 2, 17)}" fill="${acc}"/><g font-family="${font}" font-weight="800" font-size="58"><text x="${tx}" y="${base}" fill="${ink}">g<tspan fill="${acc}">ai</tspan>c</text><text x="${nowX}" y="${base}" fill="${ink}">.now</text></g><text x="${L + 2}" y="136" font-family="Inter, 'Segoe UI', system-ui, sans-serif" font-weight="600" font-size="17" fill="${sub}">Get <tspan font-weight="800" fill="${ink}">AI</tspan> Compliant Now</text></svg>`;
}

export const markDataUri = (opts) => `data:image/svg+xml,${encodeURIComponent(markSvg(opts))}`;

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'brand');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'gaic-mark.svg'), markSvg());
  fs.writeFileSync(path.join(dir, 'gaic-mark-mono.svg'), markSvg({ variant: 'mono' }));
  fs.writeFileSync(path.join(dir, 'gaic-logo.svg'), logoSvg());
  fs.writeFileSync(path.join(dir, 'gaic-logo-dark.svg'), logoSvg({ theme: 'dark' }));
  console.log('public/brand/*.svg written');
}
