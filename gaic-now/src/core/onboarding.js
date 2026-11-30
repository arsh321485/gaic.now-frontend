import { REGIONS } from './regions.js';
import { getRegulation } from './regulations/index.js';
import { GOVERNANCE_CHANNELS, channelsFor } from './provisioning.js';
import { orgRegions, regionLaws } from './region-packs.js';
import { adminPanel, regionBriefing, roleWelcome, regionName, freeHome, planOf } from './cards.js';
import { H, S, C, D, A, F, btn, mention } from './blocks.js';
import { audit } from './store.js';
import { policyQuestions, savePolicyDetails } from './policy.js';

/**
 * The admin setup wizard, run in chat after install: four short forms with defaults,
 * a summary card, then Finish setup. Forms are neutral specs rendered as Slack modals
 * or Teams Adaptive Cards. Finishing returns `effects` for the platform adapter:
 *   { type: 'provision', privacy }           create or reuse the governance channels
 *   { type: 'invite', channel, users }        add people to a governance channel
 *   { type: 'post', channel, response }       post a card in a governance channel
 *   { type: 'dm', user, response }            send a card to one person
 */

export const SETUP_STEPS = ['setup-org', 'setup-rules', 'setup-people', 'setup-alerts'];
/** The free plan only needs what tailors the AI policy. */
export const stepsFor = (org) => (planOf(org) === 'free' ? SETUP_STEPS.slice(0, 2) : SETUP_STEPS);

const SECTORS = [
  ['financial', '💳 Financial services'], ['healthcare', '🩺 Healthcare and life sciences'], ['public', '🏛️ Public sector'],
  ['manufacturing', '🏭 Manufacturing and industrials'], ['technology', '💻 Technology'], ['retail', '🛍️ Retail and consumer'], ['energy', '⚡ Energy and utilities'],
  ['telecoms', '📡 Telecoms and media'], ['education', '🎓 Education'], ['other', '🏢 Other'],
];
const SIZES = [['xs', 'Under 50 people'], ['sm', '50 to 249'], ['md', '250 to 999'], ['lg', '1,000 or more']];
const SIZE_TO_ENGINE = { xs: 'small', sm: 'medium', md: 'medium', lg: 'large' };
const DAYS = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['off', 'No weekly digest']];
const FRAMEWORKS = [['iso-42001', '🏅 ISO/IEC 42001, certification-ready (recommended)'], ['nist-ai-rmf', '🧭 NIST AI Risk Management Framework']];
const opts = (pairs) => pairs.map(([value, label]) => ({ value, label }));
const regionOptions = () => Object.keys(REGIONS).map((k) => ({ value: k, label: regionName(k) }));
const asArray = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);

/** Current wizard values: saved draft, else current settings, else smart defaults. */
export function setupValues(org) {
  const st = org.settings || {};
  const d = org.setup?.draft || {};
  const regions = d.regions || orgRegions(org).filter((k) => k !== 'global');
  const size = d.size || st.sizeBand || 'sm';
  return {
    orgName: d.orgName ?? org.name,
    sector: d.sector || st.sector || 'technology',
    size,
    hq: d.hq || st.homeRegion || regions[0] || 'global',
    regions: regions.length ? regions : ['global'],
    laws: d.laws || (org.setup?.status === 'done' && Array.isArray(st.laws) ? st.laws : null) || [...new Set(regions.flatMap((k) => REGIONS[k]?.regs || []))].filter((id) => getRegulation(id) && !getRegulation(id).optIn),
    frameworks: d.frameworks || (org.setup?.status === 'done' ? st.frameworks : null) || ['iso-42001'],
    regionLeads: d.regionLeads || st.regionLeads || {},
    regionChannels: d.regionChannels ?? st.regionChannels ?? false,
    compliance: d.compliance || Object.entries(org.members || {}).filter(([, r]) => r === 'compliance').map(([id]) => id),
    owners: d.owners || Object.entries(org.members || {}).filter(([, r]) => r === 'contributor').map(([id]) => id),
    viewers: d.viewers || Object.entries(org.members || {}).filter(([, r]) => r === 'viewer').map(([id]) => id),
    defaultRole: d.defaultRole || st.defaultRole || 'contributor',
    alertDays: d.alertDays || (st.alertDays || [30, 7, 1]).map(String),
    digestDay: d.digestDay || st.digestDay || 'mon',
    privacy: d.privacy || st.channelPrivacy || 'private',
    sendWelcome: d.sendWelcome ?? true,
  };
}

