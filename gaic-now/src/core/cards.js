import { REGIONS } from './regions.js';
import { REGULATIONS, getRegulation } from './regulations/index.js';
import { TIER_LABEL } from './regulations/helpers.js';
import { getControl } from './controls.js';
import { assessSystem, assessOrg, gapAnalysis, STATUS_ICON } from './engine.js';
import { upcomingDeadlines } from './alerts.js';
import { orgRegions, regionLaws, starterChecklist, REGION_PACKS, scopedToRegion, systemsInRegion, regionOfRegulation } from './region-packs.js';
import { isoReadiness } from './iso42001.js';
import { policySections } from './policy.js';
import { H, S, C, D, A, btn, reply, roleOf, can, ROLE_LABEL, mention } from './blocks.js';
import { panelVisual, briefingVisual, digestVisual, alertVisual, policyVisual, isoVisual, regionsVisual } from './visuals.js';

/**
 * Admin and user cards. Every card is a neutral response ({text, blocks}) that the Slack
 * and Teams adapters render. Content adapts to the organisation's regions via region packs.
 */

export const REGION_FLAG = { sa: '🇸🇦', ae: '🇦🇪', eu: '🇪🇺', uk: '🇬🇧', us: '🇺🇸', ca: '🇨🇦', br: '🇧🇷', cn: '🇨🇳', sg: '🇸🇬', in: '🇮🇳', jp: '🇯🇵', kr: '🇰🇷', global: '🌐' };
export const regionName = (k) => `${REGION_FLAG[k] || '🌐'} ${REGIONS[k]?.name || k}`;
const regionList = (org) => orgRegions(org).map(regionName).join(' · ');
const lawCount = (org) => new Set(orgRegions(org).flatMap((k) => REGIONS[k]?.regs || [])).size;
const mySystems = (org, userId) => org.systems.filter((s) => s.owner === userId || s.createdBy === userId);
const pendingReviews = (org) => org.systems.filter((s) => s.review?.status === 'pending');
const membersBy = (org, role) => Object.entries(org.members || {}).filter(([, r]) => r === role).map(([id]) => id);

function nextDeadline(org) {
  const d = upcomingDeadlines(org, { days: 730 })[0];
  if (d) return `${d.date} · ${d.shortName}`;
  const today = new Date().toISOString().slice(0, 10);
  const all = orgRegions(org).flatMap((k) => regionLaws(k, today)).filter((l) => l.next).sort((a, b) => a.next.date.localeCompare(b.next.date));
  return all[0] ? `${all[0].next.date} · ${all[0].shortName}` : 'None scheduled';
}

export const planOf = (org) => org.settings?.plan || 'pro';
const planLabel = (org) => (planOf(org) === 'free' ? '🆓 Free plan' : org.settings?.trialEnds ? `⭐ Pro trial to ${org.settings.trialEnds}` : '⭐ Pro');

/** Score per operating region (each region judged only against its own laws). */
export function regionScores(org) {
  return orgRegions(org).filter((k) => k !== 'global').map((key) => {
    const r = assessOrg(scopedToRegion(org, key));
    return { key, score: r.score, rag: r.rag, systems: systemsInRegion(org, key).length, leads: org.settings?.regionLeads?.[key] || [] };
  });
}

/* ───────────────────────── Admin and compliance cards ───────────────────────── */

