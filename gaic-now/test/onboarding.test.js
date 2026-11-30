import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore, newOrg } from '../src/core/store.js';
import { runCommand, submitForm } from '../src/core/commands.js';
import { setupStartCard, setupForm, SETUP_STEPS } from '../src/core/onboarding.js';
import * as cards from '../src/core/cards.js';
import { REGION_PACKS, starterChecklist, intakeDefaults } from '../src/core/region-packs.js';
import { REGIONS } from '../src/core/regions.js';
import { getControl } from '../src/core/controls.js';
import { toSlackBlocks, formModal } from '../src/slack/render.js';
import { toAdaptiveCard, formCard, answersFromCard } from '../src/teams/render.js';
import { parseSignupQuery, encodeSignup, decodeSignup } from '../src/web/signup.js';

const fresh = (region = 'sa', regions = ['sa', 'ae']) => {
  const org = newOrg({ id: `o_${region}`, platform: 'slack', name: 'Acme', installerUserId: 'UADMIN' });
  org.settings.homeRegion = region;
  org.settings.regions = regions;
  org.setup = { status: 'pending', installer: 'UADMIN' };
  return { org, store: new MemoryStore() };
};

test('every region has a pack whose starter items point at real controls', () => {
  for (const k of Object.keys(REGIONS)) {
    assert.ok(REGION_PACKS[k], k);
    for (const s of REGION_PACKS[k].starter) assert.ok(getControl(s.controlId), `${k}:${s.controlId}`);
  }
});

test('setup wizard: four prefilled steps, summary, finish with channels, invites and welcome DMs', async () => {
  const { org, store } = fresh();
  const ctx = { org, userId: 'UADMIN', store };
  const start = setupStartCard(org);
  assert.ok(start.blocks.some((b) => b.type === 'actions' && b.buttons[0].command === 'setup'));
  const open = await runCommand('setup', ctx);
  assert.equal(open.form.id, 'setup-org');
  assert.deepEqual(open.form.questions.find((q) => q.id === 'regions').default, ['sa', 'ae']);

  let r = await submitForm('setup-org', { orgName: 'Acme Arabia', sector: 'financial', size: 'md', hq: 'sa', regions: ['sa', 'ae'] }, ctx);
  assert.equal(r.next.id, 'setup-rules');
  assert.deepEqual(r.next.questions.find((q) => q.id === 'frameworks').default, ['iso-42001']); // suggested for 250+ people
  assert.deepEqual(r.next.questions.find((q) => q.id === 'laws').default, ['sa-rai-policy', 'ae-ai-framework']); // regional laws, pre-selected
  r = await submitForm('setup-rules', { frameworks: ['iso-42001'] }, ctx);
  r = await submitForm('setup-people', { compliance: ['UCOMP'], owners: ['UOWN1', 'UOWN2'], viewers: ['UCEO'], defaultRole: 'viewer' }, ctx);
  assert.equal(r.next.id, 'setup-alerts');
  const summary = await submitForm('setup-alerts', { alertDays: ['30', '7'], digestDay: 'tue', privacy: 'private', sendWelcome: true }, ctx);
  assert.match(summary.text, /Check your gaic.now setup/);

  // Edit one step from the summary and come straight back to it
  const edit = await runCommand('setup step 3', ctx);
  assert.equal(edit.form.id, 'setup-people');
  const back = await submitForm('setup-people', { compliance: ['UCOMP'], owners: ['UOWN1'], viewers: ['UCEO'], defaultRole: 'viewer' }, ctx);
  assert.match(back.text, /Check your gaic.now setup/);

  const done = await runCommand('setup finish', ctx);
  assert.equal(org.setup.status, 'done');
  assert.equal(org.name, 'Acme Arabia');
  assert.equal(org.settings.orgSize, 'medium');
  assert.equal(org.settings.digestDay, 'tue');
  assert.deepEqual(org.settings.alertDays, [30, 7]);
  assert.equal(org.members.UCOMP, 'compliance');
  assert.equal(org.members.UOWN1, 'contributor');
  assert.equal(org.members.UCEO, 'viewer');
  assert.equal(org.members.UADMIN, 'admin');
  const fx = done.effects;
  assert.equal(fx[0].type, 'provision');
  assert.deepEqual(fx[0].privacy, { governance: 'private', alerts: 'public', reports: 'private' });
  assert.deepEqual(fx[0].channels.map((c) => c.name), ['gaic-governance', 'gaic-alerts', 'gaic-reports']);
  assert.deepEqual(fx.find((e) => e.type === 'invite' && e.channel === 'reports').users.sort(), ['UCEO', 'UCOMP']);
  assert.ok(fx.some((e) => e.type === 'post' && /Region briefing/.test(e.response.text)));
  const dms = fx.filter((e) => e.type === 'dm');
  assert.equal(dms.length, 3);
  assert.match(dms.find((d) => d.user === 'UOWN1').response.blocks.find((b) => b.type === 'actions').buttons[0].label, /Register AI system/);
  assert.match(dms.find((d) => d.user === 'UCEO').response.blocks.find((b) => b.type === 'actions').buttons[0].label, /Compliance report/);
  assert.match(done.text, /control panel/);
});

