import { reportVisual, assessmentVisual } from './visuals.js';
import { REGULATIONS, getRegulation } from './regulations/index.js';
import { REGION_LABELS, TIER_LABEL } from './regulations/helpers.js';
import { CONTROLS, getControl } from './controls.js';
import { assessSystem, assessOrg, gapAnalysis, STATUS_ICON, ORG_LEVEL_CONTROLS } from './engine.js';
import { profileFromAnswers, validateAnswers, parseKeyValueArgs } from './assessment.js';
import { upcomingDeadlines } from './alerts.js';
import { reportHtml, reportMarkdown } from './report.js';
import { newId, audit } from './store.js';
import { INTAKE_QUESTIONS, EVIDENCE_QUESTIONS } from './assessment.js';
import { intakeDefaults } from './region-packs.js';
import { roleOf, can, mention, btn } from './blocks.js';
import {
  homeCard, adminPanel, peopleCard, regionBriefing, checklistCard, reviewRequest, weeklyDigest,
  accessRequest, deniedCard, myTasks, reviewOutcome, roleWelcome, reviewers, admins,
} from './cards.js';
import { setupCommand, submitSetupStep, finishSetup, SETUP_STEPS } from './onboarding.js';
import { upgradeCard, proBenefitsCard, freeHome, policyCard, isoCard, regionsCard, planOf, regionScores, REGION_FLAG } from './cards.js';
import { policyHtml, policyDocx, policyForm, policyDetails, savePolicyDetails, policyEditPicker, policySectionForm, savePolicyEdit } from './policy.js';
import { soaHtml, isoReadiness, isoRefsFor } from './iso42001.js';
import { scopedToRegion } from './region-packs.js';
import { REGIONS } from './regions.js';

/** What the free plan includes: the AI policy, setup to tailor it, and the way to upgrade. */
const FREE_COMMANDS = new Set(['help', 'home', 'hi', 'hello', '', 'setup', 'settings', 'policy', 'policy-form', 'policy-edit', 'upgrade', 'request-access', 'people', 'people-form', 'role']);
const FEATURE_NAME = { register: 'Registering AI systems', new: 'Registering AI systems', 'system add': 'Registering AI systems', systems: 'The AI system register', assess: 'Assessments', evidence: 'Evidence tracking', 'evidence-form': 'Evidence tracking', gaps: 'Gap analysis', report: 'The compliance report', regs: 'The regulation library', library: 'The regulation library', reg: 'The regulation library', controls: 'The control catalogue', deadlines: 'Deadline tracking', tasks: 'Tasks', checklist: 'The starter checklist', briefing: 'Region briefings', digest: 'The weekly digest', review: 'Reviews', iso: 'ISO/IEC 42001 readiness', soa: 'ISO/IEC 42001 readiness', regions: 'Region reports', admin: 'The control panel', panel: 'The control panel' };

/**
 * Platform-neutral command layer. Slack and Teams adapters parse their own input,
 * call `runCommand`, and render the neutral response:
 *   { text, blocks: [...], openForm?, file? }
 * Block types: header | section {text, fields?} | facts {items:[[k,v]]} | divider | context | actions {buttons:[{label, command|url, style}]}
 * Text uses **bold** and `code`; adapters convert to mrkdwn / Adaptive Card markdown.
 */

export { roleOf };
const VALID_STATUS = ['implemented', 'partial', 'planned', 'missing', 'na'];

const H = (text) => ({ type: 'header', text });
const S = (text, fields) => ({ type: 'section', text, ...(fields ? { fields } : {}) });
const C = (text) => ({ type: 'context', text });
const D = { type: 'divider' };
const A = (...buttons) => ({ type: 'actions', buttons });
const reply = (text, blocks) => ({ text, blocks: blocks || [S(text)] });
const denied = (need) => deniedCard(need);

/** Wrap a {response, effects, form, next} result from onboarding into a neutral response. */
const wrap = (r) => (r.form ? { text: `Opening ${r.form.title}…`, form: r.form, blocks: [] } : { ...r.response, effects: r.effects || [] });