/** Admin control panel: the admin's home. */
export function adminPanel(org, userId) {
  const r = assessOrg(org);
  const checklist = starterChecklist(org);
  const done = checklist.filter((c) => c.done).length;
  const reviews = pendingReviews(org);
  const setupDone = org.setup?.status === 'done';
  const blocks = [
    H(`🛡️ gaic.now control panel · ${org.name}`),
    S(`${r.rag.icon} **Compliance level ${r.score ?? '–'}%** · ${r.rag.label} · ${planLabel(org)}\n📍 ${regionList(org)} · ${lawCount(org)} law(s) tracked\n🏅 ISO/IEC 42001 readiness **${isoReadiness(org).score ?? '–'}%** · ${isoReadiness(org).stage}`, [
      `🤖 **AI systems**\n${org.systems.length} (${r.counts.high} high-risk)`,
      `⏳ **Awaiting review**\n${reviews.length}`,
      `👥 **People**\n${Object.keys(org.members || {}).length}`,
      `📅 **Next key date**\n${nextDeadline(org)}`,
    ]),
  ];
  if (!setupDone) {
    blocks.push(D, S('⚙️ **Setup is not finished.** It takes about two minutes and every answer has a default.'), A(btn('⚙️ Finish setup', 'setup', 'primary')));
  }
  const regs = regionScores(org);
  if (regs.length > 1) blocks.push(D, S(`🌍 **By region**\n${regs.map((x) => `${x.rag.icon} ${regionName(x.key)} · ${x.score ?? '–'}% · ${x.systems} system(s)${x.leads.length ? ` · lead ${x.leads.map(mention).join(', ')}` : ''}`).join('\n')}`));
  blocks.push(D, S(`✅ **Starter checklist** · ${done} of ${checklist.length} done\n${checklist.slice(0, 5).map((c) => `${c.done ? '✅' : '⬜'} ${c.text}`).join('\n')}`));
  if (reviews.length) blocks.push(S(`⏳ **Waiting for your review**\n${reviews.slice(0, 5).map((s) => `• ${s.name} · ${TIER_LABEL[assessSystem(org, s).topTier]}`).join('\n')}`), A(...reviews.slice(0, 3).map((s) => btn(`👀 Review ${s.name}`.slice(0, 70), `review ${s.id}`))));
  blocks.push(
    A(btn('➕ Register AI system', 'register', setupDone ? 'primary' : undefined), btn('👥 People and roles', 'people'), btn('🗺️ Region briefing', 'briefing'), btn('📊 Compliance report', 'report'), btn('⚙️ Settings', 'setup')),
    A(btn('🏅 ISO 42001 readiness', 'iso'), btn('🌍 Region reports', 'regions'), btn('📜 AI policy', 'policy'), btn('✅ Starter checklist', 'checklist'), btn('📋 My tasks', 'tasks')),
    C(`You are ${ROLE_LABEL[roleOf(org, userId)]}. Not legal advice.`),
  );
  const iso = isoReadiness(org);
  const visual = panelVisual({
    orgName: org.name, title: 'Control panel', r, plan: planLabel(org).replace(/^\S+\s/, ''), regionKeys: orgRegions(org), laws: lawCount(org), iso,
    stats: [['AI systems', String(org.systems.length), `${r.counts.high} high-risk`], ['Awaiting review', String(reviews.length), reviews.length ? 'needs you' : 'all clear'], ['People', String(Object.keys(org.members || {}).length), 'with a role'], ['Next key date', nextDeadline(org).split(' · ')[0], nextDeadline(org).split(' · ')[1] || '']],
    regions: regs.length > 1 ? regs : [], checklist: { done, total: checklist.length, items: checklist.slice(0, 5).map((c) => ({ text: c.text, done: c.done })) },
    reviews: reviews.slice(0, 4).map((s) => ({ name: s.name, tier: assessSystem(org, s).topTier })), note: setupDone ? `You are ${ROLE_LABEL[roleOf(org, userId)].replace(/^\S+\s/, '')}` : 'Setup is not finished: about two minutes, every answer has a default',
  });
  return { text: `gaic.now control panel: ${r.score ?? '–'}% compliance`, blocks, visual };
}

/** People and roles. */
export function peopleCard(org) {
  const blocks = [H('👥 People and roles')];
  for (const role of ['admin', 'compliance', 'contributor', 'viewer']) {
    const ids = membersBy(org, role);
    blocks.push(S(`**${ROLE_LABEL[role]}** (${ids.length})\n${ids.length ? ids.map(mention).join(', ') : '_Nobody yet_'}`));
  }
  blocks.push(
    C(`Everyone else who uses gaic.now gets the **${org.settings?.defaultRole || 'contributor'}** role.`),
    A(btn('➕ Add or change people', 'people-form', 'primary'), btn('⬅️ Control panel', 'home')),
  );
  return { text: 'People and roles', blocks };
}