/** The neutral form spec for one wizard step, prefilled. */
export function setupForm(org, step) {
  const v = setupValues(org);
  const steps = stepsFor(org);
  const n = steps.indexOf(step) + 1;
  const base = { id: step, title: `gaic.now setup · ${n} of ${steps.length}`, submit: n < steps.length ? 'Next ➡️' : 'Review ✅' };
  switch (step) {
    case 'setup-org':
      return { ...base, intro: '🏢 Tell gaic.now about your organisation. Everything is pre-filled; change what is wrong.', questions: [
        { id: 'orgName', type: 'text', label: '🏢 Organisation name', required: true, default: v.orgName },
        { id: 'sector', type: 'select', label: '🏭 Sector', required: true, options: opts(SECTORS), default: v.sector },
        { id: 'size', type: 'select', label: '👥 Size', required: true, options: opts(SIZES), default: v.size },
        { id: 'hq', type: 'select', label: '📍 Headquarters', required: true, options: regionOptions(), default: v.hq },
        { id: 'regions', type: 'multiselect', label: '🌍 Where do you build, sell or use AI?', required: true, options: regionOptions(), default: v.regions },
      ] };
    case 'setup-rules': {
      const laws = [...new Set(v.regions.flatMap((k) => REGIONS[k]?.regs || []))].map(getRegulation).filter(Boolean).filter((r) => !r.optIn);
      const code = (r) => REGIONS[Object.keys(REGIONS).find((k) => REGIONS[k].regs?.includes(r.id))]?.code || '';
      const STATUS = { draft: ' (draft)', proposed: ' (proposed)', voluntary: ' (voluntary)', 'phasing-in': ' (phasing in)' };
      const free = planOf(org) === 'free';
      return { ...base, ...(free ? { submit: 'Create my policy 📜' } : {}),
        intro: free
          ? `📚 Pick what your AI policy covers in ${v.regions.map(regionName).join(', ')}, then check the policy details below. Everything is pre-filled; press **Create my policy** when it looks right.`
          : `📚 Pick the laws and frameworks gaic.now covers for ${v.regions.map(regionName).join(', ')}. Everything is mapped to ISO/IEC 42001 so you can get certified too.`,
        questions: [
          ...(laws.length ? [{ id: 'laws', type: 'multiselect', label: '⚖️ Regional laws and regulations', options: laws.map((r) => ({ value: r.id, label: `${code(r) ? `${code(r)} · ` : ''}${r.shortName}${STATUS[r.status] || ''}` })), default: v.laws.filter((id) => laws.some((r) => r.id === id)) }] : []),
          { id: 'frameworks', type: 'multiselect', label: '🧭 Standards and frameworks', options: opts(FRAMEWORKS), default: v.frameworks },
          ...(free ? policyQuestions(org) : []),
        ] };
    }
    case 'setup-people':
      return { ...base, intro: '👥 Who should be involved? You are already an admin. You can change this later from People and roles.', questions: [
        { id: 'compliance', type: 'users', label: '🛡️ Compliance team (review high-risk systems, see everything)', default: v.compliance },
        { id: 'owners', type: 'users', label: '🧑‍💻 AI system owners (register systems, record evidence)', default: v.owners },
        { id: 'viewers', type: 'users', label: '👀 Viewers (leadership, audit: reports only)', default: v.viewers },
        ...(v.regions.length > 1 ? v.regions.map((k) => ({ id: `lead_${k}`, type: 'users', label: `${regionName(k)} compliance lead (optional)`, default: v.regionLeads[k] || [] })) : []),
        { id: 'defaultRole', type: 'select', label: '🔓 Everyone else who opens gaic.now is a…', required: true, options: opts([['contributor', 'Contributor'], ['viewer', 'Viewer']]), default: v.defaultRole },
      ] };
    case 'setup-alerts':
      return { ...base, intro: '🔔 How should gaic.now keep you posted?', questions: [
        { id: 'alertDays', type: 'multiselect', label: '⏰ Remind us before key legal dates', options: opts([['30', '30 days before'], ['7', '7 days before'], ['1', '1 day before']]), default: v.alertDays },
        { id: 'digestDay', type: 'select', label: '🗞️ Weekly digest in the governance channel', required: true, options: opts(DAYS), default: v.digestDay },
        { id: 'privacy', type: 'select', label: '🔒 Governance and reports channels', required: true, options: opts([['private', 'Private (invited people only)'], ['public', 'Public (anyone can join)']]), default: v.privacy },
        ...(v.regions.length > 1 ? [{ id: 'regionChannels', type: 'checkbox', label: '🌍 A separate alerts channel for each region', default: v.regionChannels }] : []),
        { id: 'sendWelcome', type: 'checkbox', label: '👋 Send everyone a welcome message when setup finishes', default: v.sendWelcome },
      ] };
    default:
      return null;
  }
}