/** Build a neutral form spec from a question list, with per-field defaults. */
export function formSpec(id, title, submit, questions, { defaults = {}, meta, intro } = {}) {
  return { id, title, submit, intro, meta, questions: questions.map((q) => (defaults[q.id] !== undefined ? { ...q, default: defaults[q.id] } : q)) };
}
export const intakeForm = (org) => formSpec('intake', 'gaic.now · New AI system', 'Assess 🚀', INTAKE_QUESTIONS, { defaults: { regions: intakeDefaults(org), orgSize: org?.settings?.orgSize, publicSector: org?.settings?.sector === 'public' } });
export const evidenceForm = (scope, controlId) => formSpec('evidence', 'gaic.now · Evidence', 'Save ✅', EVIDENCE_QUESTIONS, { defaults: controlId ? { controlId, status: 'implemented' } : {}, meta: { scope } });
const PEOPLE_QUESTIONS = [
  { id: 'users', type: 'users', label: '👥 People', required: true },
  { id: 'role', type: 'select', label: '🔑 Give them this role', required: true, options: [
    { value: 'compliance', label: '🛡️ Compliance' }, { value: 'contributor', label: '🧑‍💻 Contributor (AI system owner)' },
    { value: 'viewer', label: '👀 Viewer' }, { value: 'admin', label: '🔑 Admin' }] },
  { id: 'welcome', type: 'checkbox', label: '👋 Send them a welcome message', default: true },
];
const REVIEW_QUESTIONS = [{ id: 'note', type: 'textarea', label: '📝 What needs to change?', required: true }];
const CHANNELS_FOR_ROLE = { admin: ['governance', 'alerts', 'reports'], compliance: ['governance', 'alerts', 'reports'], contributor: ['governance', 'alerts'], viewer: ['reports'] };

export function findSystem(org, q) {
  if (!q) return null;
  q = q.trim().replace(/^"(.*)"$/, "$1");
  const s = q.toLowerCase();
  return org.systems.find((x) => x.id === q) || org.systems.find((x) => x.name.toLowerCase() === s) || org.systems.find((x) => x.name.toLowerCase().startsWith(s));
}

/** Split `"quoted name" rest` or `word rest`. */
function firstArg(text) {
  const m = text.match(/^\s*"([^"]+)"\s*(.*)$/s) || text.match(/^\s*(\S+)\s*(.*)$/s);
  return m ? [m[1], m[2]] : ['', ''];
}

export const COMMANDS = {
  help: { usage: 'help', desc: 'Show what gaic.now can do' },
  register: { usage: 'register', desc: 'Open the AI-system intake form' },
  'system add': { usage: 'system add "Name" regions=EU,US-CO role=deployer domains=employment flags=personalData', desc: 'Register a system from the command line' },
  systems: { usage: 'systems', desc: 'List AI systems with risk tier and score' },
  assess: { usage: 'assess <system>', desc: 'Which laws apply, at what tier, and what is outstanding' },
  evidence: { usage: 'evidence <system|org> <CONTROL> <implemented|partial|planned|missing|na> [note]', desc: 'Record control status/evidence' },
  gaps: { usage: 'gaps [system]', desc: 'Top actions ranked by regulatory impact' },
  report: { usage: 'report [system]', desc: '📊 Generate the compliance-level report' },
  regs: { usage: 'regs [region]', desc: 'Browse the regulation library' },
  reg: { usage: 'reg <id>', desc: 'Regulation detail' },
  controls: { usage: 'controls', desc: 'Unified control catalogue' },
  deadlines: { usage: 'deadlines [days]', desc: 'Upcoming regulatory milestones for your systems' },
  role: { usage: 'role <user> <viewer|contributor|compliance|admin>', desc: 'Grant access (admin)' },
};