/** Region briefing: laws, status, next date and starter actions for each region. */
export function regionBriefing(org) {
  const today = new Date().toISOString().slice(0, 10);
  const checklist = starterChecklist(org);
  const blocks = [H('🗺️ Region briefing'), S(`What applies where you operate, and what to do first. gaic.now tracks **${lawCount(org)} law(s)** for ${orgRegions(org).length} region(s).`)];
  const sections = [];
  for (const k of orgRegions(org)) {
    const laws = regionLaws(k, today);
    const pack = REGION_PACKS[k] || {};
    const first = checklist.filter((c) => c.regions.includes(k)).slice(0, 3);
    blocks.push(D, S(`**${regionName(k)}**\n${laws.map((l) => `• **${l.shortName}** · ${l.statusWord}${l.next ? ` · next: ${l.next.date} ${l.next.label}` : ''}`).join('\n')}`));
    if (first.length) blocks.push(S(`First steps\n${first.map((c) => `${c.done ? '✅' : '⬜'} ${c.text}`).join('\n')}`));
    if (pack.note) blocks.push(C(`ℹ️ ${pack.note}`));
    sections.push({ key: k, laws: laws.map((l) => ({ name: l.shortName, status: l.statusWord, next: l.next ? { date: l.next.date, label: l.next.label } : null })), steps: first.map((c) => ({ text: c.text, done: c.done })), note: pack.note });
  }
  blocks.push(A(btn('✅ Start checklist', 'checklist', 'primary'), btn('📚 Regulation library', 'regs'), btn('⏰ Deadlines', 'deadlines')));
  return { text: `Region briefing: ${regionList(org)}`, blocks, visual: briefingVisual(org.name, lawCount(org), sections) };
}

/** Starter checklist with one button per item. */
export function checklistCard(org) {
  const items = starterChecklist(org);
  const blocks = [H(`✅ Starter checklist · ${items.filter((i) => i.done).length} of ${items.length} done`), S(`For ${regionList(org)}. Each item is an organisation-wide control, so finishing it counts towards every law at once.`)];
  for (const it of items.slice(0, 10)) {
    blocks.push(S(`${it.done ? '✅' : STATUS_ICON[it.status] || '⬜'} **${it.text}**\n${it.control.icon} ${it.control.name} · ${it.regions.map((r) => REGION_FLAG[r]).join(' ')}`));
    if (!it.done) blocks.push(A(btn('🧾 Record evidence', `evidence-form org ${it.controlId}`, 'primary'), btn('➖ Not applicable', `evidence org ${it.controlId} na Marked not applicable from the starter checklist`)));
  }
  return { text: 'Starter checklist', blocks };
}

/** Review request sent to compliance and admins when a high-risk or prohibited system is registered. */
export function reviewRequest(org, system) {
  const a = assessSystem(org, system);
  const gaps = gapAnalysis([a]).slice(0, 3);
  return {
    text: `Review needed: ${system.name} (${TIER_LABEL[a.topTier]})`,
    blocks: [
      H(`👀 Review needed: ${system.name}`),
      S(`${mention(system.createdBy)} registered a **${TIER_LABEL[a.topTier]}** system.${a.prohibited ? '\n⛔ **At least one law treats this use as prohibited.** Escalate to legal before it is used.' : ''}`, [
        `👤 **Owner**\n${system.owner && !String(system.owner).includes(' ') ? mention(system.owner) : system.owner || '–'}`,
        `📊 **Score**\n${a.rag.icon} ${a.score ?? '–'}%`,
      ]),
      S(`**Tier by law**\n${a.regulations.map((r) => `• ${r.regulation.shortName}: ${TIER_LABEL[r.tier]}`).join('\n') || '–'}`),
      S(`**Biggest gaps**\n${gaps.map((g, i) => `${i + 1}. ${g.control.icon} ${g.control.name}`).join('\n') || '🎉 None'}`),
      A(btn('✅ Approve', `review ${system.id} approve`, 'primary'), btn('↩️ Request changes', `review ${system.id} changes`), btn('🔎 Open assessment', `assess ${system.id}`)),
    ],
  };
}