test('use defaults and finish works in one press', async () => {
  const { org, store } = fresh('eu', ['eu']);
  const res = await runCommand('setup finish', { org, userId: 'UADMIN', store });
  assert.equal(org.setup.status, 'done');
  assert.deepEqual(org.settings.regions, ['eu']);
  assert.ok(res.effects.some((e) => e.type === 'provision'));
});

test('only admins can run setup; others get a request-access card, not an error', async () => {
  const { org, store } = fresh();
  const res = await runCommand('setup', { org, userId: 'USOMEONE', store });
  const b = res.blocks.find((x) => x.type === 'actions').buttons[0];
  assert.equal(b.command, 'request-access admin');
  const asked = await runCommand(b.command, { org, userId: 'USOMEONE', store });
  assert.equal(asked.effects[0].user, 'UADMIN');
  assert.match(asked.effects[0].response.text, /Access request/);
  const grant = asked.effects[0].response.blocks.find((x) => x.type === 'actions').buttons.find((x) => /admin/.test(x.command));
  const granted = await runCommand(grant.command, { org, userId: 'UADMIN', store });
  assert.equal(org.members.USOMEONE, 'admin');
  assert.ok(granted.effects.some((e) => e.type === 'dm' && e.user === 'USOMEONE'));
});

test('high-risk registration goes to compliance for review; approve and return notify the owner', async () => {
  const { org, store } = fresh('eu', ['eu']);
  org.members.UCOMP = 'compliance';
  org.members.UOWN = 'contributor';
  const intake = await runCommand('register', { org, userId: 'UOWN', store });
  assert.deepEqual(intake.form.questions.find((q) => q.id === 'regions').default, ['EU']);
  const reg = await submitForm('intake', { name: 'CV Screener', role: 'deployer', regions: ['EU'], decisionDomains: ['employment'], owner: 'UOWN' }, { org, userId: 'UOWN', store });
  const sys = org.systems[0];
  assert.equal(sys.review.status, 'pending');
  const dmTo = reg.effects.filter((e) => e.type === 'dm').map((e) => e.user).sort();
  assert.deepEqual(dmTo, ['UADMIN', 'UCOMP']);
  const ownerTry = await runCommand(`review ${sys.id} approve`, { org, userId: 'UOWN', store });
  assert.match(ownerTry.text, /compliance/);
  const changes = await runCommand(`review ${sys.id} changes`, { org, userId: 'UCOMP', store });
  assert.equal(changes.form.id, 'review-changes');
  const ret = await submitForm('review-changes', { note: 'Add the bias audit' }, { org, userId: 'UCOMP', store, meta: changes.form.meta });
  assert.equal(sys.review.status, 'changes');
  assert.equal(ret.effects[0].user, 'UOWN');
  await runCommand(`review ${sys.id} approve`, { org, userId: 'UCOMP', store });
  assert.equal(sys.review.status, 'approved');
  const home = await runCommand('home', { org, userId: 'UOWN', store });
  assert.ok(home.blocks.some((b) => /CV Screener/.test(b.text || '') && /approved/.test(b.text)));
  const tasks = await runCommand('tasks', { org, userId: 'UOWN', store });
  assert.ok(tasks.blocks.some((b) => b.type === 'actions' && /^evidence-form sys_\w+ [A-Z]+-\d+$/.test(b.buttons[0].command)));
  const ef = await runCommand(tasks.blocks.find((b) => b.type === 'actions').buttons[0].command, { org, userId: 'UOWN', store });
  assert.ok(ef.form.questions.find((q) => q.id === 'controlId').default);
});

