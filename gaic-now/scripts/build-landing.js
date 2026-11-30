// Builds public/index.html from public/landing.template.html:
//  - inlines a clickable world map (Natural Earth 1:110m via world-atlas, projected with d3-geo)
//  - inlines region + regulation data taken straight from the regulation library
// Run: npm run build:landing
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { REGIONS } from '../src/core/regions.js';
import { REGULATIONS } from '../src/core/regulations/index.js';
import { CONTROLS } from '../src/core/controls.js';
import { MemoryStore, newOrg } from '../src/core/store.js';
import { runCommand, registerSystem } from '../src/core/commands.js';
import { upcomingDeadlines } from '../src/core/alerts.js';
import * as LOGOS from '../src/web/platform-logos.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'));

const W = 960;
const H = 470;
const countries = feature(world, world.objects.countries).features.filter((f) => f.id !== '010'); // drop Antarctica
const projection = geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], { type: 'FeatureCollection', features: countries });
const pathGen = geoPath(projection).digits(1);

const regionByNumeric = {};
for (const [key, r] of Object.entries(REGIONS)) for (const n of r.numeric) regionByNumeric[n] = key;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const paths = countries.map((f) => {
  const d = pathGen(f);
  if (!d) return '';
  const r = regionByNumeric[f.id] || 'global';
  return `<path d="${d}" data-r="${r}"${r === 'global' ? '' : ' class="cov"'}><title>${esc(f.properties.name)}</title></path>`;
}).join('');

const markers = Object.entries(REGIONS).filter(([, r]) => r.marker).map(([key, r]) => {
  const [x, y] = projection(r.marker).map((v) => Math.round(v * 10) / 10);
  return `<circle cx="${x}" cy="${y}" r="6" data-r="${key}" class="cov mk"><title>${esc(r.name)}</title></circle>`;
}).join('');

const svg = `<svg id="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="World map. Countries with gaic.now coverage are highlighted; select one to see its AI rules.">${paths}${markers}</svg>`;

// Data for the page, derived from the library so the landing page never drifts from the product.
const regs = Object.fromEntries(REGULATIONS.map((r) => [r.id, {
  id: r.id,
  j: r.jurisdiction,
  name: r.name,
  short: r.shortName,
  regulator: r.regulator,
  status: r.status,
  summary: r.summary,
  tiers: r.riskTiers || [],
  dates: (r.keyDates || []).map((d) => [d.date, d.label]),
  datesNote: r.datesNote || '',
  penalties: r.penalties,
  open: r.openItems || [],
  obligations: r.obligations.map((o) => [o.ref, o.title, o.controls.map((c) => CONTROLS[c].domain)[0]]),
}]));
const regions = Object.fromEntries(Object.entries(REGIONS).map(([k, r]) => [k, {
  name: r.name, code: r.code, iso2: r.iso2, regs: r.regs, headline: r.headline, lead: r.lead, tz: r.timezones, related: r.related || [],
}]));
// Real chat cards for the animated Slack/Teams demo: run the actual gaic.now commands for a sample
// "CV Screening Assistant" in each region and keep the platform-neutral responses.
const DEMO_JURIS = { sa: ['SA'], ae: ['AE'], eu: ['EU'], uk: ['UK'], us: ['US-CO', 'US-NYC', 'US-IL'], ca: ['CA'], br: ['BR'], cn: ['CN'], sg: ['SG'], in: ['IN'], jp: ['JP'], kr: ['KR'], global: ['EU', 'UK', 'SG'] };
const slim = (res, max = 9) => ({ text: res.text, blocks: res.blocks.slice(0, max) });
const demos = {};
for (const [key, juris] of Object.entries(DEMO_JURIS)) {
  const store = new MemoryStore();
  const org = newOrg({ id: `demo-${key}`, platform: 'slack', name: 'Northwind Retail Group', installerUserId: 'U1' });
  org.settings.frameworks = []; // keep the demo focused on the region's own laws
  const ctx = { org, userId: 'U1', store };
  for (const c of ['GOV-01 implemented', 'GOV-02 implemented', 'GOV-03 partial', 'INV-01 implemented', 'INC-01 partial']) await runCommand(`evidence org ${c}`, ctx);
  const answers = { name: 'CV Screening Assistant', description: 'Ranks job applicants for recruiters', role: 'deployer', regions: juris, decisionDomains: ['employment'], flags: ['personalData', 'interactsWithPublic'], orgSize: 'large' };
  const reg = registerSystem(answers, ctx);
  for (const c of ['RSK-01 implemented', 'TRN-01 implemented', 'HUM-01 partial', 'DOC-02 implemented']) await runCommand(`evidence "CV Screening" ${c}`, ctx);
  const ev = await runCommand('evidence "CV Screening" FAIR-01 implemented https://wiki.example.com/bias-audit-2026', ctx);
  for (const c of ['DOC-01 implemented', 'DAT-01 implemented', 'DAT-02 implemented', 'MON-01 implemented', 'IMP-01 implemented', 'TST-01 partial', 'RSK-03 implemented', 'HUM-02 implemented', 'RSK-02 implemented', 'TRN-03 implemented', 'TRN-02 partial', 'REG-01 planned']) await runCommand(`evidence "CV Screening" ${c}`, ctx);
  const rep = await runCommand('report', ctx);
  rep.blocks.splice(rep.blocks.length - 1, 0, { type: 'actions', buttons: [{ label: '📄 Open full report', url: '#report', style: 'primary' }] });
  const next = upcomingDeadlines(org, { days: 900 })[0];
  demos[key] = {
    answers: { name: answers.name, regions: juris, decision: 'Hiring, promotion, workers', flags: ['Processes personal data', 'Chats or interacts directly with people'] },
    register: slim(reg, 8),
    evidence: slim(ev),
    report: slim(rep, 10),
    alert: next
      ? `⏰ **${next.shortName}**: ${next.label} in ${next.daysAway} days (${next.date}). 1 of your AI systems is affected.`
      : `📰 **Regulatory watch: ${REGULATIONS.find((r) => r.id === REGIONS[key].regs[0]).shortName}** is still a draft. gaic.now will post here as soon as the final text, dates and penalties are published.`,
  };
}

const data = { demos, regions, regs, reviewed: '27 November 2026', jurisdictions: 18, laws: REGULATIONS.length, controls: Object.keys(CONTROLS).length };

const tpl = fs.readFileSync(path.join(root, 'public/landing.template.html'), 'utf8');
const out = tpl.replace('<!--@@MAP@@-->', svg).replace('/*@@DATA@@*/null', JSON.stringify(data).replace(/</g, '\\u003c'));
// Platform logos (Slack, Microsoft Teams, Google Workspace / Chat) from src/web/platform-logos.js
const withLogos = out.replace(/<!--@@LOGO:(\w+)@@-->/g, (_, k) => { if (!LOGOS[k]) throw new Error(`unknown logo ${k}`); return LOGOS[k]; });
fs.writeFileSync(path.join(root, 'public/index.html'), withLogos);
console.log(`public/index.html written (${Math.round(out.length / 1024)} KB, map ${Math.round(svg.length / 1024)} KB)`);