/** Weekly digest posted in the governance channel. */
export function weeklyDigest(org, now = new Date()) {
  const r = assessOrg(org);
  const prev = org.lastDigest?.score;
  const delta = prev == null || r.score == null ? '' : r.score > prev ? ` (▲ ${r.score - prev} since last week)` : r.score < prev ? ` (▼ ${prev - r.score} since last week)` : ' (no change)';
  const soon = upcomingDeadlines(org, { days: 30, now });
  const reviews = pendingReviews(org);
  return {
    visual: digestVisual({ orgName: org.name, r, prev, soon, reviews }),
    text: `Weekly gaic.now digest: ${r.score ?? '–'}%`,
    blocks: [
      H('🗞️ Weekly AI governance digest'),
      S(`${r.rag.icon} **Compliance level ${r.score ?? '–'}%**${delta}`, [
        `🧩 **Open gaps**\n${r.counts.openGaps}`,
        `⏳ **Awaiting review**\n${reviews.length}`,
        `📅 **Deadlines in 30 days**\n${soon.length}`,
        `🤖 **AI systems**\n${r.counts.systems}`,
      ]),
      ...(soon.length ? [S(`**Coming up**\n${soon.slice(0, 5).map((d) => `📅 ${d.date} · ${d.shortName}: ${d.label}`).join('\n')}`)] : []),
      S(`**Top actions this week**\n${r.gaps.slice(0, 3).map((g, i) => `${i + 1}. ${g.control.icon} ${g.control.name} (${g.systemName})`).join('\n') || '🎉 None'}`),
      A(btn('📊 Compliance report', 'report', 'primary'), btn('🎯 All gaps', 'gaps'), ...(reviews.length ? [btn('👀 Review queue', 'home')] : [])),
    ],
  };
}

/** Sent to admins when someone presses Request access. */
export function accessRequest(org, userId, need) {
  return {
    text: `Access request from a teammate (${need})`,
    blocks: [
      S(`🔐 ${mention(userId)} asked for **${need}** access to gaic.now. They are ${ROLE_LABEL[roleOf(org, userId)]} today.`),
      A(btn('🧑‍💻 Grant contributor', `role ${userId} contributor`, need === 'contributor' ? 'primary' : undefined), btn('🛡️ Grant compliance', `role ${userId} compliance`, need === 'compliance' ? 'primary' : undefined), btn('🔑 Grant admin', `role ${userId} admin`)),
    ],
  };
}

/** Shown instead of an error when a button needs a higher role. */
export function deniedCard(need) {
  return {
    text: `You need the ${need} role for that.`,
    blocks: [S(`🔐 That needs the **${need}** role. Press the button and an gaic.now admin will be asked to grant it.`), A(btn('🙋 Request access', `request-access ${need}`, 'primary'))],
  };
}

/* ───────────────────────────────── User cards ───────────────────────────────── */

const ROLE_INTRO = {
  admin: ['You can change settings, people and regions, and approve high-risk AI systems.', [btn('🛡️ Open control panel', 'home', 'primary'), btn('🗺️ Region briefing', 'briefing')]],
  compliance: ['You review high-risk AI systems, record organisation-wide evidence and share compliance reports.', [btn('🏠 Open home', 'home', 'primary'), btn('🗺️ Region briefing', 'briefing'), btn('📊 Compliance report', 'report')]],
  contributor: ['Register each AI system you own. gaic.now tells you which laws apply and exactly what to do next.', [btn('➕ Register AI system', 'register', 'primary'), btn('📋 My tasks', 'tasks')]],
  viewer: ['You can see the compliance level and open the full report at any time.', [btn('📊 Compliance report', 'report', 'primary'), btn('📚 Regulation library', 'regs')]],
};