export async function runCommand(input, ctx) {
  const { org, userId, store } = ctx;
  const text = (input || '').trim().replace(/^gaic\s+/i, '');
  const [cmd0, ...restParts] = text.split(/\s+/);
  let cmd = (cmd0 || 'help').toLowerCase();
  let rest = restParts.join(' ');
  if (cmd === 'system' && /^add\b/i.test(rest)) { cmd = 'system add'; rest = rest.replace(/^add\s*/i, ''); }
  if (planOf(org) === 'free' && !FREE_COMMANDS.has(cmd) && FEATURE_NAME[cmd]) return upgradeCard(org, FEATURE_NAME[cmd]);

  switch (cmd) {
    case 'policy-edit': {
      if (!can(org, userId, 'admin')) return denied('admin');
      const section = rest.trim();
      const form = section ? policySectionForm(org, section) : policyEditPicker(org);
      return { text: 'Edit your AI policy', form: form || policyEditPicker(org), blocks: [] };
    }
    case 'policy-form':
      if (!can(org, userId, 'admin')) return denied('admin');
      return { text: 'Your AI policy details', form: policyForm(org), blocks: [] };
    case 'policy': {
      // Everything the policy needs from the customer is asked in one form first.
      if (!policyDetails(org).done && can(org, userId, 'admin')) return { text: 'Your AI policy details', form: policyForm(org), blocks: [] };
      return generatePolicy(ctx);
    }
    case 'iso':
    case 'soa': {
      const html = soaHtml(org);
      const url = ctx.publishReport ? await ctx.publishReport(html, 'gaic.now-ISO42001-readiness.html') : null;
      return { ...isoCard(org, url), file: { name: 'gaic.now-ISO42001-readiness.html', content: html, mime: 'text/html' }, kind: 'iso' };
    }
    case 'regions':
      return regionsCard(org);
    case 'upgrade': {
      if (rest.trim() !== 'trial') return upgradeCard(org, planOf(org) === 'free' ? 'Compliance tracking' : 'Everything');
      if (!can(org, userId, 'admin')) return denied('admin');
      const ends = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
      org.settings.plan = 'pro';
      org.settings.trialEnds = ends;
      audit(org, userId, 'plan.trial', { ends });
      store?.saveOrg(org);
      const needsSetup = !org.channels?.governance;
      return reply(`⭐ Pro trial started, until ${ends}.`, [
        S(`⭐ **Your 14-day Pro trial has started** (until ${ends}). Everything is unlocked for your whole team.`),
        A(...(needsSetup ? [btn('⚙️ Set up your team and channels', 'setup step 3', 'primary')] : []), btn('➕ Register AI system', 'register', needsSetup ? undefined : 'primary'), btn('🏅 ISO 42001 readiness', 'iso')),
      ]);
    }
    case 'help':
    case 'home':
    case 'hi':
    case 'hello':
    case '':
      return help(org, userId);
    case 'admin':
    case 'panel':
      if (!can(org, userId, 'compliance')) return denied('compliance');
      return adminPanel(org, userId);
    case 'setup':
    case 'settings':
      if (!can(org, userId, 'admin')) return denied('admin');
      return wrap(setupCommand(rest, ctx));
    case 'people':
      if (!can(org, userId, 'admin')) return denied('admin');
      return peopleCard(org);
    case 'people-form':
      if (!can(org, userId, 'admin')) return denied('admin');
      return { text: 'Opening People and roles…', blocks: [], form: formSpec('people-roles', 'gaic.now · People', 'Save ✅', PEOPLE_QUESTIONS, { intro: '👥 Pick people and the role they should have. gaic.now adds them to the right channels.' }) };
    case 'briefing':
      return regionBriefing(org);
    case 'checklist':
      return checklistCard(org);
    case 'tasks':
      return myTasks(org, userId);
    case 'digest':
      if (!can(org, userId, 'compliance')) return denied('compliance');
      return weeklyDigest(org);
    case 'review':
      return review(rest, ctx);
    case 'request-access': {
      const need = ['contributor', 'compliance', 'admin'].includes(rest.trim()) ? rest.trim() : 'contributor';
      const to = admins(org).filter((id) => id !== userId);
      audit(org, userId, 'access.request', { need });
      store?.saveOrg(org);
      return { ...reply(`🙋 Done. ${to.length ? `${to.length} admin(s) have been asked` : 'Your admins have been asked'} to give you **${need}** access. You will get a message when it is granted.`), effects: to.map((id) => ({ type: 'dm', user: id, response: accessRequest(org, userId, need) })) };
    }
    case 'register':
    case 'new':
      if (!can(org, userId, 'contributor')) return denied('contributor');
      return { text: 'Opening the AI system intake form…', openForm: 'intake', form: intakeForm(org), blocks: [S('🤖 **Register an AI system**: answer a few questions and gaic.now will map it to every applicable law.'), A({ label: '➕ Open intake form', command: 'register', style: 'primary' })] };
    case 'system add':
      if (!can(org, userId, 'contributor')) return denied('contributor');
      return registerSystem(parseKeyValueArgs(rest), ctx);
    case 'systems':
      return listSystems(org);
    case 'assess':
      return assess(org, rest);
    case 'evidence':
      if (!can(org, userId, 'contributor')) return denied('contributor');
      return recordEvidence(rest, ctx);
    case 'evidence-form': {
      if (!can(org, userId, 'contributor')) return denied('contributor');
      const [scopeArg, ctlArg] = firstArg(rest);
      const controlId = CONTROLS[(ctlArg || '').trim().toUpperCase()] ? ctlArg.trim().toUpperCase() : null;
      const sys = scopeArg.toLowerCase() === 'org' || !scopeArg ? null : findSystem(org, scopeArg) || findSystem(org, rest.trim());
      if (!sys && !can(org, userId, 'compliance')) return denied('compliance');
      return { text: 'Opening the evidence form…', openForm: 'evidence', scope: sys ? sys.id : 'org', form: evidenceForm(sys ? sys.id : 'org', controlId), blocks: [S(`🧾 **Record evidence** for ${sys ? sys.name : 'the organisation'}`), A({ label: '🧾 Open evidence form', command: `evidence-form ${sys ? sys.id : 'org'}`, style: 'primary' })] };
    }
    case 'gaps':
      return gaps(org, rest);
    case 'report':
      if (!can(org, userId, 'viewer')) return denied('viewer');
      return report(org, rest, ctx);
    case 'regs':
    case 'library':
      return regs(rest);
    case 'reg':
      return regDetail(rest);
    case 'controls':
      return controls();
    case 'deadlines':
      return deadlines(org, rest);
    case 'role':
      if (!can(org, userId, 'admin')) return denied('admin');
      return setRole(rest, ctx);
    default: {
      const res = help(org, userId);
      res.blocks.unshift(S("🤔 I didn't catch that. Here's what you can do:"));
      return res;
    }
  }
}

