import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLibrary, REGULATIONS } from '../src/core/regulations/index.js';
import { applicability, assessSystem } from '../src/core/engine.js';
import { profileFromAnswers, parseKeyValueArgs } from '../src/core/assessment.js';
import { MemoryStore, newOrg } from '../src/core/store.js';
import { runCommand } from '../src/core/commands.js';
import { dueAlerts, markSent, upcomingDeadlines } from '../src/core/alerts.js';
import { toSlackBlocks, intakeModal } from '../src/slack/render.js';
import { toAdaptiveCard, intakeCard } from '../src/teams/render.js';
import { seedDemo } from '../scripts/demo.js';

const prof = (o) => profileFromAnswers({ role: 'deployer', ...o });
const tierOf = (p, id) => applicability(p).find((a) => a.regulation.id === id)?.tier;

test('library is internally consistent', () => {
  assert.deepEqual(validateLibrary(), []);
  assert.ok(REGULATIONS.length >= 18);
});

test('Saudi SDAIA RAI: hiring AI in KSA is high risk with safety report + audit + sandbox', () => {
  const p = prof({ regions: 'SA', decisionDomains: 'employment', role: 'provider' });
  const a = applicability(p).find((x) => x.regulation.id === 'sa-rai-policy');
  assert.equal(a.tier, 'high');
  const ids = a.obligations.map((o) => o.id);
  for (const id of ['SA-7', 'SA-8', 'SA-13', 'SA-14']) assert.ok(ids.includes(id), id);
});

test('Saudi: social scoring is Critical (prohibited)', () => {
  assert.equal(tierOf(prof({ regions: 'SA', flags: 'socialScoring' }), 'sa-rai-policy'), 'prohibited');
});

test('EU AI Act tiers', () => {
  assert.equal(tierOf(prof({ regions: 'EU', decisionDomains: 'credit' }), 'eu-ai-act'), 'high');
  assert.equal(tierOf(prof({ regions: 'EU', flags: 'interactsWithPublic' }), 'eu-ai-act'), 'limited');
  assert.equal(tierOf(prof({ regions: 'EU', flags: 'emotionRecognition', decisionDomains: 'employment' }), 'eu-ai-act'), 'prohibited');
  assert.equal(tierOf(prof({ regions: 'EU' }), 'eu-ai-act'), 'minimal');
});

test('EU FRIA only for public bodies / credit / insurance deployers', () => {
  const credit = applicability(prof({ regions: 'EU', decisionDomains: 'credit' })).find((a) => a.regulation.id === 'eu-ai-act');
  const hiring = applicability(prof({ regions: 'EU', decisionDomains: 'employment' })).find((a) => a.regulation.id === 'eu-ai-act');
  assert.ok(credit.obligations.some((o) => o.id === 'EU-27'));
  assert.ok(!hiring.obligations.some((o) => o.id === 'EU-27'));
});

test('jurisdiction scoping: NYC LL144 only for NYC hiring', () => {
  assert.equal(tierOf(prof({ regions: 'US-NYC', decisionDomains: 'employment' }), 'us-nyc-ll144'), 'high');
  assert.equal(tierOf(prof({ regions: 'US-NYC', decisionDomains: 'credit' }), 'us-nyc-ll144'), undefined);
  assert.equal(tierOf(prof({ regions: 'EU', decisionDomains: 'employment' }), 'us-nyc-ll144'), undefined);
});

test('future-dated obligations are upcoming, not scored', () => {
  const p = prof({ regions: 'US-CA', decisionDomains: 'credit', flags: 'personalData' });
  const ca = applicability(p, { now: new Date('2026-11-27') }).find((a) => a.regulation.id === 'us-ca-ai-laws');
  assert.ok(ca.upcoming.some((o) => o.id === 'CA-ADMT'));
  assert.ok(!ca.obligations.some((o) => o.id === 'CA-ADMT'));
});

test('evidence raises score; org-level controls cover all systems', async () => {
  const store = new MemoryStore();
  const org = newOrg({ id: 't', platform: 'slack', name: 'T', installerUserId: 'U1' });
  const ctx = { org, userId: 'U1', store };
  await runCommand('system add "Hiring bot" regions=EU,SA domains=employment flags=personalData', ctx);
  const before = assessSystem(org, org.systems[0]).score;
  await runCommand('evidence org GOV-01 implemented', ctx);
  await runCommand('evidence "Hiring" FAIR-01 implemented https://x.y/audit', ctx);
  const after = assessSystem(org, org.systems[0]).score;
  assert.ok(after > before, `${after} > ${before}`);
  assert.equal(org.evidence[1].link, 'https://x.y/audit');
});

test('report command produces score, HTML file and markdown', async () => {
  const { run } = await seedDemo();
  const res = await run('report');
  assert.ok(res.report.score > 0 && res.report.score < 100);
  assert.match(res.file.content, /<!DOCTYPE html>/);
  assert.match(res.markdown, /Overall compliance level/);
  assert.ok(res.report.gaps.length > 0);
});

