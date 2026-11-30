import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { imageFirst, needsImage, textFirst, present, setImagePublisher, ACK_MAX_CHARS } from '../src/core/visuals.js';
import { visualMarkup, visualHtml } from '../src/visuals/templates.js';
import { createVisualService } from '../src/visuals/service.js';
import { toSlackBlocks } from '../src/slack/render.js';
import { toAdaptiveCard } from '../src/teams/render.js';
import { toChatMessage } from '../src/gchat/render.js';
import { Sim } from '../src/prototype/sim.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

after(() => setImagePublisher(null));

const card = {
  text: 'Review needed',
  blocks: [
    { type: 'header', text: '👀 Review needed: CV Screening' },
    { type: 'section', text: '<@U1> registered a 🔴 **High risk** system.', fields: ['**Owner**\n<@U1>', '**Score**\n19%'] },
    { type: 'actions', buttons: [{ label: '✅ Approve', command: 'approve s1', style: 'primary' }] },
  ],
};

test('imageFirst: information becomes one image, buttons stay as a card', () => {
  assert.ok(needsImage(card));
  const out = imageFirst(card);
  assert.equal(out.blocks.length, 2);
  assert.equal(out.blocks[0].type, 'image');
  assert.equal(out.blocks[0].visual.kind, 'card');
  assert.match(out.blocks[0].alt, /Review needed: CV Screening/);
  assert.doesNotMatch(out.blocks[0].alt, /<@/);
  assert.equal(out.blocks[1].type, 'actions');
  assert.deepEqual(textFirst(out).blocks, card.blocks);
});

test('imageFirst: short acknowledgements and forms stay as they are', () => {
  const ack = { text: 'Saved', blocks: [{ type: 'section', text: '✅ Evidence saved.' }] };
  assert.equal(imageFirst(ack), ack);
  const long = { text: 'x', blocks: [{ type: 'section', text: 'a'.repeat(ACK_MAX_CHARS + 1) }] };
  assert.equal(imageFirst(long).blocks[0].type, 'image');
  const form = { text: 'f', form: { title: 'Form', questions: [] }, blocks: card.blocks };
  assert.equal(imageFirst(form), form);
});

test('imageFirst: interleaved item rows are numbered in the image and on the buttons', () => {
  const tasks = {
    text: 'My tasks',
    blocks: [
      { type: 'header', text: 'My tasks' },
      { type: 'section', text: 'Bias testing' }, { type: 'actions', buttons: [{ label: 'Record evidence', command: 'a' }] },
      { type: 'section', text: 'Transparency notice' }, { type: 'actions', buttons: [{ label: 'Record evidence', command: 'b' }] },
    ],
  };
  const out = imageFirst(tasks);
  assert.deepEqual(out.blocks.slice(1).map((b) => b.buttons[0].label), ['1 · Record evidence', '2 · Record evidence']);
  assert.deepEqual(out.visual.blocks.filter((b) => b.item).map((b) => b.item), [1, 2]);
});