function help(org, userId) {
  return planOf(org) === 'free' ? freeHome(org, userId) : homeCard(org, userId);
}

export function registerSystem(answers, ctx) {
  const { org, userId, store } = ctx;
  answers = { role: 'deployer', ...answers };
  const errors = validateAnswers(answers);
  if (Object.keys(errors).length) {
    return { ...reply(`⚠️ Please fix: ${Object.entries(errors).map(([k, v]) => `${k} – ${v}`).join('; ')}`), errors };
  }
  const system = {
    id: newId('sys'),
    name: answers.name,
    description: answers.description || '',
    owner: answers.owner || userId,
    profile: profileFromAnswers(answers),
    createdBy: userId,
    createdAt: new Date().toISOString(),
  };
  org.systems.push(system);
  audit(org, userId, 'system.register', { id: system.id, name: system.name });
  store?.saveOrg(org);
  const res = assess(org, system.id);
  res.text = `✅ Registered ${system.name}. ${res.text}`;
  if (res.visual) res.visual.badge = 'Registered';
  res.blocks.unshift(S(`✅ **${system.name}** registered.`));
  res.system = system;
  res.effects = [];
  if (['high', 'prohibited'].includes(res.assessment.topTier)) {
    system.review = { status: 'pending', requestedAt: new Date().toISOString() };
    store?.saveOrg(org);
    const card = reviewRequest(org, system);
    const to = reviewers(org).filter((id) => id !== userId);
    res.effects = to.length ? to.map((id) => ({ type: 'dm', user: id, response: card })) : [{ type: 'post', channel: 'governance', response: card }];
    res.blocks.splice(1, 0, S(`⏳ This is a **${TIER_LABEL[res.assessment.topTier]}** system, so it has been sent to your compliance team for review.`));
  }
  return res;
}

function listSystems(org) {
  if (!org.systems.length) return reply('No AI systems yet. Register your first one. 🚀', [S('No AI systems yet. 🚀'), A({ label: '➕ Register AI system', command: 'register', style: 'primary' })]);
  const rows = org.systems.map((s) => {
    const a = assessSystem(org, s);
    return `${a.rag.icon} **${s.name}** – ${a.score ?? '–'}% · ${TIER_LABEL[a.topTier]} · ${a.regulations.length} law(s)`;
  });
  return reply(`${org.systems.length} AI systems`, [H(`🤖 AI systems (${org.systems.length})`), S(rows.join('\n')), A({ label: '📊 Full report', command: 'report', style: 'primary' })]);
}

function assess(org, q) {
  const s = findSystem(org, q);
  if (!s) return reply(`❓ I couldn't find that AI system.`, [S('❓ I couldn\'t find that AI system.'), A({ label: '🤖 List AI systems', command: 'systems', style: 'primary' })]);
  const a = assessSystem(org, s);
  const blocks = [
    H(`${a.rag.icon} ${s.name} – ${a.score ?? '–'}% compliant`),
    S(`Highest risk tier: **${TIER_LABEL[a.topTier]}**${a.prohibited ? '\n⛔ **At least one regime treats this use as prohibited. Escalate to legal before further use.**' : ''}`),
    D,
  ];
  for (const r of a.regulations) {
    const open = r.obligationScores.filter((o) => o.score < 1);
    blocks.push(S(
      `${r.rag.icon} **${r.regulation.shortName}** · ${TIER_LABEL[r.tier]} · ${r.score}%\n${open.slice(0, 4).map((o) => `${o.controls.map((c) => STATUS_ICON[c.status]).join('')} ${o.obligation.ref}: ${o.obligation.title}`).join('\n')}${open.length > 4 ? `\n…and ${open.length - 4} more` : ''}`,
    ));
    if (r.upcoming.length) blocks.push(C(`⏳ Upcoming: ${r.upcoming.map((u) => `${u.title} (from ${u.when.effective})`).join('; ')}`));
  }
  if (!a.regulations.length) blocks.push(S('No regulation in the library applies to this profile yet.'));
  blocks.push(A({ label: '🧾 Record evidence', command: `evidence-form ${s.id}`, style: 'primary' }, { label: '🎯 Gaps', command: `gaps "${s.name}"` }, { label: '📊 Report', command: `report "${s.name}"` }));
  return { text: `${s.name}: ${a.score ?? '–'}% across ${a.regulations.length} regulation(s)`, blocks, assessment: a, visual: assessmentVisual(s, a) };
}