test('roles: viewer cannot register; admin can grant', async () => {
  const org = newOrg({ id: 'r', platform: 'teams', name: 'R', installerUserId: 'ADMIN' });
  org.settings.defaultRole = 'viewer';
  const store = new MemoryStore();
  const denied = await runCommand('register', { org, userId: 'BOB', store });
  assert.match(denied.text, /contributor/);
  await runCommand('role <@BOB> compliance', { org, userId: 'ADMIN', store });
  assert.equal(org.members.BOB, 'compliance');
  const ok = await runCommand('register', { org, userId: 'BOB', store });
  assert.equal(ok.openForm, 'intake');
});

test('alerts fire once per threshold', async () => {
  const { org } = await seedDemo();
  const now = new Date('2026-12-20');
  const first = dueAlerts(org, { now });
  assert.ok(first.some((a) => a.text.includes('Korea') || a.kind === 'deadline'));
  markSent(org, first);
  assert.equal(dueAlerts(org, { now }).length, 0);
  assert.ok(upcomingDeadlines(org, { now, days: 400 }).length > 0);
});

test('text parsing', () => {
  const a = parseKeyValueArgs('"My bot" regions=EU,UK domains=credit flags=personalData public=true');
  assert.equal(a.name, 'My bot');
  assert.equal(a.decisionDomains, 'credit');
  assert.equal(profileFromAnswers(a).publicSector, true);
});

test('renderers produce valid-looking Slack blocks and Adaptive Cards', async () => {
  const { run } = await seedDemo();
  for (const cmd of ['help', 'systems', 'assess "Credit"', 'report', 'regs', 'reg sa-rai-policy', 'controls', 'deadlines', 'gaps']) {
    const res = await run(cmd);
    const blocks = toSlackBlocks(res);
    assert.ok(blocks.length > 0 && blocks.length <= 50, cmd);
    for (const b of blocks) if (b.text?.text) assert.ok(b.text.text.length <= 3000, cmd);
    const card = toAdaptiveCard(res);
    assert.equal(card.type, 'AdaptiveCard');
    assert.ok(card.body.length > 0, cmd);
  }
  assert.equal(intakeModal().blocks.length, 9);
  assert.ok(intakeCard().body.length >= 9);
});

test('regions: every region regulation exists; country/timezone/header detection', async () => {
  const { REGIONS, regionForCountry, regionForTimezone, countryFromHeaders } = await import('../src/core/regions.js');
  const { getRegulation } = await import('../src/core/regulations/index.js');
  for (const [k, r] of Object.entries(REGIONS)) for (const id of r.regs) assert.ok(getRegulation(id), `${k}:${id}`);
  assert.equal(regionForCountry('SA'), 'sa');
  assert.equal(regionForCountry('de'), 'eu');
  assert.equal(regionForCountry('GB'), 'uk');
  assert.equal(regionForCountry('NG'), 'global');
  assert.equal(regionForTimezone('Asia/Riyadh'), 'sa');
  assert.equal(regionForTimezone('America/Toronto'), 'ca');
  assert.equal(countryFromHeaders({ 'cf-ipcountry': 'sa' }), 'SA');
  assert.equal(countryFromHeaders({ 'cf-ipcountry': 'XX' }), null);
});

test('home card shows the region chosen on the landing page', async () => {
  const org = newOrg({ id: 'h', platform: 'slack', name: 'H', installerUserId: 'U' });
  org.settings.homeRegion = 'sa';
  const res = await runCommand('help', { org, userId: 'U' });
  assert.ok(res.blocks.some((b) => /Saudi Arabia/.test(b.text || '')));
});

test('evidence can be recorded from the form (no typing)', async () => {
  const { recordEvidenceForm } = await import('../src/core/commands.js');
  const { evidenceModal } = await import('../src/slack/render.js');
  const { evidenceCard } = await import('../src/teams/render.js');
  const store = new MemoryStore();
  const org = newOrg({ id: 'ef', platform: 'slack', name: 'EF', installerUserId: 'U' });
  const ctx = { org, userId: 'U', store };
  await runCommand('system add "Hiring bot" regions=EU domains=employment', ctx);
  const a = await runCommand('assess "Hiring"', ctx);
  const btn = a.blocks.find((b) => b.type === 'actions').buttons[0];
  assert.match(btn.command, /^evidence-form sys_/);
  const open = await runCommand(btn.command, ctx);
  assert.equal(open.openForm, 'evidence');
  const res = recordEvidenceForm({ controlId: 'FAIR-01', status: 'implemented', link: 'https://x/audit', scope: open.scope }, ctx);
  assert.match(res.text, /Bias & fairness testing/);
  assert.equal(org.evidence.at(-1).scope, org.systems[0].id);
  assert.equal(evidenceModal('{}').callback_id, 'gaic_evidence');
  assert.equal(evidenceCard('org').actions[0].data.gaicEvidence, true);
});