/** Welcome DM sent to each person after setup, tailored to their role and the org's regions. */
export function roleWelcome(org, userId, role = roleOf(org, userId)) {
  const [intro, buttons] = ROLE_INTRO[role] || ROLE_INTRO.contributor;
  return {
    text: `Welcome to gaic.now, ${org.name}'s AI compliance hub`,
    blocks: [
      H(`👋 Welcome to ${org.name}'s AI compliance hub`),
      S(`gaic.now keeps your AI systems in line with AI laws, right here in chat. There is nothing to install or learn: press a button, fill in a short form.\n\nYour role: **${ROLE_LABEL[role]}**. ${intro}`),
      S(`📍 ${regionList(org)} · ${lawCount(org)} law(s) tracked`),
      A(...buttons),
    ],
  };
}

/** Personal home for contributors and viewers. Admins and compliance get the control panel. */
export function homeCard(org, userId) {
  const role = roleOf(org, userId);
  if (role === 'admin' || role === 'compliance') return adminPanel(org, userId);
  const r = assessOrg(org);
  const mine = mySystems(org, userId).map((s) => ({ s, a: assessSystem(org, s) }));
  const tasks = mine.length ? gapAnalysis(mine.map((m) => m.a)).filter((t) => t.scope !== 'org') : [];
  const blocks = [
    H(`🏠 Your gaic.now home · ${org.name}`),
    S(`${r.rag.icon} Organisation compliance level **${r.score ?? '–'}%** · 📍 ${regionList(org)}`),
  ];
  if (role !== 'viewer') {
    blocks.push(D, S(mine.length
      ? `**Your AI systems**\n${mine.map(({ s, a }) => `${a.rag.icon} ${s.name} · ${a.score ?? '–'}% · ${TIER_LABEL[a.topTier]}${s.review ? ` · ${{ pending: '⏳ in review', approved: '✅ approved', changes: '↩️ changes requested' }[s.review.status]}` : ''}`).join('\n')}`
      : '**You have no AI systems yet.** Register the first one in about two minutes.'));
    if (tasks.length) blocks.push(S(`📋 **${tasks.length} open task(s)**. Next: ${tasks[0].control.icon} ${tasks[0].control.name} (${tasks[0].systemName})`));
    blocks.push(A(btn('➕ Register AI system', 'register', mine.length ? undefined : 'primary'), btn('📋 My tasks', 'tasks', mine.length ? 'primary' : undefined), btn('📊 Compliance report', 'report'), btn('📚 Regulation library', 'regs')));
  } else {
    blocks.push(A(btn('📊 Compliance report', 'report', 'primary'), btn('📚 Regulation library', 'regs'), btn('🙋 Request contributor access', 'request-access contributor')));
  }
  blocks.push(C(`You are ${ROLE_LABEL[role]}. Next key date: ${nextDeadline(org)}.`));
  const visual = panelVisual({
    orgName: org.name, title: 'Your home', r, plan: planLabel(org).replace(/^\S+\s/, ''), regionKeys: orgRegions(org), laws: lawCount(org),
    stats: role === 'viewer' ? [['AI systems', String(org.systems.length), 'in the register'], ['Laws tracked', String(lawCount(org)), 'in your regions'], ['Next key date', nextDeadline(org).split(' · ')[0], nextDeadline(org).split(' · ')[1] || '']]
      : [['Your AI systems', String(mine.length), mine.length ? 'you own' : 'register one'], ['Open tasks', String(tasks.length), tasks[0] ? `next: ${tasks[0].control.name}` : 'nothing due'], ['Next key date', nextDeadline(org).split(' · ')[0], nextDeadline(org).split(' · ')[1] || '']],
    mine: role === 'viewer' ? null : mine.map(({ s, a }) => ({ name: s.name, score: a.score, rag: { key: a.rag.color, label: a.rag.label }, tier: a.topTier, review: s.review?.status || null })),
    note: `You are ${ROLE_LABEL[role].replace(/^\S+\s/, '')}`,
  });
  return { text: `Your gaic.now home: ${r.score ?? '–'}%`, blocks, visual };
}

