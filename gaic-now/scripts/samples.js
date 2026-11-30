// Writes sample outputs for developers to samples/: the three documents gaic.now generates
// (compliance report, AI policy, ISO 42001 readiness / SoA) and one card rendered for each
// platform (Slack Block Kit, Teams Adaptive Card, Google Chat cardsV2) plus a form for each.
// It also renders the contextual images (samples/images/*.png): read-only information is sent as an
// image and only buttons and forms stay as cards. Run: npm run samples
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedDemo } from './demo.js';
import { toSlackBlocks, formModal } from '../src/slack/render.js';
import { toAdaptiveCard, formCard } from '../src/teams/render.js';
import { toChatMessage, formMessage } from '../src/gchat/render.js';
import { setupForm } from '../src/core/onboarding.js';
import { policyForm, savePolicyDetails, policyDocx } from '../src/core/policy.js';
import { setImagePublisher, imageFirst } from '../src/core/visuals.js';
import { renderPng, closeRenderer } from '../src/visuals/service.js';
import { alertCard } from '../src/core/cards.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'samples');
fs.mkdirSync(path.join(out, 'cards'), { recursive: true });
const write = (name, content) => fs.writeFileSync(path.join(out, name), typeof content === 'string' ? content : JSON.stringify(content, null, 2));

const { org, run } = await seedDemo();
org.settings.regions = org.settings.regions || ['eu', 'uk', 'us', 'sa'];

const report = await run('report');
write('compliance-report.html', report.file.content);
write('compliance-report.md', report.markdown || '');
// The policy details form, answered with its defaults (as pressing Create my policy would)
write('cards/neutral-policy-details-form.json', policyForm(org));
savePolicyDetails(org, Object.fromEntries(policyForm(org).questions.map((q) => [q.id, q.default ?? ''])));
const policy = await run('policy');
write('ai-policy.html', policy.file.content);
fs.writeFileSync(path.join(out, 'ai-policy.docx'), policyDocx(org));
const iso = await run('iso');
write('iso42001-readiness-soa.html', iso.file.content);

// One neutral response, rendered for each platform
write('cards/neutral-response.json', { text: report.text, blocks: report.blocks });
write('cards/slack-blocks.json', toSlackBlocks(report));
write('cards/teams-adaptive-card.json', toAdaptiveCard(report));
write('cards/gchat-cardsV2.json', toChatMessage(report));

// One neutral form, rendered for each platform
const form = setupForm(org, 'setup-org');
write('cards/neutral-form.json', form);
write('cards/slack-modal.json', formModal(form));
write('cards/teams-form-card.json', formCard(form));
write('cards/gchat-form-card.json', formMessage(form));

// Image-first: the same report as Slack / Teams / Google Chat send it with images on
setImagePublisher(() => 'https://gaic.example.com/v/EXAMPLE_IMAGE_ID.png');
write('cards/slack-blocks-with-image.json', toSlackBlocks(report));
write('cards/teams-adaptive-card-with-image.json', toAdaptiveCard(report, { org: org.name }));
write('cards/gchat-cardsV2-with-image.json', toChatMessage(report, { org: org.name }));
setImagePublisher(null);

// Contextual images, rendered with headless Chromium exactly as the server does
const names = Object.fromEntries(Object.entries(org.people || {}).map(([id, p]) => [id, p.name || id]));
fs.mkdirSync(path.join(out, 'images'), { recursive: true });
const sysId = org.systems[0]?.id;
const shots = {
  'compliance-report': report, 'iso42001-readiness': iso, 'ai-policy': policy,
  'control-panel': await run('admin'), 'home': await run('home'), 'region-briefing': await run('briefing'),
  'weekly-digest': await run('digest'), 'compliance-by-region': await run('regions'), 'my-tasks': await run('tasks'),
  'library': await run('library'), ...(sysId ? { 'system-assessment': await run(`assess ${sysId}`) } : {}),
};
const reg = (org.settings.regions || [])[0];
try { shots['deadline-alert'] = alertCard(org, { kind: 'deadline', key: 'sample', regulationId: null, text: 'EU AI Act: obligations for high-risk AI systems apply in 30 day(s) (2026-12-29).', region: reg }); } catch { /* optional */ }
let n = 0;
try {
  for (const [name, res] of Object.entries(shots)) {
    const v = imageFirst(res).visual;
    if (!v) continue;
    fs.writeFileSync(path.join(out, 'images', `${name}.png`), await renderPng(v, { names, org: org.name, scale: 2 }));
    n += 1;
  }
} catch (e) {
  console.warn(`images skipped: ${e.message}`);
} finally {
  await closeRenderer();
}
console.log(`${n} contextual images written to samples/images/`);
console.log(`samples written to ${path.relative(process.cwd(), out)}/`);