function recordEvidence(rest, ctx) {
  const { org, userId, store } = ctx;
  const [target, after] = firstArg(rest);
  const [controlRaw, after2] = firstArg(after);
  const [statusRaw, note] = firstArg(after2);
  const controlId = (controlRaw || '').toUpperCase();
  const status = (statusRaw || '').toLowerCase();
  if (!target || !CONTROLS[controlId] || !VALID_STATUS.includes(status)) {
    return reply(`Usage: \`gaic ${COMMANDS.evidence.usage}\`\nExample: \`gaic evidence "CV screener" FAIR-01 implemented https://wiki/bias-audit-2026\``);
  }
  let scope = 'org';
  let label = 'Organisation-wide';
  if (target.toLowerCase() === 'org' && !can(org, userId, 'compliance')) return denied('compliance');
  if (target.toLowerCase() !== 'org') {
    const s = findSystem(org, target);
    if (!s) return reply(`❓ No system matching \`${target}\`.`);
    scope = s.id;
    label = s.name;
  }
  const link = (note.match(/https?:\/\/\S+/) || [])[0] || null;
  org.evidence.push({ id: newId('ev'), scope, controlId, status, note: note || '', link, by: userId, at: new Date().toISOString() });
  audit(org, userId, 'evidence.record', { scope, controlId, status });
  store?.saveOrg(org);
  const c = getControl(controlId);
  const hint = scope !== 'org' && ORG_LEVEL_CONTROLS.has(controlId) ? '\n💡 This is usually an organisation-wide control. Your compliance team can record it once for every system.' : '';
  return reply(`${STATUS_ICON[status]} ${c.icon} **${c.name}** marked **${status}** for ${label}.${hint}`, [
    S(`${STATUS_ICON[status]} ${c.icon} **${c.name}** marked **${status}** for ${label}.${hint}`),
    A({ label: '📋 Next task', command: 'tasks', style: 'primary' }, ...(scope !== 'org' ? [{ label: '🔎 Open assessment', command: `assess ${scope}` }] : [{ label: '✅ Starter checklist', command: 'checklist' }])),
  ]);
}

/** Evidence submitted from the Slack modal / Teams card (no typing needed). */
export function recordEvidenceForm(answers, ctx) {
  const scope = answers.scope && answers.scope !== 'org' ? (findSystem(ctx.org, answers.scope)?.id || 'org') : 'org';
  const target = scope === 'org' ? 'org' : `"${ctx.org.systems.find((x) => x.id === scope).name}"`;
  const note = [answers.link, answers.note].filter(Boolean).join(' ');
  if (!CONTROLS[answers.controlId] || !VALID_STATUS.includes(answers.status)) return { ...reply('⚠️ Please choose a control and a status.'), errors: { controlId: 'Required' } };
  return recordEvidence(`${target} ${answers.controlId} ${answers.status} ${note}`.trim(), ctx);
}

function gaps(org, q) {
  const systems = q ? [findSystem(org, q)].filter(Boolean) : org.systems;
  if (!systems.length) return reply(q ? `❓ No system matching \`${q}\`.` : 'No systems registered yet.');
  const g = gapAnalysis(systems.map((s) => assessSystem(org, s))).slice(0, 8);
  if (!g.length) return reply('🎉 No open gaps. Nice work!');
  return reply(`Top ${g.length} actions`, [
    H('🎯 Next best actions'),
    S(g.map((x, i) => `${i + 1}. ${x.control.icon} **${x.control.name}** (\`${x.controlId}\`) – ${x.systemName}\n      closes ${x.obligations.length} obligation(s): ${x.regulations.join(', ')}`).join('\n')),
    A({ label: '📋 Work through them', command: 'tasks', style: 'primary' }, { label: '📊 Compliance report', command: 'report' }),
  ]);
}