/** First card the installer gets, by direct message. */
export function setupStartCard(org) {
  const regions = orgRegions(org).filter((k) => k !== 'global');
  const resumed = org.setup?.draft && Object.keys(org.setup.draft).length;
  if (planOf(org) === 'free') {
    return {
      text: 'gaic.now is installed. Two short forms and your AI policy is ready.',
      blocks: [
        H('🎉 gaic.now is installed'),
        S(`Hi ${mention(org.setup?.installer || '')}! Answer two short forms and gaic.now writes a complete **AI governance policy** for your organisation${regions.length ? ` in ${regions.map(regionName).join(', ')}` : ''}, aligned to ISO/IEC 42001.`),
        A(btn(resumed ? '▶️ Resume' : '🚀 Start', 'setup', 'primary'), btn('⏩ Use defaults', 'setup finish')),
        C('🆓 Free plan: your AI policy. Upgrade any time to track compliance across your AI systems.'),
      ],
    };
  }
  return {
    text: 'gaic.now is installed. Finish setup in about two minutes.',
    blocks: [
      H('🎉 gaic.now is installed'),
      S(`Hi ${mention(org.setup?.installer || '')}! Four quick steps and your AI compliance hub is open. Every answer is pre-filled, so you can just press **Next**.`),
      F([
        ['1. Organisation', regions.length ? `Regions from the website: ${regions.map(regionName).join(', ')}` : 'Name, sector, size, regions'],
        ['2. Rules to track', 'Laws for your regions, plus optional frameworks'],
        ['3. People and roles', 'Pick your compliance team, AI owners and viewers'],
        ['4. Alerts and channels', 'Reminders, weekly digest, channel privacy'],
      ]),
      A(btn(resumed ? '▶️ Resume setup' : '🚀 Start setup', 'setup', 'primary'), btn('⏩ Use defaults and finish', 'setup finish')),
      C('Takes about 2 minutes. You can change everything later from ⚙️ Settings.'),
    ],
  };
}