/** Top evidence tasks across the user's systems (or all systems for compliance/admin). */
export function myTasks(org, userId) {
  const scope = can(org, userId, 'compliance') ? org.systems : mySystems(org, userId);
  if (!scope.length) return reply('No tasks yet', [S('📋 **No tasks yet.** Register an AI system and gaic.now will list what to do.'), A(btn('➕ Register AI system', 'register', 'primary'))]);
  // Organisation-wide controls belong to the compliance team; contributors see their own systems' tasks.
  const tasks = gapAnalysis(scope.map((s) => assessSystem(org, s))).filter((t) => t.scope !== 'org' || can(org, userId, 'compliance')).slice(0, 5);
  if (!tasks.length) return reply('No open tasks', [S('🎉 **No open tasks.** Every applicable control has evidence.'), A(btn('📊 Compliance report', 'report', 'primary'))]);
  const blocks = [H(`📋 Your next ${tasks.length} task(s)`), C('Ranked by how many legal obligations each one closes.')];
  for (const t of tasks) {
    blocks.push(S(`${t.control.icon} **${t.control.name}** · ${t.systemName}\nCloses ${t.obligations.length} obligation(s) in ${t.regulations.join(', ')}`));
    blocks.push(A(btn('🧾 Record evidence', `evidence-form ${t.scope} ${t.controlId}`, 'primary'), btn('➖ Not applicable', `evidence ${t.scope} ${t.controlId} na Marked not applicable from My tasks`)));
  }
  return { text: `${tasks.length} open task(s)`, blocks };
}

/** Deadline or library-change alert as a card with buttons. */
export function alertCard(org, alert) {
  const reg = alert.regulation && getRegulation(alert.regulation);
  const affected = reg ? org.systems.filter((s) => assessSystem(org, s).regulations.some((r) => r.regulation.id === reg.id)) : [];
  const rk = alert.regulation ? regionOfRegulation(alert.regulation) : null;
  const blocks = [S(`${alert.icon} ${rk ? `${REGION_FLAG[rk]} ` : ''}**${alert.text.replace(/ Press Compliance report to see the impact\./, '')}**`)];
  if (affected.length) blocks.push(S(`Affects ${affected.length} AI system(s): ${affected.slice(0, 6).map((s) => s.name).join(', ')}`));
  blocks.push(A(
    alert.kind === 'library' ? btn('📊 See the impact', 'report', 'primary') : btn('📋 What to do', 'tasks', 'primary'),
    ...(reg ? [btn(`📚 About ${reg.shortName}`.slice(0, 70), `reg ${reg.id}`)] : []),
    btn('⏰ All deadlines', 'deadlines'),
  ));
  return { text: `${alert.icon} ${alert.text}`, blocks, visual: alertVisual({ alert, reg, affected, regionKey: rk }) };
}

/** Sent to the system owner when compliance approves or returns a system. */
export function reviewOutcome(org, system, reviewerId) {
  const rv = system.review || {};
  const approved = rv.status === 'approved';
  return {
    text: `${system.name} was ${approved ? 'approved' : 'returned with changes requested'}`,
    blocks: [
      S(`${approved ? '✅' : '↩️'} **${system.name}** was ${approved ? '**approved**' : '**returned with changes requested**'} by ${mention(reviewerId)}.${rv.note ? `\n> ${rv.note}` : ''}`),
      A(btn('🔎 Open assessment', `assess ${system.id}`, approved ? 'primary' : undefined), btn('🧾 Record evidence', `evidence-form ${system.id}`, approved ? undefined : 'primary')),
    ],
  };
}

/** Members who should receive review requests and access requests. */
export const reviewers = (org) => [...membersBy(org, 'compliance'), ...membersBy(org, 'admin')];
export const admins = (org) => membersBy(org, 'admin');
export { REGULATIONS };


/* ───────────────────── Plans, policy, ISO 42001, regions ───────────────────── */

