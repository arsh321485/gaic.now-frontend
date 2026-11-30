import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOWS, dataflowSvg, flowForCommand } from '../src/core/dataflows.js';
import { Sim } from '../src/prototype/sim.js';

test('every data flow is well formed and renders', () => {
  assert.equal(FLOWS.length, 10);
  for (const f of FLOWS) {
    const ids = new Set(f.nodes.map((n) => n[0]));
    for (const [a, b] of f.edges) assert.ok(ids.has(a) && ids.has(b), `${f.id}: ${a} → ${b}`);
    assert.ok(f.stored.length && f.never.length);
    assert.match(dataflowSvg(f), /^<svg[\s\S]*<\/svg>$/);
  }
  assert.equal(flowForCommand('report region eu'), 'report');
  assert.equal(flowForCommand('evidence-form org GOV-01'), 'evidence');
  assert.equal(flowForCommand('policy'), 'policy');
});

test('prototype simulator: free policy, then Pro with regional channels', async () => {
  const s = new Sim({ platform: 'teams', plan: 'free', regions: ['eu', 'uk'], orgName: 'Test Co' });
  s.install();
  await s.press('UADMIN', 'dm:UADMIN', 'setup finish');
  const { form } = await s.press('UADMIN', 'dm:UADMIN', 'policy');
  assert.equal(form.id, 'policy-details');
  await s.submit('UADMIN', 'dm:UADMIN', form, Object.fromEntries(form.questions.map((q) => [q.id, q.default ?? ''])));
  assert.ok(s.org.policy && s.reports.size === 1);
  await s.press('UADMIN', 'dm:UADMIN', 'report');
  assert.match(s.conv('dm:UADMIN').messages.at(-1).res.text, /Pro/);
  await s.seed();
  assert.equal(s.org.settings.plan, 'pro');
  assert.ok(s.conv('ch:alerts-uk') && s.conv('ch:governance').members.has('UOWN'));
  assert.equal(s.org.systems.length, 2);
  assert.equal(s.simulateAlert().error, undefined);
});

test('prototype simulator: Google Chat names spaces by display name', async () => {
  const s = new Sim({ platform: 'gchat', plan: 'pro', regions: ['eu'], orgName: 'Test Co' });
  s.install();
  assert.equal(s.conv('general').name, 'General');
  assert.match(s.conv('general').messages.at(-1).res.blocks[0].text, /Google Workspace/);
  await s.seed();
  const gov = s.conv('ch:governance');
  assert.ok(gov && !gov.name.startsWith('#') && !gov.name.includes('-'));
  assert.ok(!s.label('ch:governance').startsWith('#'));
});