/** Summary card shown after step 4, with an Edit button per step. */
export function setupSummary(org) {
  const v = setupValues(org);
  const who = (ids) => (ids.length ? ids.map(mention).join(', ') : 'Nobody yet');
  const sector = Object.fromEntries(SECTORS)[v.sector];
  const size = Object.fromEntries(SIZES)[v.size];
  const fw = v.frameworks.map((f) => Object.fromEntries(FRAMEWORKS)[f]).join(', ') || 'None';
  const day = Object.fromEntries(DAYS)[v.digestDay];
  const free = planOf(org) === 'free';
  return {
    text: 'Check your gaic.now setup',
    blocks: [
      H('✅ Check your setup'),
      S(`**1. Organisation**\n${v.orgName} · ${sector} · ${size}\nHQ ${regionName(v.hq)} · operates in ${v.regions.map(regionName).join(', ')}`),
      S(`**2. Rules to track**\nLaws for your regions · frameworks: ${fw}`),
      ...(free ? [] : [
        S(`**3. People and roles**\n🛡️ Compliance: ${who(v.compliance)}\n🧑‍💻 Owners: ${who(v.owners)}\n👀 Viewers: ${who(v.viewers)}${Object.entries(v.regionLeads).filter(([, ids]) => ids.length).map(([k, ids]) => `\n${regionName(k)} lead: ${who(ids)}`).join('')}\nEveryone else: ${v.defaultRole}`),
        S(`**4. Alerts and channels**\nReminders ${v.alertDays.map((d) => `${d}d`).join(', ') || 'off'} · digest ${day} · channels ${v.privacy}${v.regionChannels ? ' · alerts channel per region' : ''} · welcome messages ${v.sendWelcome ? 'on' : 'off'}`),
      ]),
      A(btn('✏️ Organisation', 'setup step 1'), btn('✏️ Rules', 'setup step 2'), ...(free ? [] : [btn('✏️ People', 'setup step 3'), btn('✏️ Alerts', 'setup step 4')])),
      A(btn(free ? '📜 Write my AI policy' : '🚀 Finish setup', 'setup finish', 'primary')),
      C(free ? 'Your policy is generated from these answers. You can change them later.' : `Finishing creates ${channelsFor({ ...org, settings: { ...org.settings, regions: v.regions, regionChannels: v.regionChannels } }).map((c) => `#${c.name}`).join(', ')}, invites the people above and sends each of them a welcome card.`),
    ],
  };
}

/** Save one step's answers; returns the next form or the summary card. */
export function submitSetupStep(step, answers, ctx) {
  const { org, userId, store } = ctx;
  org.setup ||= { status: 'pending' };
  const d = (org.setup.draft ||= {});
  const errors = {};
  if (step === 'setup-org') {
    if (!answers.orgName?.trim()) errors.orgName = 'Required';
    const regions = asArray(answers.regions).filter((k) => REGIONS[k]);
    if (!regions.length) errors.regions = 'Pick at least one';
    if (Object.keys(errors).length) return { errors };
    Object.assign(d, { orgName: answers.orgName.trim(), sector: answers.sector, size: answers.size, hq: answers.hq, regions });
  } else if (step === 'setup-rules') {
    if (answers.laws !== undefined) d.laws = asArray(answers.laws);
    d.frameworks = asArray(answers.frameworks);
    if (planOf(org) === 'free') {
      // Free plan: step 2 also carries the policy details; submitting it creates the policy.
      const p = savePolicyDetails(org, answers);
      if (p.errors) return { errors: p.errors };
      org.setup.step = step;
      store?.saveOrg(org);
      return { createPolicy: true };
    }
  } else if (step === 'setup-people') {
    Object.assign(d, { compliance: asArray(answers.compliance), owners: asArray(answers.owners), viewers: asArray(answers.viewers), defaultRole: answers.defaultRole || 'contributor' });
    d.regionLeads = Object.fromEntries(Object.keys(answers).filter((k) => k.startsWith('lead_')).map((k) => [k.slice(5), asArray(answers[k])]));
  } else if (step === 'setup-alerts') {
    Object.assign(d, { alertDays: asArray(answers.alertDays), digestDay: answers.digestDay || 'mon', privacy: answers.privacy || 'private', sendWelcome: answers.sendWelcome === true || answers.sendWelcome === 'true', regionChannels: answers.regionChannels === true || answers.regionChannels === 'true' });
  }
  org.setup.step = step;
  audit(org, userId, 'setup.step', { step });
  store?.saveOrg(org);
  const steps = stepsFor(org);
  const i = steps.indexOf(step);
  if (org.setup.editing || i === steps.length - 1) {
    org.setup.editing = false;
    org.setup.reviewed = true;
    store?.saveOrg(org);
    return { response: setupSummary(org) };
  }
  return { next: setupForm(org, steps[i + 1]) };
}

/** Apply the wizard: settings, roles, channels, invites, welcome cards. */
export function finishSetup(ctx) {
  const { org, userId, store } = ctx;
  const v = setupValues(org);
  org.name = v.orgName || org.name;
  Object.assign(org.settings, {
    sector: v.sector, sizeBand: v.size, orgSize: SIZE_TO_ENGINE[v.size] || 'medium',
    homeRegion: v.hq, regions: v.regions, frameworks: v.frameworks, laws: v.laws,
    defaultRole: v.defaultRole, alertDays: v.alertDays.map(Number).filter(Boolean),
    digestDay: v.digestDay, channelPrivacy: v.privacy,
    regionLeads: Object.fromEntries(Object.entries(v.regionLeads).filter(([k, ids]) => v.regions.includes(k) && ids.length)),
    regionChannels: v.regions.length > 1 && !!v.regionChannels,
  });
  if (planOf(org) === 'free') {
    org.members ||= {};
    org.members[userId] = 'admin';
    org.setup = { ...(org.setup || {}), status: 'done', reviewed: false, editing: false, finishedAt: new Date().toISOString(), finishedBy: userId, draft: {} };
    audit(org, userId, 'setup.finish', { plan: 'free', regions: v.regions });
    store?.saveOrg(org);
    const home = freeHome(org, userId);
    home.blocks.unshift(S('🎉 **Done.** Press the button below and your AI policy is ready in seconds.'), D);
    return { response: home, effects: [] };
  }
  org.members ||= {};
  org.members[userId] = 'admin';
  const assign = (ids, role) => ids.forEach((id) => { if (org.members[id] !== 'admin') org.members[id] = role; });
  assign(v.viewers, 'viewer');
  assign(v.owners, 'contributor');
  assign(v.compliance, 'compliance');
  const leads = Object.values(org.settings.regionLeads).flat();
  assign(leads, 'compliance');
  const firstTime = org.setup?.status !== 'done' || !org.channels?.governance; // includes a free org upgrading to Pro
  org.setup = { ...(org.setup || {}), status: 'done', reviewed: false, editing: false, finishedAt: new Date().toISOString(), finishedBy: userId, draft: {} };
  audit(org, userId, 'setup.finish', { regions: v.regions, frameworks: v.frameworks, people: Object.keys(org.members).length });
  store?.saveOrg(org);

  const uniq = (a) => [...new Set(a)].filter((id) => id && id !== userId);
  const effects = [
    { type: 'provision', privacy: { governance: v.privacy, alerts: 'public', reports: v.privacy }, channels: channelsFor(org) },
    { type: 'invite', channel: 'governance', users: uniq([userId, ...v.compliance, ...leads, ...v.owners]) },
    { type: 'invite', channel: 'alerts', users: uniq([userId, ...v.compliance, ...leads, ...v.owners]) },
    { type: 'invite', channel: 'reports', users: uniq([userId, ...v.compliance, ...leads, ...v.viewers]) },
    ...(org.settings.regionChannels ? v.regions.map((k) => ({ type: 'invite', channel: `alerts-${k}`, users: uniq([userId, ...v.compliance, ...(org.settings.regionLeads[k] || [])]) })) : []),
  ];
  if (firstTime) effects.push({ type: 'post', channel: 'governance', response: regionBriefing(org) });
  if (v.sendWelcome) {
    for (const id of uniq([...v.compliance, ...leads, ...v.owners, ...v.viewers])) effects.push({ type: 'dm', user: id, response: roleWelcome(org, id) });
  }
  const panel = adminPanel(org, userId);
  panel.blocks.unshift(S(`🎉 **Setup complete.** ${firstTime ? 'Your governance channels are ready' : 'Your changes are saved'}${v.sendWelcome && uniq([...v.compliance, ...v.owners, ...v.viewers]).length ? ' and your team has been invited' : ''}.`), D);
  return { response: panel, effects };
}

/** Entry point for the `setup` button family. */
export function setupCommand(rest, ctx) {
  const { org } = ctx;
  const arg = (rest || '').trim().toLowerCase();
  if (arg === 'finish') return finishSetup(ctx);
  if (arg === 'summary') return { response: setupSummary(org) };
  const m = arg.match(/^step\s+([1-4])$/);
  if (m) {
    org.setup ||= { status: 'pending' };
    // From the summary card, an Edit button changes one step and returns to the summary.
    org.setup.editing = !!org.setup.reviewed && org.setup.status !== 'done';
    return { form: setupForm(org, SETUP_STEPS[Number(m[1]) - 1]) };
  }
  return { form: setupForm(org, 'setup-org') };
}

export { regionLaws };
