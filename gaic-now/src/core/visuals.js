/**
 * Image-first presentation.
 *
 * Principle: anything gaic.now sends that needs no input from the person is delivered as an
 * image, so it can be laid out and styled freely (Slack, Teams and Google Chat cards are limited).
 * Cards keep only the interactive parts: buttons and forms.
 *
 * `imageFirst(res)` turns a neutral response ({text, blocks}) into
 *   { ...res, blocks: [ { type: 'image', visual, alt }, ...action rows ], textBlocks }
 * where `visual` is a small JSON spec ({ kind, title, ... }) that src/visuals/templates.js turns
 * into HTML and src/visuals/service.js renders to a PNG. `textBlocks` keeps the original blocks
 * as a text fallback (accessibility, or when images are switched off).
 *
 * Cards can attach their own `visual` (report, assessment, digest, alert, ISO readiness, region
 * briefing, region scores, policy) with structured data for a purpose-built layout. Everything
 * else gets the generic `card` layout built from its blocks.
 */

const INFO = new Set(['header', 'section', 'facts', 'context', 'divider']);

/** A one-line acknowledgement stays as text; everything richer becomes an image. */
export const ACK_MAX_CHARS = 140;

const plain = (s) => String(s ?? '')
  .replace(/<@([^>|]+)(?:\|[^>]*)?>/g, 'a teammate')
  .replace(/\*\*(.+?)\*\*/g, '$1')
  .replace(/`([^`]+)`/g, '$1')
  .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1$2');

/** Does this response carry read-only information worth an image? */
export function needsImage(res) {
  if (!res || res.form || !Array.isArray(res.blocks)) return false;
  if (res.visual) return true;
  const info = res.blocks.filter((b) => INFO.has(b.type) && b.type !== 'divider');
  if (!info.length) return false;
  if (info.some((b) => b.type === 'header' || b.type === 'facts' || b.fields)) return true;
  if (info.length > 1) return true;
  return plain(info[0].text).length > ACK_MAX_CHARS || /\n/.test(info[0].text);
}

/** Alt text for the image: the header plus the first lines, plain text, at most 900 characters. */
export function altText(res) {
  const parts = [];
  for (const b of res.blocks || []) {
    if (b.type === 'header' || b.type === 'section' || b.type === 'context') parts.push(plain(b.text));
    if (b.fields) parts.push(b.fields.map(plain).join(' · '));
    if (b.type === 'facts') parts.push(b.items.map(([k, v]) => `${plain(k)}: ${plain(v)}`).join(' · '));
  }
  const s = (parts.join('. ') || plain(res.text)).replace(/\s+/g, ' ').trim();
  return s.length > 900 ? `${s.slice(0, 897)}…` : s;
}

/**
 * Split a response into an image (information) and a card (buttons). When action rows are
 * interleaved with sections (one row per item, as in My tasks), the items are numbered in the
 * image and each button label carries the item number, so people can still tell them apart.
 */
export function imageFirst(res) {
  if (!needsImage(res)) return res;
  const blocks = res.blocks;
  const actions = [];
  const info = [];
  let item = 0;
  const interleaved = !res.visual && blocks.filter((b) => b.type === 'actions').length > 1
    && blocks.some((b, i) => b.type === 'actions' && blocks.slice(i + 1).some((n) => n.type === 'section'));
  for (let i = 0; i < blocks.length; i += 1) {
    const b = blocks[i];
    if (b.type === 'actions') {
      const prev = info[info.length - 1];
      const numbered = interleaved && prev?.type === 'section' && prev.item;
      actions.push({ ...b, buttons: b.buttons.map((x) => (numbered ? { ...x, label: `${prev.item} · ${x.label}`.slice(0, 75) } : x)) });
    } else if (INFO.has(b.type)) {
      const nextIsActions = blocks[i + 1]?.type === 'actions';
      if (interleaved && b.type === 'section' && nextIsActions) { item += 1; info.push({ ...b, item }); } else info.push(b);
    }
  }
  const visual = res.visual || { kind: 'card', blocks: info };
  return { ...res, visual, textBlocks: blocks, blocks: [{ type: 'image', visual, alt: altText({ ...res, blocks: info }) }, ...actions] };
}

/** Text fallback: the original blocks (used when images are switched off or fail). */
export const textFirst = (res) => (res?.textBlocks ? { ...res, blocks: res.textBlocks } : res);

/* ───────────── visual specs for purpose-built layouts (JSON only, no functions) ───────────── */

import { REGIONS } from './regions.js';

const TIER = { prohibited: 'Prohibited', high: 'High risk', limited: 'Limited risk', minimal: 'Minimal risk', framework: 'Framework' };
export const rag = (r) => ({ key: r?.color || 'grey', label: r?.label || 'Not assessed' });
const region = (k) => ({ key: k, code: REGIONS[k]?.code || String(k).toUpperCase(), name: REGIONS[k]?.name || k });
const today = () => new Date().toISOString().slice(0, 10);

/** Organisation (or region / system) compliance report. `r` is assessOrg(), `iso` isoReadiness(). */
export function reportVisual({ orgName, r, iso, byRegion = [], scope }) {
  return {
    kind: 'report', title: 'Compliance report', org: orgName, scope: scope || null, date: today(),
    score: r.score, rag: rag(r.rag),
    counts: { systems: r.counts.systems, high: r.counts.high, regulations: r.counts.regulations, gaps: r.counts.openGaps },
    laws: r.regulations.slice(0, 8).map((g) => ({ name: g.regulation.shortName, score: g.score, rag: rag(g.rag), status: g.regulation.status })),
    domains: r.domains.slice(0, 4).map((d) => ({ name: d.domain, score: d.score, rag: rag(d.rag) })),
    actions: r.gaps.slice(0, 3).map((g) => ({ icon: g.control.icon, name: g.control.name, system: g.systemName, closes: g.obligations.length })),
    iso: iso ? { score: iso.score, stage: iso.stage } : null,
    regions: byRegion.length > 1 ? byRegion.map((x) => ({ ...region(x.key), score: x.score, rag: rag(x.rag) })) : [],
  };
}

/** One AI system's assessment. `a` is assessSystem(). */
export function assessmentVisual(s, a) {
  return {
    kind: 'assessment', title: 'AI system assessment', name: s.name, date: today(),
    score: a.score, rag: rag(a.rag), tier: a.topTier, tierLabel: TIER[a.topTier] || a.topTier, prohibited: !!a.prohibited,
    laws: a.regulations.slice(0, 4).map((r) => {
      const open = r.obligationScores.filter((o) => o.score < 1);
      return {
        name: r.regulation.shortName, tier: r.tier, tierLabel: TIER[r.tier] || r.tier, score: r.score, rag: rag(r.rag),
        open: open.slice(0, 2).map((o) => ({ ref: o.obligation.ref, title: o.obligation.title, status: o.controls.every((c) => c.status === 'missing') ? 'missing' : 'partial' })),
        more: Math.max(0, open.length - 2),
        upcoming: r.upcoming.slice(0, 1).map((u) => ({ title: u.title, date: u.when.effective }))[0] || null,
      };
    }),
    moreLaws: Math.max(0, a.regulations.length - 4),
  };
}

/** ISO/IEC 42001 readiness. `r` is isoReadiness(). */
export function isoVisual(orgName, r) {
  return {
    kind: 'iso', title: 'ISO/IEC 42001 readiness', org: orgName, date: today(), score: r.score, rag: rag(r.rag), stage: r.stage, clauseScore: r.clauseScore,
    clauses: r.groups.filter((g) => !g.annex).map((g) => ({ ref: g.ref, title: g.title, score: g.score })),
    annex: r.groups.filter((g) => g.annex).map((g) => ({ ref: g.ref, title: g.title, score: g.score })),
    next: r.nextControls.slice(0, 3).map((c) => ({ icon: c.control.icon, name: c.control.name, iso: c.isoRefs.slice(0, 3), laws: c.laws.length })),
  };
}

/** Weekly digest. */
export function digestVisual({ orgName, r, prev, soon, reviews }) {
  return {
    kind: 'digest', title: 'Weekly AI governance digest', org: orgName, date: today(), score: r.score, rag: rag(r.rag),
    delta: prev == null || r.score == null ? null : r.score - prev,
    counts: { gaps: r.counts.openGaps, reviews: reviews.length, deadlines: soon.length, systems: r.counts.systems },
    coming: soon.slice(0, 4).map((d) => ({ date: d.date, days: d.daysAway, law: d.shortName, label: d.label })),
    actions: r.gaps.slice(0, 3).map((g) => ({ icon: g.control.icon, name: g.control.name, system: g.systemName })),
  };
}

/** Deadline or library-change alert. */
export function alertVisual({ alert, reg, affected, regionKey }) {
  const m = alert.text.match(/in (\d+) day\(s\) \((\d{4}-\d{2}-\d{2})\)/);
  return {
    kind: 'alert', title: alert.kind === 'library' ? 'Regulatory update' : 'Deadline alert', alertKind: alert.kind,
    text: alert.text.replace(/ Press Compliance report to see the impact\./, ''),
    law: reg ? { name: reg.shortName, full: reg.name, status: reg.status, regulator: reg.regulator } : null,
    region: regionKey ? region(regionKey) : null,
    days: m ? Number(m[1]) : null, date: m ? m[2] : reg?.lastReviewed || today(),
    affected: affected.slice(0, 6).map((s) => s.name), moreAffected: Math.max(0, affected.length - 6),
  };
}

/** Compliance by region. */
export function regionsVisual(orgName, regs) {
  return { kind: 'regions', title: 'Compliance by region', org: orgName, date: today(), regions: regs.map((x) => ({ ...region(x.key), score: x.score, rag: rag(x.rag), systems: x.systems })) };
}

/** Region briefing: laws, status, next date and first steps per region. */
export function briefingVisual(orgName, lawCount, sections) {
  return { kind: 'briefing', title: 'Region briefing', org: orgName, date: today(), lawCount, regions: sections.map((x) => ({ ...region(x.key), laws: x.laws, steps: x.steps, note: x.note || null })) };
}

/** Responsible-AI policy summary. */
export function policyVisual(orgName, regionKeys, secs) {
  return { kind: 'policy', title: 'AI governance policy', org: orgName, date: today(), regions: regionKeys.map(region), sections: secs.map((x) => ({ title: x.title, iso: x.iso })) };
}

/** Admin control panel / home dashboard. */
export function panelVisual({ orgName, title, r, plan, regionKeys, laws, iso, stats, regions = [], checklist = null, reviews = [], mine = null, note }) {
  return {
    kind: 'panel', title, org: orgName, date: today(), score: r.score, rag: rag(r.rag), plan, regions: regionKeys.map(region), laws,
    iso: iso ? { score: iso.score, stage: iso.stage } : null, stats,
    byRegion: regions.map((x) => ({ ...region(x.key), score: x.score, rag: rag(x.rag), systems: x.systems })),
    checklist, reviews, mine, note: note || null,
  };
}

/* ───────────── wiring for the platform renderers ───────────── */

let publisher = null;

/**
 * Turn images on: `fn(visual, ctx) -> https URL` stores the visual and returns the address
 * the chat platform fetches the PNG from (src/visuals/service.js). With no publisher (tests,
 * or GAIC_IMAGES=off) the renderers send the classic text cards.
 */
export const setImagePublisher = (fn) => { publisher = fn || null; };
export const imagesEnabled = () => !!publisher;

/** For renderers: the image-first split with a URL on each image block, or the response unchanged. */
export function present(res, ctx = {}) {
  if (!publisher || !res) return res;
  const out = imageFirst(res);
  if (out === res) return res;
  try {
    const url = publisher(out.visual, ctx);
    if (!url) return res;
    return { ...out, blocks: out.blocks.map((b) => (b.type === 'image' ? { ...b, url } : b)) };
  } catch (e) {
    console.error('[visuals] publish failed, sending text', e.message);
    return res;
  }
}