async function report(org, q, ctx) {
  const rm = (q || '').match(/^region\s+([a-z]+)$/i);
  const regionKey = rm && REGIONS[rm[1].toLowerCase()] ? rm[1].toLowerCase() : null;
  const scoped = regionKey ? { ...scopedToRegion(org, regionKey), name: `${org.name} · ${REGIONS[regionKey].name}` } : q ? { ...org, systems: [findSystem(org, q)].filter(Boolean) } : org;
  if (q && !regionKey && !scoped.systems.length) return reply(`❓ No system matching \`${q}\`.`);
  const r = assessOrg(scoped);
  const html = reportHtml(r);
  const markdown = reportMarkdown(r);
  const fileName = `gaic.now-compliance-report-${new Date().toISOString().slice(0, 10)}.html`;
  const url = ctx.publishReport ? await ctx.publishReport(html, fileName) : null;
  audit(org, ctx.userId, 'report.generate', { scope: q || 'org', score: r.score });
  ctx.store?.saveOrg(org);
  const blocks = [
    H(`📊 Compliance level: ${r.rag.icon} ${r.score ?? '–'}%`),
    S(`**${org.name}** · ${r.rag.label}`, [
      `🤖 **Systems**\n${r.counts.systems}`,
      `🔴 **High-risk**\n${r.counts.high}`,
      `📚 **Regulations**\n${r.counts.regulations}`,
      `🧩 **Open gaps**\n${r.counts.openGaps}`,
    ]),
    D,
    S(`**By regulation**\n${r.regulations.slice(0, 10).map((g) => `${g.rag.icon} ${g.regulation.shortName} – ${g.score}%`).join('\n') || '–'}`),
    S(`**Weakest domains**\n${r.domains.slice(0, 4).map((d) => `${d.rag.icon} ${d.domain} – ${d.score}%`).join('\n') || '–'}`),
    S(`**Top actions**\n${r.gaps.slice(0, 3).map((g, i) => `${i + 1}. ${g.control.icon} ${g.control.name} (${g.systemName})`).join('\n') || '🎉 None'}`),
  ];
  const iso = isoReadiness(org);
  blocks.push(S(`🏅 **ISO/IEC 42001 readiness** ${iso.score ?? '–'}% · ${iso.stage}`));
  const byRegion = regionKey ? [] : regionScores(org);
  if (byRegion.length > 1) blocks.push(S(`🌍 **By region**\n${byRegion.map((x) => `${x.rag.icon} ${REGION_FLAG[x.key]} ${REGIONS[x.key].name} – ${x.score ?? '–'}%`).join('\n')}`));
  blocks.push(A(...(url ? [{ label: '📄 Open full report', url, style: 'primary' }] : []), { label: '🏅 ISO 42001', command: 'iso' }, ...(byRegion.length > 1 ? [{ label: '🌍 Region reports', command: 'regions' }] : [])));
  blocks.push(C('Not legal advice. Draft/proposed regimes are flagged in the full report.'));
  const visual = reportVisual({ orgName: org.name, r, iso: regionKey ? null : iso, byRegion, scope: regionKey ? REGIONS[regionKey].name : q ? scoped.systems[0]?.name : null });
  return { visual, text: `Compliance level ${r.score ?? '–'}% (${r.rag.label})`, blocks, file: { name: fileName, content: html, mime: 'text/html' }, markdown, report: r, url };
}

function regs(q) {
  const code = (q || '').toUpperCase().trim();
  const list = REGULATIONS.filter((r) => !code || r.jurisdiction === code || r.jurisdiction.startsWith(`${code}-`) || (code === 'GLOBAL' && r.jurisdiction === 'GLOBAL'));
  if (!list.length) return reply(`No regulations for \`${code}\`. Codes: ${Object.keys(REGION_LABELS).join(', ')}, GLOBAL`);
  const statusIcon = { draft: '📝', 'in-force': '✅', 'phasing-in': '⏳', voluntary: '🤝', proposed: '💡' };
  return reply(`${list.length} regulations`, [
    H(`📚 Regulation library (${list.length})`),
    S(list.map((r) => `${statusIcon[r.status]} **${r.shortName}** – ${REGION_LABELS[r.jurisdiction] || '🌐 Global'} · \`${r.id}\``).join('\n')),
    C('✅ in force · ⏳ phasing in · 📝 draft · 💡 proposed · 🤝 voluntary'),
    ...chunk(list.slice(0, 15), 5).map((row) => A(...row.map((r) => ({ label: `${(REGION_LABELS[r.jurisdiction] || '🌐').split(' ')[0]} ${r.shortName}`.slice(0, 70), command: `reg ${r.id}` })))),
  ]);
}