test('people form assigns roles, invites to role channels and welcomes', async () => {
  const { org, store } = fresh();
  const res = await submitForm('people-roles', { users: ['U1', 'U2'], role: 'viewer', welcome: true }, { org, userId: 'UADMIN', store });
  assert.equal(org.members.U1, 'viewer');
  assert.deepEqual(res.effects.filter((e) => e.type === 'invite').map((e) => e.channel), ['reports', 'reports']);
  assert.equal(res.effects.filter((e) => e.type === 'dm').length, 2);
});

test('every admin and user card renders for every region on Slack and Teams', async () => {
  for (const k of Object.keys(REGIONS)) {
    const { org, store } = fresh(k, [k]);
    org.members.UC = 'compliance';
    await submitForm('intake', { name: 'Chat assistant', role: 'deployer', regions: intakeDefaults(org).length ? intakeDefaults(org) : ['EU'], flags: ['interactsWithPublic', 'generatesContent'] }, { org, userId: 'UADMIN', store });
    const sys = org.systems[0];
    const all = [
      setupStartCard(org), cards.adminPanel(org, 'UADMIN'), cards.peopleCard(org), cards.regionBriefing(org), cards.checklistCard(org),
      cards.reviewRequest(org, sys), cards.weeklyDigest(org), cards.accessRequest(org, 'UX', 'contributor'), cards.deniedCard('compliance'),
      cards.roleWelcome(org, 'UC', 'compliance'), cards.roleWelcome(org, 'UO', 'contributor'), cards.roleWelcome(org, 'UV', 'viewer'),
      cards.homeCard(org, 'UO'), cards.myTasks(org, 'UADMIN'), cards.alertCard(org, { kind: 'deadline', icon: '📅', text: 'Test', regulation: REGIONS[k].regs[0] }),
    ];
    for (const c of all) {
      const sb = toSlackBlocks(c);
      assert.ok(sb.length > 0 && sb.length <= 50, `${k}:${c.text}`);
      for (const b of sb) {
        if (b.text?.text) assert.ok(b.text.text.length <= 3000);
        if (b.type === 'actions') assert.ok(b.elements.length <= 5 && b.elements.every((e) => e.text.text.length <= 75), `${k}:${c.text}`);
      }
      const ac = toAdaptiveCard(c, { names: { UADMIN: 'Dana' } });
      assert.ok(ac.body.length > 0);
      assert.ok(!JSON.stringify(ac).includes('<@'), 'Teams cards never show raw mentions');
    }
    const briefing = cards.regionBriefing(org);
    assert.ok(briefing.blocks.some((b) => (b.text || '').includes(REGIONS[k].name)), k);
    assert.ok(starterChecklist(org).length >= 3, k);
  }
});

test('wizard forms render as Slack modals and Teams cards with defaults', () => {
  const { org } = fresh();
  for (const step of SETUP_STEPS) {
    const spec = setupForm(org, step);
    const modal = formModal(spec, { privateMetadata: '{}' });
    assert.ok(modal.title.text.length <= 24);
    assert.ok(modal.blocks.length >= 2);
    const c = formCard(spec);
    assert.equal(c.actions[0].data.gaicForm, step);
  }
  const people = formModal(setupForm(org, 'setup-people'));
  assert.equal(people.blocks.find((b) => b.block_id === 'compliance').element.type, 'multi_users_select');
  const orgStep = formModal(setupForm(org, 'setup-org'));
  assert.deepEqual(orgStep.blocks.find((b) => b.block_id === 'regions').element.initial_options.map((o) => o.value), ['sa', 'ae']);
  const tc = formCard(setupForm(org, 'setup-people'));
  assert.equal(tc.body.find((b) => b.id === 'owners')['choices.data'].dataset, 'graph.microsoft.com/users');
  assert.deepEqual(answersFromCard({ gaicForm: 'setup-people', owners: 'a,b', defaultRole: 'viewer' }), { owners: ['a', 'b'], defaultRole: 'viewer' });
});

