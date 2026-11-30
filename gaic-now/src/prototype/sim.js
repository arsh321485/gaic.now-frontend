/**
 * Browser simulator for the clickable prototype. It plays the role the Slack, Teams and Google Chat
 * adapters play in production: it calls the real core (runCommand / submitForm), then
 * applies the returned effects to a simulated workspace (channels, invites, DMs, posts).
 * Bundled with esbuild into public/prototype.html (see scripts/build-prototype.js).
 */
import { MemoryStore, newOrg, audit } from '../core/store.js';
import { runCommand, submitForm } from '../core/commands.js';
import { setupStartCard } from '../core/onboarding.js';
import { welcomeResponse, channelsFor } from '../core/provisioning.js';
import { alertCard, weeklyDigest, regionOfRegulation, REGION_FLAG, planOf } from '../core/cards.js';
import { upcomingDeadlines } from '../core/alerts.js';
import { FLOWS, dataflowSvg, flowForCommand, getFlow, FLOW_KINDS } from '../core/dataflows.js';
import { REGIONS } from '../core/regions.js';
import { REGION_PACKS, intakeDefaults } from '../core/region-packs.js';
import { isoReadiness } from '../core/iso42001.js';
import { roleOf } from '../core/blocks.js';

export const PEOPLE = {
  UADMIN: { name: 'Dana Okafor', short: 'Dana', title: 'Head of Risk', color: '#2140ff' },
  UCOMP: { name: 'Sam Haddad', short: 'Sam', title: 'Compliance lead', color: '#12b886' },
  UOWN: { name: 'Lee Tanaka', short: 'Lee', title: 'Data science lead', color: '#ff4f6e' },
  UOWN2: { name: 'Priya Nair', short: 'Priya', title: 'Product owner', color: '#f08c00' },
  UVIEW: { name: 'Alex Moreau', short: 'Alex', title: 'CFO', color: '#7048e8' },
  UNEW: { name: 'Jordan Reyes', short: 'Jordan', title: 'New joiner', color: '#495057' },
};
const ALL = Object.keys(PEOPLE);
const NAMES = Object.fromEntries(ALL.map((id) => [id, PEOPLE[id].name]));