function regDetail(q) {
  const r = getRegulation((q || '').trim());
  if (!r) return reply('Usage: `gaic reg <id>` – e.g. `gaic reg sa-rai-policy`');
  return reply(r.name, [
    H(`${(REGION_LABELS[r.jurisdiction] || '🌐').split(' ')[0]} ${r.shortName}`),
    S(r.summary),
    { type: 'facts', items: [['Regulator', r.regulator], ['Status', r.status], ['Penalties', r.penalties]] },
    S(`**Key dates**\n${r.keyDates.map((d) => `📅 ${d.date || 'TBC'} – ${d.label}`).join('\n')}${r.datesNote ? `\n_${r.datesNote}_` : ''}`),
    S(`**Obligations (${r.obligations.length})** · mapped to ISO/IEC 42001\n${r.obligations.map((o) => `• ${o.ref}: ${o.title} → ISO ${isoRefsFor(o.controls).slice(0, 3).join(', ')}`).join('\n')}`),
    ...(r.openItems ? [C(`Open items: ${r.openItems.join(' · ')}`)] : []),
  ]);
}

function controls() {
  const byDomain = {};
  for (const [id, c] of Object.entries(CONTROLS)) (byDomain[c.domain] ||= []).push(`${c.icon} \`${id}\` ${c.name}`);
  return reply('Control catalogue', [H('🧩 Unified control catalogue'), ...Object.entries(byDomain).map(([d, l]) => S(`**${d}**\n${l.join('\n')}`))]);
}

function deadlines(org, q) {
  const days = Number.parseInt(q, 10) || 365;
  const list = upcomingDeadlines(org, { days });
  if (!list.length) return reply(`📭 No dated milestones in the next ${days} days for your systems.`);
  return reply(`${list.length} deadlines`, [H(`⏰ Next ${days} days`), S(list.map((d) => `${d.daysAway <= 30 ? '🔥' : '📅'} **${d.date}** (${d.daysAway}d) – ${d.shortName}: ${d.label}`).join('\n'))]);
}

function setRole(rest, ctx) {
  const { org, userId, store } = ctx;
  const m = rest.match(/^\s*<?@?([^\s>|]+)(?:\|[^>]*)?>?\s+(viewer|contributor|compliance|admin)\s*$/i);
  if (!m) return reply(`Usage: \`gaic ${COMMANDS.role.usage}\``);
  const role = m[2].toLowerCase();
  org.members[m[1]] = role;
  audit(org, userId, 'role.set', { user: m[1], role });
  store?.saveOrg(org);
  return { ...reply(`🔑 ${mention(m[1])} is now **${role}**.`), effects: [
    ...CHANNELS_FOR_ROLE[role].map((channel) => ({ type: 'invite', channel, users: [m[1]] })),
    { type: 'dm', user: m[1], response: roleWelcome(org, m[1], role) },
  ] };
}

const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

function review(rest, ctx) {
  const { org, userId, store } = ctx;
  const [q, action] = firstArg(rest);
  const s = findSystem(org, q);
  if (!s) return reply('❓ I couldn\'t find that AI system.');
  const act = (action || '').trim().toLowerCase();
  if (!act) return reviewRequest(org, s);
  if (!can(org, userId, 'compliance')) return denied('compliance');
  if (act === 'changes') {
    return { text: 'Opening the review form…', blocks: [], form: formSpec('review-changes', `gaic.now · Return ${s.name}`.slice(0, 24), 'Send ↩️', REVIEW_QUESTIONS, { meta: { systemId: s.id }, intro: `↩️ Tell ${s.name}'s owner what needs to change.` }) };
  }
  if (act !== 'approve') return reviewRequest(org, s);
  return decideReview(s, 'approved', '', ctx);
}

function decideReview(s, status, note, ctx) {
  const { org, userId, store } = ctx;
  s.review = { ...(s.review || {}), status, note, by: userId, at: new Date().toISOString() };
  audit(org, userId, `review.${status}`, { id: s.id, note });
  store?.saveOrg(org);
  const owner = s.owner && /^[A-Za-z0-9_-]+$/.test(s.owner) ? s.owner : s.createdBy;
  return {
    ...reply(`${status === 'approved' ? '✅' : '↩️'} **${s.name}** ${status === 'approved' ? 'approved' : 'returned to its owner'}. They have been told.`),
    effects: owner && owner !== userId ? [{ type: 'dm', user: owner, response: reviewOutcome(org, s, userId) }] : [],
  };
}

/**
 * Submit any neutral form (Slack modal / Teams card). Returns a neutral response, or
 * { next: formSpec } to move to the next form, or { errors } to show field errors.
 */