test('sign-up hand-off cookie is signed, validated and expires', () => {
  const q = parseSignupQuery({ region: 'sa', regions: 'sa,ae,xx', email: 'cco@acme.sa' });
  assert.deepEqual(q, { region: 'sa', regions: ['sa', 'ae'], email: 'cco@acme.sa', plan: 'free' });
  const v = encodeSignup(q, 1000);
  assert.equal(decodeSignup(v, 2000).region, 'sa');
  assert.equal(decodeSignup(`${v.split('.')[0]}.forged`, 2000), null);
  assert.equal(decodeSignup(v, 1000 + 16 * 60 * 1000), null);
  assert.equal(parseSignupQuery({ email: 'not an email' }).email, null);
});


test('free plan: setup is two steps, the policy is the product, everything else asks to upgrade', async () => {
  const { org, store } = fresh('sa', ['sa', 'ae']);
  org.settings.plan = 'free';
  const ctx = { org, userId: 'UADMIN', store, publishReport: async () => 'https://x/policy' };
  assert.match((await runCommand('setup', ctx)).form.title, /1 of 2/);
  await submitForm('setup-org', { orgName: 'Najm', sector: 'financial', size: 'sm', hq: 'sa', regions: ['sa', 'ae'] }, ctx);
  const step2 = setupForm(org, 'setup-rules');
  assert.match(step2.title, /2 of 2/);
  const lawQ = step2.questions.find((q) => q.id === 'laws');
  assert.deepEqual(lawQ.default, ['sa-rai-policy', 'ae-ai-framework'], 'regional laws listed and pre-selected');
  assert.ok(step2.questions.some((q) => q.id === 'frameworks') && step2.questions.some((q) => q.id === 'owner'), 'frameworks and policy details on the same screen');
  const answers = Object.fromEntries(step2.questions.map((q) => [q.id, q.default ?? '']));
  answers.laws = ['sa-rai-policy']; // the customer leaves out the UAE framework
  const pol = await submitForm('setup-rules', answers, ctx);
  assert.match(pol.text, /policy is ready/, 'submitting step 2 creates the policy');
  assert.equal(org.setup.status, 'done');
  assert.doesNotMatch(pol.file.content, /\[[A-Z][^\]]*\]/, 'no placeholders left for the customer');
  assert.doesNotMatch(pol.file.content, /UAE Charter for the Development/, 'deselected law is left out');
  assert.equal((await runCommand('policy', ctx)).kind, 'policy', 'pressing the policy button later goes straight to the policy');
  assert.match(pol.file.content, /SDAIA/);
  assert.match(pol.file.content, /ISO 42001 5\.2/);
  for (const c of ['register', 'report', 'iso', 'regs', 'tasks']) {
    const r = await runCommand(c, ctx);
    assert.match(r.text, /part of gaic\.now Pro/, c);
  }
  const trial = await runCommand('upgrade trial', ctx);
  assert.match(trial.text, /trial started/);
  assert.equal(org.settings.plan, 'pro');
  assert.equal((await runCommand('register', ctx)).form.id, 'intake');
});

test('ISO 42001: every clause and Annex A control is covered and evidence moves readiness', async () => {
  const { ISO_ITEMS, ISO_TO_CONTROLS, isoReadiness, soaHtml } = await import('../src/core/iso42001.js');
  for (const i of ISO_ITEMS) assert.ok(ISO_TO_CONTROLS[i.ref].length, i.ref);
  const { org, store } = fresh('eu', ['eu']);
  const before = isoReadiness(org).score;
  for (const c of ['MS-01', 'GOV-01', 'GOV-02', 'MS-03']) await runCommand(`evidence org ${c} implemented`, { org, userId: 'UADMIN', store });
  const after = isoReadiness(org);
  assert.ok(after.score > before);
  assert.equal(after.groups.find((g) => g.ref === '5').score > 0, true);
  assert.match(soaHtml(org), /Statement of Applicability/);
  const iso = await runCommand('iso', { org, userId: 'UADMIN', store });
  assert.match(iso.text, /ISO\/IEC 42001 readiness/);
  const reg = await runCommand('reg eu-ai-act', { org, userId: 'UADMIN', store });
  assert.ok(reg.blocks.some((b) => /→ ISO/.test(b.text || '')));
});

