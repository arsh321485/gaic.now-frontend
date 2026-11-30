// Seed a demo organisation and print/generate a compliance report: `npm run demo`
import fs from 'node:fs';
import { MemoryStore, newOrg } from '../src/core/store.js';
import { runCommand } from '../src/core/commands.js';

export async function seedDemo(store = new MemoryStore()) {
  const org = newOrg({ id: 'demo', platform: 'slack', name: 'Acme Global Bank', installerUserId: 'U_ADMIN' });
  store.saveOrg(org);
  const ctx = { org, userId: 'U_ADMIN', store };
  const run = (t) => runCommand(t, ctx);
  await run('system add "CV Screening Assistant" regions=EU,US-CO,US-NYC,US-IL,SA role=deployer domains=employment flags=personalData');
  await run('system add "Customer Service Chatbot" regions=EU,UK,SG,SA,AE,US-CA role=provider flags=interactsWithPublic,generatesContent,personalData');
  await run('system add "Credit Decisioning Model" regions=EU,UK,US-CO,US-CA,KR,BR,IN role=both domains=credit flags=personalData');
  await run('system add "Marketing Image Generator" regions=CN,JP,KR,IN,CA role=deployer flags=generatesContent,deepfake');
  for (const c of ['GOV-01 implemented', 'GOV-02 implemented', 'GOV-03 partial', 'INV-01 implemented', 'INC-01 partial', 'VEN-01 planned']) await run(`evidence org ${c}`);
  for (const c of ['RSK-01 implemented', 'FAIR-01 implemented https://wiki/bias-audit', 'TRN-01 implemented', 'HUM-01 partial', 'IMP-01 planned', 'DOC-02 implemented']) await run(`evidence "CV Screening" ${c}`);
  for (const c of ['RSK-01 implemented', 'TRN-01 implemented', 'TRN-02 partial', 'TST-01 partial', 'DAT-02 implemented']) await run(`evidence "Customer Service" ${c}`);
  for (const c of ['RSK-01 implemented', 'RSK-03 partial', 'DOC-01 implemented', 'FAIR-01 partial', 'HUM-02 implemented']) await run(`evidence "Credit" ${c}`);
  return { org, ctx, run };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { run } = await seedDemo();
  const res = await run('report');
  console.log(res.markdown);
  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync('data/demo-report.html', res.file.content);
  console.log('\n📄 HTML report written to data/demo-report.html');
}
