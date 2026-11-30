/**
 * Renders gaic.now visuals to PNG and serves them to Slack, Teams and Google Chat.
 *
 * register(visual) stores the visual spec under an unguessable id and returns
 * `${PUBLIC_URL}/v/<id>.png` straight away (renderers stay synchronous). The PNG is rendered in the
 * background, and on demand if the platform fetches it first, then cached on disk.
 * Rendering uses headless Chromium through Playwright (an optional dependency): one shared browser,
 * one page per image, 1000 CSS px wide at 2x. Fonts are embedded from @fontsource.
 *
 * Env: GAIC_IMAGES=off to send text cards instead, GAIC_IMAGE_TTL_DAYS (default 30),
 * GAIC_CHROMIUM_PATH to point Playwright at an installed Chromium.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { visualHtml } from './templates.js';

const require = createRequire(import.meta.url);

let fontCssCache = null;
/** @font-face rules with the brand fonts inlined (Outfit 600-800, Inter 400-700). */
export function fontCss() {
  if (fontCssCache != null) return fontCssCache;
  const faces = [['outfit', 'Outfit', [600, 700, 800]], ['inter', 'Inter', [400, 500, 600, 700]]];
  let css = '';
  for (const [pkg, family, weights] of faces) {
    for (const w of weights) {
      try {
        const file = require.resolve(`@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`);
        css += `@font-face{font-family:${family};font-weight:${w};font-style:normal;src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')}) format("woff2")}`;
      } catch { /* font package missing: the system font is used */ }
    }
  }
  fontCssCache = css;
  return css;
}

let browserPromise = null;
async function browser() {
  if (!browserPromise) {
    browserPromise = (async () => {
      let pw;
      for (const name of ['playwright', 'playwright-core']) {
        try { pw = await import(name); break; } catch { try { pw = require(name); break; } catch { /* try the next */ } }
      }
      if (!pw) throw new Error('Image rendering needs the playwright-core package and a Chromium (see docs/05-contextual-images.md)');
      const chromium = pw.chromium || pw.default?.chromium;
      return chromium.launch({ ...(process.env.GAIC_CHROMIUM_PATH ? { executablePath: process.env.GAIC_CHROMIUM_PATH } : {}), args: ['--no-sandbox', '--font-render-hinting=none'] });
    })().catch((e) => { browserPromise = null; throw e; });
  }
  return browserPromise;
}

/** Render one visual to a PNG buffer. */
export async function renderPng(visual, { names, org, scale = 2 } = {}) {
  const b = await browser();
  const page = await b.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: scale });
  try {
    await page.setContent(visualHtml(visual, { names, org, fontCss: fontCss() }), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    return await page.locator('.gv').screenshot({ type: 'png' });
  } finally {
    await page.close();
  }
}

export async function closeRenderer() {
  if (browserPromise) { const b = await browserPromise.catch(() => null); browserPromise = null; await b?.close(); }
}

/** Image store + Express route. */
export function createVisualService({ dir = path.join(process.env.GAIC_DATA_DIR || './data', 'visuals'), publicUrl = process.env.PUBLIC_URL || '', secret = process.env.SIGNUP_SECRET || process.env.SLACK_STATE_SECRET || 'gaic-dev-visual-secret', ttlDays = Number(process.env.GAIC_IMAGE_TTL_DAYS || 30) } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const rendering = new Map();
  const file = (id, ext) => path.join(dir, `${id}.${ext}`);

  async function ensurePng(id) {
    if (fs.existsSync(file(id, 'png'))) return file(id, 'png');
    if (!rendering.has(id)) {
      rendering.set(id, (async () => {
        const { visual, names, org } = JSON.parse(fs.readFileSync(file(id, 'json'), 'utf8'));
        const png = await renderPng(visual, { names, org });
        fs.writeFileSync(file(id, 'png'), png);
        return file(id, 'png');
      })().finally(() => rendering.delete(id)));
    }
    return rendering.get(id);
  }

  /** Store a visual and return its public PNG address. Same visual, same address. */
  function register(visual, { names, org, render = true } = {}) {
    const json = JSON.stringify({ visual, names: names || {}, org: org || null });
    const id = crypto.createHmac('sha256', secret).update(json).digest('base64url').slice(0, 32);
    if (!fs.existsSync(file(id, 'json'))) fs.writeFileSync(file(id, 'json'), json);
    if (render) ensurePng(id).catch((e) => console.error('[visuals] render failed', e.message));
    return `${publicUrl.replace(/\/$/, '')}/v/${id}.png`;
  }

  /** GET /v/:id.png */
  async function route(req, res) {
    const id = String(req.params.id || '').replace(/\.png$/, '');
    if (!/^[A-Za-z0-9_-]{32}$/.test(id) || !fs.existsSync(file(id, 'json'))) return res.status(404).end();
    const age = (Date.now() - fs.statSync(file(id, 'json')).mtimeMs) / 864e5;
    if (age > ttlDays) return res.status(410).end();
    try {
      const p = await ensurePng(id);
      res.set('Cache-Control', 'public, max-age=86400, immutable').type('png').send(fs.readFileSync(p));
    } catch (e) {
      console.error('[visuals]', e.message);
      res.status(500).end();
    }
  }

  return { register, route, ensurePng, dir };
}