test('multi-region: region leads, per-region channels, scores and region reports', async () => {
  const { org, store } = fresh('sa', ['sa', 'eu', 'us']);
  const ctx = { org, userId: 'UADMIN', store };
  await runCommand('setup', ctx);
  await submitForm('setup-org', { orgName: 'Global Co', sector: 'technology', size: 'lg', hq: 'sa', regions: ['sa', 'eu', 'us'] }, ctx);
  await submitForm('setup-rules', { frameworks: ['iso-42001'] }, ctx);
  const people = setupForm(org, 'setup-people');
  assert.deepEqual(people.questions.filter((q) => q.id.startsWith('lead_')).map((q) => q.id), ['lead_sa', 'lead_eu', 'lead_us']);
  await submitForm('setup-people', { compliance: [], owners: ['UOWN'], viewers: [], lead_sa: ['ULSA'], lead_eu: ['ULEU'], defaultRole: 'contributor' }, ctx);
  await submitForm('setup-alerts', { alertDays: ['30'], digestDay: 'mon', privacy: 'private', regionChannels: true, sendWelcome: true }, ctx);
  const fin = await runCommand('setup finish', ctx);
  assert.equal(org.members.ULSA, 'compliance');
  assert.deepEqual(org.settings.regionLeads, { sa: ['ULSA'], eu: ['ULEU'] });
  assert.ok(fin.effects[0].channels.some((c) => c.name === 'gaic-alerts-eu'));
  assert.ok(fin.effects.some((e) => e.type === 'invite' && e.channel === 'alerts-sa' && e.users.includes('ULSA')));
  await submitForm('intake', { name: 'Hiring AI', role: 'deployer', regions: ['EU', 'US-NYC'], decisionDomains: ['employment'] }, { org, userId: 'UOWN', store });
  await submitForm('intake', { name: 'Chatbot', role: 'deployer', regions: ['SA'], flags: ['interactsWithPublic'] }, { org, userId: 'UOWN', store });
  const scores = cards.regionScores(org);
  assert.deepEqual(scores.map((x) => [x.key, x.systems]), [['sa', 1], ['eu', 1], ['us', 1]]);
  const r = await runCommand('report region eu', ctx);
  assert.ok(r.report.regulations.every((g) => ['eu-ai-act', 'iso-42001'].includes(g.regulation.id)), r.report.regulations.map((g) => g.regulation.id).join());
  assert.match(cards.regionsCard(org).text, /by region/);
  assert.ok(cards.adminPanel(org, 'UADMIN').blocks.some((b) => /By region/.test(b.text || '')));
});

test('free policy follows the reference template: every section and annex, tailored', async () => {
  const { policyDocument, policyHtml } = await import('../src/core/policy.js');
  const { newOrg } = await import('../src/core/store.js');
  const org = newOrg({ id: 'p1', platform: 'slack', name: 'Acme Industrial' });
  org.settings = { ...org.settings, sector: 'manufacturing', sizeBand: 'lg', homeRegion: 'sa', regions: ['sa', 'eu'], plan: 'free' };
  const d = policyDocument(org);
  assert.deepEqual(d.sections.map((s) => s.title.split(' ')[0]), ['Document', 'Purpose', 'Scope', 'Definitions', 'Guiding', 'Governance', 'AI', 'AI', 'Acceptable', 'Data', 'Third-party', 'Business-', 'Oversight,']);
  assert.deepEqual(d.annexes.map((a) => a.title.slice(0, 7)), ['Annex A', 'Annex B', 'Annex C']);
  const { savePolicyDetails } = await import('../src/core/policy.js');
  savePolicyDetails(org, { owner: 'Chief Risk Officer', governingBody: 'Board of Directors', riskCommittee: 'Audit Committee', chair: 'Group CEO', effective: '1 January 2027', isoMonths: '18', business_eu: 'Power transformers', entities: 'Acme Arabia, Saudi Arabia, switchgear', tools: ['m365-copilot', 'github-copilot'], otherTools: 'Internal RAG assistant' });
  const html = policyHtml(org);
  for (const f of ['Chief Risk Officer', 'Audit Committee', 'Group CEO', '1 January 2027', '18 months', 'Power transformers', 'Acme Arabia', 'switchgear', 'Microsoft 365 Copilot', 'GitHub Copilot', 'Internal RAG assistant']) assert.ok(html.includes(f), f);
  assert.doesNotMatch(html, /\[[A-Z][^\]]*\]/);
  for (const must of ['Policy ID', 'Human-on-the-loop', 'Integrity and fairness', 'AI governance structure', 'R = Responsible', 'Escalation rules', 'Retirement.', 'Which tools for which data', 'Verify before you rely', 'Data sovereignty', 'Minimum contract terms', 'Regulatory watch', 'Exceptions.', 'Breaches.', 'Any tool not in Annex B is not approved', 'PDPL', 'NCA', 'GDPR', 'NIS2', 'EU AI Act', 'SDAIA', 'test certificates', 'ISO 42001 5.2'])
    assert.ok(html.includes(must), must);
  assert.doesNotMatch(html, /undefined|NaN|\[object/);
  // A different sector and regions change the content, not the structure.
  const o2 = newOrg({ id: 'p2', platform: 'teams', name: 'Northwind Bank' });
  o2.settings = { ...o2.settings, sector: 'financial', sizeBand: 'sm', homeRegion: 'uk', regions: ['uk', 'us'], plan: 'free' };
  const h2 = policyHtml(o2);
  assert.equal(policyDocument(o2).sections.length, 13);
  assert.match(h2, /UK GDPR/);
  assert.match(h2, /Colorado AI Act/);
  assert.match(h2, /credit/);
  assert.doesNotMatch(h2, /SDAIA|test certificates/);
});