const PRO_FEATURES = [
  '🤖 AI system register mapped to every law in your regions',
  '🏅 ISO/IEC 42001 certification readiness and Statement of Applicability',
  '📊 Compliance report on demand, by law, region and system',
  '👀 Reviews, tasks, evidence and reminders for your whole team',
  '🌍 Multi-region operation with region leads and region reports',
];

/**
 * Sent right after the free policy is delivered: what Pro adds, tied to what the policy now requires.
 * Read-only information, so it arrives as an image; the buttons stay as a card.
 */
export function proBenefitsCard(org) {
  return {
    text: 'Put your AI policy to work with gaic.now Pro',
    blocks: [
      H('⭐ Your policy is written. Pro makes it happen.'),
      S(`Your new policy asks ${org.name} to register every AI system, classify its risk, get approvals, keep evidence and report to leadership. gaic.now Pro does all of that for you, right here in chat.`),
      S([
        '**What Pro adds**',
        '1. 🤖 **AI Use Case Register (Annex A), filled for you.** Owners register a system with one short form; gaic.now keeps the register live.',
        '2. ⚖️ **Automatic risk tiers (Section 7).** Every system is classified against each law in your regions, with the reasons shown.',
        '3. ✅ **Approvals that follow your RACI (Section 6).** High-risk systems go to your compliance team to approve or send back.',
        '4. 🧾 **Evidence and tasks (Section 8).** Each owner gets the controls to put in place, ranked by how many legal duties they close.',
        '5. 🔔 **Regulatory watch (Section 12).** Deadline alerts and a weekly digest when the laws in your regions change.',
        '6. 📊 **Board-ready reports (Section 6).** A compliance report on demand, by law, region and system, for your twice-yearly AI risk report.',
        '7. 🏅 **ISO/IEC 42001 readiness (Section 13).** A live readiness score and Statement of Applicability towards certification.',
        '8. 🌍 **Multi-region operation.** A lead, an alerts channel and a report for each region.',
      ].join('\n')),
      A(btn('🚀 Start 14-day Pro trial', 'upgrade trial', 'primary'), btn('⭐ Compare plans', 'upgrade')),
      C('No card details needed for the trial. Your policy and answers carry over.'),
    ],
  };
}

/** Shown on the free plan when someone presses a paid feature. */
export function upgradeCard(org, feature = 'That') {
  return {
    text: `${feature} is part of gaic.now Pro`,
    blocks: [
      S(`⭐ **${feature} is part of gaic.now Pro.** Your free plan includes your tailored AI policy.`),
      S(PRO_FEATURES.join('\n')),
      A(btn('🚀 Start 14-day Pro trial', 'upgrade trial', 'primary'), btn('📜 My AI policy', 'policy')),
      C('Only an admin can start the trial. No card details needed for the trial.'),
    ],
  };
}

/** Free plan home: the policy is the product. */
export function freeHome(org, userId) {
  const blocks = [
    H(`📜 gaic.now Free · ${org.name}`),
    S(`Your free plan gives you a complete **AI governance policy** tailored to your sector and ${regionList(org)}, aligned to ISO/IEC 42001.`),
  ];
  if (can(org, userId, 'admin') && org.setup?.status !== 'done') blocks.push(A(btn('⚙️ Tell us about your organisation', 'setup', 'primary')));
  blocks.push(
    A(btn(org.policy ? '📜 Open my AI policy' : '📜 Create my AI policy', 'policy', org.setup?.status === 'done' || !can(org, userId, 'admin') ? 'primary' : undefined), btn('⭐ See Pro', 'upgrade')),
    C(`${planLabel(org)} · You are ${ROLE_LABEL[roleOf(org, userId)]}.`),
  );
  return { text: 'gaic.now Free: your AI policy', blocks };
}