test('every visual kind renders branded markup', () => {
  const r = { key: 'amber', label: 'Partly compliant' };
  const kinds = {
    card: { kind: 'card', blocks: card.blocks.slice(0, 2) },
    report: { kind: 'report', title: 'Compliance report', org: 'Co', date: '2026-11-29', score: 50, rag: r, counts: { systems: 2, high: 1, regulations: 3, gaps: 4 }, laws: [{ name: 'EU AI Act', score: 40, rag: r, status: 'in-force' }], domains: [], actions: [], iso: { score: 30, stage: 'Building' }, regions: [] },
    assessment: { kind: 'assessment', title: 'AI system assessment', name: 'Bot', date: '2026-11-29', score: 20, rag: r, tier: 'high', tierLabel: 'High risk', laws: [{ name: 'EU AI Act', tier: 'high', tierLabel: 'High risk', score: 20, rag: r, open: [{ ref: 'Art 9', title: 'Risk management', status: 'missing' }], more: 0, upcoming: null }], moreLaws: 0 },
    iso: { kind: 'iso', title: 'ISO/IEC 42001 readiness', org: 'Co', date: '2026-11-29', score: 30, rag: r, stage: 'Building', clauseScore: 20, clauses: [{ ref: '4', title: 'Context', score: 50 }], annex: [], next: [] },
    digest: { kind: 'digest', title: 'Weekly digest', org: 'Co', date: '2026-11-29', score: 30, rag: r, delta: 5, counts: { gaps: 1, reviews: 0, deadlines: 1, systems: 1 }, coming: [{ date: '2027-08-02', days: 246, law: 'EU AI Act', label: 'High-risk rules apply' }], actions: [] },
    alert: { kind: 'alert', title: 'Deadline alert', alertKind: 'deadline', text: 'EU AI Act duties apply in 30 day(s).', law: { name: 'EU AI Act', full: 'EU AI Act', status: 'in-force', regulator: 'AI Office' }, region: { key: 'eu', code: 'EU', name: 'European Union' }, days: 30, date: '2026-12-29', affected: ['Bot'], moreAffected: 0 },
    regions: { kind: 'regions', title: 'Compliance by region', org: 'Co', date: '2026-11-29', regions: [{ key: 'eu', code: 'EU', name: 'European Union', score: 50, rag: r, systems: 2 }] },
    briefing: { kind: 'briefing', title: 'Region briefing', org: 'Co', date: '2026-11-29', lawCount: 2, regions: [{ key: 'eu', code: 'EU', name: 'European Union', laws: [], steps: ['Register systems'], note: null }] },
    policy: { kind: 'policy', title: 'AI governance policy', org: 'Co', date: '2026-11-29', regions: [{ key: 'eu', code: 'EU', name: 'European Union' }], sections: [{ title: 'Purpose', iso: ['5.2'] }] },
    panel: { kind: 'panel', title: 'Control panel', org: 'Co', date: '2026-11-29', score: 50, rag: r, plan: 'pro', regions: [], laws: 3, iso: null, stats: [], byRegion: [], checklist: null, reviews: [], mine: null, note: null },
  };
  for (const [k, v] of Object.entries(kinds)) {
    const html = visualMarkup(v, { names: { U1: 'Lee' }, org: 'Co' });
    assert.match(html, /class="gv/, k);
    assert.match(html, /Get AI Compliant Now/, k);
    assert.match(html, /Not legal advice|accredited body/, k);
    assert.doesNotMatch(html, /undefined|NaN/, k);
  }
  assert.match(visualMarkup(kinds.card, { names: { U1: 'Lee' } }), /@Lee/);
  assert.match(visualHtml(kinds.report, {}), /^<!DOCTYPE html>/);
});

test('renderers send an image block plus buttons when images are on, text when off', () => {
  setImagePublisher(null);
  assert.ok(!toSlackBlocks(card).some((b) => b.type === 'image'));
  setImagePublisher(() => 'https://example.test/v/abc.png');
  const slack = toSlackBlocks(card);
  assert.equal(slack[0].type, 'image');
  assert.equal(slack[0].image_url, 'https://example.test/v/abc.png');
  assert.ok(slack.some((b) => b.type === 'actions'));
  const teams = JSON.stringify(toAdaptiveCard(card, { names: {}, org: 'Co' }));
  assert.match(teams, /"type":"Image","url":"https:\/\/example.test\/v\/abc.png"/);
  const chat = JSON.stringify(toChatMessage(card, { names: {}, org: 'Co' }));
  assert.match(chat, /"imageUrl":"https:\/\/example.test\/v\/abc.png"/);
  // A failing publisher falls back to the text card.
  setImagePublisher(() => { throw new Error('down'); });
  assert.equal(present(card), card);
  setImagePublisher(null);
});

test('image service: unguessable, stable URLs that expire', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-'));
  const svc = createVisualService({ dir, publicUrl: 'https://gaic.example', secret: 's', ttlDays: 30 });
  const v = { kind: 'card', blocks: card.blocks.slice(0, 2) };
  const a = svc.register(v, { names: {}, org: 'Co', render: false });
  assert.match(a, /^https:\/\/gaic\.example\/v\/[\w-]{20,}\.png$/);
  assert.equal(svc.register(v, { names: {}, org: 'Co', render: false }), a);
  const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, send() { return this; }, type() { return this; }, set() { return this; }, sendFile() { return this; }, end() { return this; } };
  await svc.route({ params: { id: 'nope.png' } }, res);
  assert.equal(res.statusCode, 404);
  const id = a.split('/').pop();
  fs.utimesSync(path.join(dir, id.replace('.png', '.json')), new Date(0), new Date(0));
  await svc.route({ params: { id } }, res);
  assert.equal(res.statusCode, 410);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('prototype: every bot message splits cleanly into image and buttons', async () => {
  const s = new Sim({ platform: 'slack', plan: 'pro', regions: ['eu', 'uk'], orgName: 'Test Co' });
  s.install();
  await s.seed();
  s.simulateAlert();
  let images = 0;
  for (const c of s.convs.values()) {
    for (const m of c.messages) {
      if (m.from !== 'bot' || !m.res) continue;
      const out = imageFirst(m.res);
      if (out === m.res) continue;
      images += 1;
      assert.equal(out.blocks[0].type, 'image');
      assert.ok(out.blocks.slice(1).every((b) => b.type === 'actions'));
      assert.doesNotMatch(visualMarkup(out.visual, { names: {} }), /undefined|NaN/);
    }
  }
  assert.ok(images >= 5, `only ${images} images`);
});