test('policy: Word download, edit any section, Pro benefits card after first delivery', async () => {
  const { org, store } = fresh('sa', ['sa', 'eu']);
  org.settings.plan = 'free';
  const files = [];
  const ctx = { org, userId: 'UADMIN', store, publishReport: async () => 'https://x/policy', publishFile: async (bytes, name) => { files.push({ bytes, name }); return 'https://x/word'; } };
  await submitForm('setup-org', { orgName: 'Najm Industrial', sector: 'manufacturing', size: 'md', hq: 'sa', regions: ['sa', 'eu'] }, ctx);
  const step2 = setupForm(org, 'setup-rules');
  const pol = await submitForm('setup-rules', Object.fromEntries(step2.questions.map((q) => [q.id, q.default ?? ''])), ctx);
  // Word document
  assert.equal(files.length, 1);
  assert.match(files[0].name, /\.docx$/);
  const bytes = Buffer.from(files[0].bytes);
  assert.equal(bytes.subarray(0, 2).toString(), 'PK');
  assert.ok(bytes.includes(Buffer.from('word/document.xml')) && bytes.includes(Buffer.from('Najm Industrial')));
  assert.ok(toSlackBlocks(pol).some((b) => b.type === 'actions' && b.elements.some((e) => e.url === 'https://x/word')), 'Download Word button');
  // Pro benefits card follows the first delivery only
  assert.equal(pol.effects.length, 1);
  assert.match(pol.effects[0].response.text, /Pro/);
  assert.equal((await runCommand('policy', ctx)).effects.length, 0);
  // Edit a section: pick, then change document control, scope and governance
  const pick = await runCommand('policy-edit', ctx);
  assert.equal(pick.form.id, 'policy-edit-pick');
  assert.ok(pick.form.questions[0].options.length === 16, 'every section and annex can be edited');
  const dc = await submitForm('policy-edit-pick', { section: 'document-control' }, ctx);
  assert.equal(dc.next.id, 'policy-edit');
  const a = Object.fromEntries(dc.next.questions.map((q) => [q.id, q.default ?? '']));
  const versionKey = dc.next.questions.find((q) => q.label.includes('Version')).id;
  a[versionKey] = 'Version 2.1';
  const saved = await submitForm('policy-edit', a, { ...ctx, meta: dc.next.meta });
  assert.match(saved.file.content, /Version 2\.1/);
  const gov = (await submitForm('policy-edit-pick', { section: 'governance' }, ctx)).next;
  const g = Object.fromEntries(gov.questions.map((q) => [q.id, q.default ?? '']));
  const lv = gov.questions.find((q) => q.label.includes('Governance levels')).id;
  g[lv] = 'Board of Directors\nAI Steering Group\nAll users';
  const g2 = await submitForm('policy-edit', g, { ...ctx, meta: gov.meta });
  assert.match(g2.file.content, /AI Steering Group/);
  assert.match(g2.file.content, /Version 2\.1/, 'earlier edits are kept');
  // Reset restores the generated text
  const r = await submitForm('policy-edit', { ...a, reset: true }, { ...ctx, meta: dc.next.meta });
  assert.doesNotMatch(r.file.content, /Version 2\.1/);
});