/** The AI policy card (the full document opens from the link). */
export function policyCard(org, url, wordUrl) {
  const secs = policySections(org);
  return {
    visual: policyVisual(org.name, orgRegions(org), secs),
    text: `Your AI governance policy is ready (${secs.filter((x) => !x.title.startsWith('Annex')).length} sections and ${secs.filter((x) => x.title.startsWith('Annex')).length} annexes)`,
    blocks: [
      H('📜 Your AI governance policy is ready'),
      S(`A complete policy for **${org.name}**, tailored to your sector and ${regionList(org)}: governance and roles, risk tiers, lifecycle, acceptable use, data protection, vendors, incidents and training, plus a use-case register, an approved-tools list and legal references. Every section is mapped to ISO/IEC 42001.`),
      S(secs.map((x) => `• ${x.title}`).join('\n')),
      A(...(url ? [{ label: '📄 Open the policy', url, style: 'primary' }] : []), ...(wordUrl ? [{ label: '📝 Download Word', url: wordUrl }] : []), btn('✏️ Edit a section', 'policy-edit'), btn('⚙️ Change policy details', 'policy-form')),
      ...(planOf(org) === 'free' ? [] : [A(btn('🧾 Mark the policy as approved', 'evidence-form org GOV-02'))]),
      C('A draft for approval, built from your answers. Have it reviewed before approval. Not legal advice.'),
    ],
  };
}

/** ISO/IEC 42001 certification readiness. */
export function isoCard(org, url) {
  const r = isoReadiness(org);
  const bar = (v) => (v == null ? '–' : `${'▰'.repeat(Math.round(v / 10))}${'▱'.repeat(10 - Math.round(v / 10))} ${v}%`);
  return {
    visual: isoVisual(org.name, r),
    text: `ISO/IEC 42001 readiness ${r.score ?? '–'}%`,
    blocks: [
      H(`🏅 ISO/IEC 42001 readiness: ${r.score ?? '–'}%`),
      S(`${r.rag.icon} **${r.stage}**. Every law you track is mapped to ISO/IEC 42001, so the evidence you record for regulators also counts towards certification.`),
      S(`**Management system (clauses 4–10)**\n${r.groups.filter((g) => !g.annex).map((g) => `${g.ref}. ${g.title}  ${bar(g.score)}`).join('\n')}`),
      S(`**Annex A controls**\n${r.groups.filter((g) => g.annex).map((g) => `${g.ref} ${g.title}  ${bar(g.score)}`).join('\n')}`),
      S(`**Do next for certification**\n${r.nextControls.slice(0, 3).map((c, i) => `${i + 1}. ${c.control.icon} ${c.control.name} · ISO ${c.isoRefs.slice(0, 3).join(', ')}${c.laws.length ? ` · also ${c.laws.length} law(s)` : ''}`).join('\n') || '🎉 Nothing outstanding'}`),
      A(...(url ? [{ label: '📄 Statement of Applicability', url, style: 'primary' }] : []), ...r.nextControls.slice(0, 2).map((c) => btn(`🧾 ${c.control.name}`.slice(0, 70), `evidence-form org ${c.controlId}`))),
      C('Readiness is an estimate from your evidence. Certification is granted by an accredited body.'),
    ],
  };
}

/** Region reports: one score per operating region, with a button for each region's report. */
export function regionsCard(org) {
  const regs = regionScores(org);
  if (!regs.length) return reply('No operating regions set', [S('🌍 No operating regions yet. An admin can add them in Settings.'), A(btn('⚙️ Settings', 'setup', 'primary'))]);
  const blocks = [H('🌍 Compliance by region'), S('Each region is scored only against its own laws, so local teams see exactly where they stand.')];
  blocks.push(S(regs.map((x) => `${x.rag.icon} **${regionName(x.key)}** · ${x.score ?? '–'}% · ${x.systems} AI system(s)${x.leads.length ? ` · lead ${x.leads.map(mention).join(', ')}` : ''}`).join('\n')));
  for (let i = 0; i < regs.length; i += 5) blocks.push(A(...regs.slice(i, i + 5).map((x) => btn(`📊 ${REGIONS[x.key].code} report`, `report region ${x.key}`))));
  return { text: 'Compliance by region', blocks, visual: regionsVisual(org.name, regs) };
}

export { regionOfRegulation };