const now = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export class Sim {
  constructor({ platform = 'slack', plan = 'free', regions = ['eu'], orgName = 'Northwind Group' } = {}) {
    this.platform = platform;
    this.store = new MemoryStore();
    this.convs = new Map();
    this.reports = new Map();
    this.trail = []; // [{flow, label, effects:[...]}] newest last
    this.seq = 0;
    this.signup = { plan, regions, orgName };
    this.org = null;
  }

  /* ───────── workspace ───────── */
  conv(id) { return this.convs.get(id); }
  addConv(id, props) {
    if (!this.convs.has(id)) this.convs.set(id, { id, messages: [], members: new Set(), unread: {}, ...props });
    return this.convs.get(id);
  }
  dmId(uid) { return `dm:${uid}`; }
  ensureDm(uid) { return this.addConv(this.dmId(uid), { kind: 'dm', name: 'gaic.now', owner: uid, members: new Set([uid]) }); }
  visibleConvs(uid) {
    return [...this.convs.values()].filter((c) => (c.kind === 'dm' ? c.owner === uid : c.members.has(uid)));
  }
  push(convId, msg) {
    const c = this.conv(convId);
    if (!c) return null;
    const m = { id: `m${++this.seq}`, ts: now(), ...msg };
    c.messages.push(m);
    for (const u of c.kind === 'dm' ? [c.owner] : c.members) c.unread[u] = (c.unread[u] || 0) + 1;
    return m;
  }
  markRead(convId, uid) { const c = this.conv(convId); if (c) c.unread[uid] = 0; }
  note(convId, text) { return this.push(convId, { from: 'system', text }); }

  /* ───────── install (sign-up hand-off + consent) ───────── */
  install() {
    const { plan, regions, orgName } = this.signup;
    const org = newOrg({ id: `proto_${this.platform}`, platform: this.platform, name: orgName, installerUserId: 'UADMIN' });
    org.settings.plan = plan === 'pro' ? 'pro' : 'free';
    if (plan === 'pro') org.settings.trialEnds = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    org.settings.regions = regions;
    org.settings.homeRegion = regions[0];
    org.setup = { status: 'pending', installer: 'UADMIN', startedAt: new Date().toISOString() };
    org.people = { ...NAMES };
    audit(org, 'UADMIN', 'install', { platform: this.platform, plan: org.settings.plan, regions });
    this.org = org;
    this.store.saveOrg(org);
    const general = this.addConv('general', { kind: 'channel', name: this.platform === 'slack' ? 'general' : 'General', members: new Set(ALL), builtIn: true });
    general.messages.push({ id: `m${++this.seq}`, ts: now(), from: 'UVIEW', text: 'Reminder: board pack on AI risk is due end of month.' });
    for (const u of ALL) this.ensureDm(u);
    if (this.platform === 'teams') {
      this.push('general', { from: 'bot', res: { text: 'gaic.now was added', blocks: [{ type: 'section', text: '🛡️ **gaic.now was added to this team.** <@UADMIN> is finishing setup in a personal chat with gaic.now. The governance channels appear here when setup is done.' }] } });
    } else if (this.platform === 'gchat') {
      this.push('general', { from: 'bot', res: { text: 'gaic.now was added', blocks: [{ type: 'section', text: '🛡️ **gaic.now was installed for your Google Workspace.** <@UADMIN> is finishing setup in a direct message with gaic.now. The governance spaces appear in Chat when setup is done.' }] } });
    }
    this.push(this.dmId('UADMIN'), { from: 'bot', res: setupStartCard(org) });
    this.record('signup', 'Sign-up and install', [
      `Org record created: ${orgName}, ${regions.map((k) => REGIONS[k].name).join(', ')}, ${org.settings.plan === 'pro' ? 'Pro trial' : 'Free'} plan`,
      'Dana is the installer, so Dana is admin',
      'Setup card sent to Dana by direct message',
    ]);
  }

  /* ───────── actions ───────── */
  ctx(uid, extra = {}) {
    return { org: this.org, userId: uid, store: this.store, publishReport: async (html, name) => this.publish(html, name), publishFile: async (bytes, name) => this.publishFile(bytes, name), ...extra };
  }
  publish(html, name = 'report.html') {
    const id = `r${this.reports.size + 1}`;
    this.reports.set(id, { html, name });
    return `https://gaic.now/r/${id}`;
  }
  /** Files such as the Word policy: kept in memory, downloaded when the button is pressed. */
  publishFile(bytes, name = 'document.docx') {
    this.files ||= new Map();
    const id = `f${this.files.size + 1}`;
    this.files.set(id, { bytes, name });
    return `https://gaic.now/f/${id}`;
  }
  fileFromUrl(url) { const m = String(url).match(/gaic\.now\/f\/(f\d+)$/); return m ? this.files?.get(m[1]) : null; }
  reportFromUrl(url) { const m = String(url).match(/gaic\.now\/r\/(r\d+)$/); return m ? this.reports.get(m[1]) : null; }

  /** A person pressed a button (or opened Home). Returns { form } when a form should open. */
  async press(uid, convId, command, { label } = {}) {
    this.org.people[uid] = NAMES[uid];
    const res = await runCommand(command, this.ctx(uid));
    this.store.saveOrg(this.org);
    const flow = flowForCommand(command) || this.lastFlowFallback(command);
    if (res.form) {
      this.record(flow, label || res.form.title, [`Form opened: ${res.form.title}`]);
      return { form: res.form };
    }
    const effects = this.deliver(uid, convId, res, command);
    this.record(flow, label || command, effects);
    return {};
  }

  lastFlowFallback(command) {
    if (/^(home|help|admin|panel|briefing)$/.test(command.split(' ')[0])) return this.org?.settings?.plan === 'free' ? 'policy' : 'report';
    return null;
  }

  /** A form was submitted. Returns { next } for the next wizard step, { errors }, or {}. */
  async submit(uid, convId, form, answers) {
    const formId = form.id;
    const meta = form.meta || {};
    if (formId === 'evidence') answers.scope = meta.scope;
    const res = await submitForm(formId, answers, this.ctx(uid, { meta }));
    this.store.saveOrg(this.org);
    const flow = flowForCommand(formId) || (formId === 'intake' ? 'register' : formId === 'evidence' ? 'evidence' : null);
    if (res.errors) return { errors: res.errors };
    if (res.next) {
      this.record(flow, form.title, [`Saved: ${form.title}`, `Next form: ${res.next.title}`]);
      return { next: res.next };
    }
    // Like the Slack adapter: intake and evidence results go to the governance channel when it exists.
    const target = ['intake', 'evidence'].includes(formId) && this.org.channels.governance && this.conv(this.org.channels.governance)?.members.has(uid) ? this.org.channels.governance : convId;
    const effects = this.deliver(uid, target, res, formId);
    this.record(flow, `${form.title}: submitted`, [`Saved: ${form.title}`, ...effects]);
    return { target };
  }

  /** Post a response and apply its effects; returns human-readable effect descriptions. */
  deliver(uid, convId, res, command) {
    const out = [];
    this.push(convId, { from: 'bot', res, by: uid, onlyFor: res.ephemeral ? uid : undefined });
    out.push(`Card posted in ${this.label(convId)}`);
    for (const fx of res.effects || []) out.push(...this.effect(fx));
    if (res.file && this.org.channels.reports && convId !== this.org.channels.reports && ['report', 'iso'].includes(command.split(' ')[0])) {
      this.push(this.org.channels.reports, { from: 'bot', res: { text: res.text, blocks: res.blocks, visual: res.visual } });
      out.push(`Copy posted in ${this.label(this.org.channels.reports)}`);
    }
    if (res.url || res.file) out.push(`Document stored with a private 30-day link`);
    return out;
  }

  effect(fx) {
    const org = this.org;
    if (fx.type === 'provision') {
      const made = [];
      for (const ch of fx.channels || channelsFor(org)) {
        if (org.channels[ch.key]) continue;
        const id = `ch:${ch.key}`;
        const priv = fx.privacy?.[ch.key] === 'private';
        this.addConv(id, { kind: 'channel', name: this.platform === 'slack' ? ch.name : ch.displayName, private: priv, members: new Set(['UADMIN']), purpose: ch.purpose.replace(/`/g, '') });
        org.channels[ch.key] = id;
        this.note(id, `${this.platform === 'slack' ? `#${ch.name}` : ch.displayName} was created by gaic.now`);
        this.push(id, { from: 'bot', res: welcomeResponse(ch) });
        made.push(this.platform === 'slack' ? `#${ch.name}` : ch.displayName);
      }
      this.store.saveOrg(org);
      return made.length ? [`Channels created: ${made.join(', ')}`] : [];
    }
    if (fx.type === 'invite') {
      const c = this.conv(org.channels[fx.channel]);
      if (!c) return [];
      const added = (fx.users || []).filter((u) => PEOPLE[u] && !c.members.has(u));
      added.forEach((u) => c.members.add(u));
      if (added.length) this.note(c.id, `${added.map((u) => PEOPLE[u].short).join(', ')} joined`);
      return added.length ? [`${added.map((u) => PEOPLE[u].short).join(', ')} added to ${this.label(c.id)}`] : [];
    }
    if (fx.type === 'post') {
      const id = org.channels[fx.channel];
      if (!id) return [];
      this.push(id, { from: 'bot', res: fx.response });
      return [`Card posted in ${this.label(id)}`];
    }
    if (fx.type === 'dm') {
      if (!PEOPLE[fx.user]) return [];
      this.ensureDm(fx.user);
      this.push(this.dmId(fx.user), { from: 'bot', res: fx.response });
      return [`Direct message to ${PEOPLE[fx.user].short}: ${fx.response.text?.slice(0, 60) || 'card'}`];
    }
    return [];
  }

  channelDef(key) { return channelsFor({ ...this.org, settings: { ...this.org.settings, regionChannels: true } }).find((c) => c.key === key); }

  label(convId) {
    const c = this.conv(convId);
    if (!c) return convId;
    if (c.kind === 'dm') return `${PEOPLE[c.owner].short}'s chat with gaic.now`;
    return this.platform === 'slack' ? `#${c.name}` : c.name;
  }

  record(flow, label, effects) {
    this.trail.push({ flow, label, effects, at: now() });
    if (this.trail.length > 50) this.trail.shift();
  }

  /* ───────── scheduler (alerts and digest) ───────── */
  simulateAlert() {
    const org = this.org;
    if (planOf(org) === 'free' || !org.channels.alerts) return { error: 'Alerts arrive once Pro setup has created the alerts channel.' };
    const regs = new Set((org.settings.regions || []).flatMap((k) => REGIONS[k]?.regs || []));
    const list = upcomingDeadlines(org, { days: 2000 });
    const d = list.find((x) => regs.has(x.regulation)) || list[0];
    if (!d) return { error: 'No upcoming key dates for these regions.' };
    const alert = { kind: 'deadline', icon: d.daysAway <= 7 ? '⏰' : '📅', text: `${d.shortName}: ${d.label} in ${d.daysAway} day(s) (${d.date})`, regulation: d.regulation };
    const rk = `alerts-${regionOfRegulation(d.regulation)}`;
    const target = org.channels[rk] || org.channels.alerts;
    this.push(target, { from: 'bot', res: alertCard(org, alert) });
    this.record('alerts', 'Scheduler: deadline alert', [`Alert posted in ${this.label(target)}`, org.channels[rk] ? 'Routed to the region\'s own alerts channel' : 'Sent to the shared alerts channel']);
    return { target };
  }
  simulateDigest() {
    const org = this.org;
    if (planOf(org) === 'free' || !org.channels.governance) return { error: 'The weekly digest starts once Pro setup has created the governance channel.' };
    this.push(org.channels.governance, { from: 'bot', res: weeklyDigest(org) });
    this.record('alerts', 'Scheduler: weekly digest', [`Digest posted in ${this.label(org.channels.governance)}`]);
    return { target: org.channels.governance };
  }

  /* ───────── demo preset ───────── */
  async seed() {
    const a = 'UADMIN';
    const dm = this.dmId(a);
    if (planOf(this.org) === 'free') await this.press(a, dm, 'upgrade trial');
    const regions = this.org.settings.regions;
    await this.submit(a, dm, { id: 'setup-org', title: 'Setup 1: organisation' }, { orgName: this.org.name, sector: 'financial', size: 'md', hq: regions[0], regions });
    await this.submit(a, dm, { id: 'setup-rules', title: 'Setup 2: rules' }, { frameworks: ['iso-42001'] });
    const leads = Object.fromEntries(regions.length > 1 ? [[`lead_${regions[1]}`, ['UOWN2']]] : []);
    await this.submit(a, dm, { id: 'setup-people', title: 'Setup 3: people' }, { compliance: ['UCOMP'], owners: ['UOWN', 'UOWN2'], viewers: ['UVIEW'], defaultRole: 'contributor', ...leads });
    await this.submit(a, dm, { id: 'setup-alerts', title: 'Setup 4: alerts' }, { alertDays: ['30', '7', '1'], digestDay: 'mon', privacy: 'private', sendWelcome: true, regionChannels: regions.length > 1 });
    await this.press(a, dm, 'setup finish', { label: 'Finish setup' });
    const codes = intakeDefaults(this.org).length ? intakeDefaults(this.org) : ['EU'];
    const gov = this.org.channels.governance;
    await this.submit('UOWN', gov, { id: 'intake', title: 'New AI system' }, { name: 'CV Screening Assistant', owner: 'UOWN', role: 'deployer', regions: codes, decisionDomains: ['employment'], flags: ['personalData'] });
    await this.submit('UOWN', gov, { id: 'intake', title: 'New AI system' }, { name: 'Customer Help Chatbot', owner: 'UOWN2', role: 'deployer', regions: codes, flags: ['interactsWithPublic', 'generatesContent', 'personalData'] });
    for (const c of ['GOV-01 implemented', 'INV-01 implemented', 'GOV-02 partial', 'MS-01 implemented']) await runCommand(`evidence org ${c}`, this.ctx('UCOMP'));
    this.store.saveOrg(this.org);
    this.record('evidence', 'Sample evidence recorded', ['4 organisation-level controls updated by Sam']);
  }

  snapshot() {
    const org = this.org;
    if (!org) return null;
    const iso = isoReadiness(org);
    return {
      plan: planOf(org), trialEnds: org.settings.trialEnds, name: org.name, regions: org.settings.regions || [],
      systems: org.systems.length, iso: iso.score, setup: org.setup?.status, role: (uid) => roleOf(org, uid),
    };
  }
}

export { imageFirst } from '../core/visuals.js';
export { visualMarkup, VISUAL_CSS } from '../visuals/templates.js';
export { FLOWS, dataflowSvg, getFlow, FLOW_KINDS, flowForCommand, REGIONS, REGION_FLAG, REGION_PACKS, NAMES };