/** Write the AI policy from the saved details, publish it and return the policy card. */
async function generatePolicy(ctx) {
  const { org, userId, store } = ctx;
  const first = !org.policy;
  const html = policyHtml(org);
  const url = ctx.publishReport ? await ctx.publishReport(html, `gaic.now-AI-policy-${org.id}.html`) : null;
  const wordName = `${org.name.replace(/[^\w\- ]/g, '').trim() || 'gaic.now'} - AI Governance Policy.docx`;
  const wordUrl = ctx.publishFile ? await ctx.publishFile(policyDocx(org), wordName) : null;
  org.policy = { generatedAt: new Date().toISOString(), by: userId, url, wordUrl };
  audit(org, userId, 'policy.generate', {});
  store?.saveOrg(org);
  // Free plan: the first time the policy is delivered, follow it with what Pro adds.
  const effects = first && planOf(org) === 'free' ? [{ type: 'dm', user: userId, response: proBenefitsCard(org) }] : [];
  return { ...policyCard(org, url, wordUrl), file: { name: 'gaic.now-AI-policy.html', content: html, mime: 'text/html' }, kind: 'policy', effects };
}

export async function submitForm(formId, answers, ctx) {
  const { org, userId, store } = ctx;
  if (formId === 'intake') {
    if (!can(org, userId, 'contributor')) return denied('contributor');
    return registerSystem(answers, ctx);
  }
  if (formId === 'evidence') return recordEvidenceForm({ ...answers, scope: answers.scope ?? ctx.meta?.scope }, ctx);
  if (SETUP_STEPS.includes(formId)) {
    if (!can(org, userId, 'admin')) return denied('admin');
    const r = submitSetupStep(formId, answers, ctx);
    if (r.errors) return { errors: r.errors, text: 'Please fix the highlighted fields', blocks: [] };
    if (r.createPolicy) {
      // Free plan, step 2 of 2: finish setup and write the policy in one go.
      finishSetup(ctx);
      return generatePolicy(ctx);
    }
    return r.next ? { next: r.next, text: r.next.title, blocks: [] } : r.response;
  }
  if (formId === 'policy-details') {
    if (!can(org, userId, 'admin')) return denied('admin');
    const r = savePolicyDetails(org, answers);
    if (r.errors) return { errors: r.errors, text: 'Please fill in the highlighted fields', blocks: [] };
    audit(org, userId, 'policy.details', {});
    return generatePolicy(ctx);
  }
  if (formId === 'policy-edit-pick') {
    if (!can(org, userId, 'admin')) return denied('admin');
    const form = policySectionForm(org, answers.section);
    if (!form) return { errors: { section: 'Pick a section' }, text: 'Pick a section', blocks: [] };
    return { next: form, text: form.title, blocks: [] };
  }
  if (formId === 'policy-edit') {
    if (!can(org, userId, 'admin')) return denied('admin');
    const section = ctx.meta?.section || answers.section;
    if (!policySectionForm(org, section)) return reply('⚠️ That form has expired. Please start again from the latest card.');
    savePolicyEdit(org, section, answers);
    audit(org, userId, 'policy.edit', { section });
    return generatePolicy(ctx);
  }
  if (formId === 'people-roles') {
    if (!can(org, userId, 'admin')) return denied('admin');
    const users = (Array.isArray(answers.users) ? answers.users : String(answers.users || '').split(',')).map((x) => x.trim()).filter(Boolean);
    const role = answers.role;
    if (!users.length || !CHANNELS_FOR_ROLE[role]) return { errors: { users: 'Pick at least one person' }, text: 'Pick at least one person', blocks: [] };
    const effects = [];
    for (const u of users) {
      if (u === userId && role !== 'admin' && admins(org).length <= 1) continue; // never remove the last admin
      org.members[u] = role;
      for (const channel of CHANNELS_FOR_ROLE[role]) effects.push({ type: 'invite', channel, users: [u] });
      if (answers.welcome === true || answers.welcome === 'true') effects.push({ type: 'dm', user: u, response: roleWelcome(org, u, role) });
    }
    audit(org, userId, 'people.update', { users, role });
    store?.saveOrg(org);
    const res = peopleCard(org);
    res.blocks.unshift(S(`✅ ${users.map(mention).join(', ')} now ${users.length > 1 ? 'have' : 'has'} the **${role}** role.`));
    return { ...res, effects };
  }
  if (formId === 'review-changes') {
    if (!can(org, userId, 'compliance')) return denied('compliance');
    const s = findSystem(org, ctx.meta?.systemId || answers.systemId);
    if (!s) return reply('❓ I couldn\'t find that AI system.');
    if (!answers.note?.trim()) return { errors: { note: 'Required' }, text: 'Add a note', blocks: [] };
    return decideReview(s, 'changes', answers.note.trim(), ctx);
  }
  return reply('⚠️ That form has expired. Please start again from the latest card.');
}
