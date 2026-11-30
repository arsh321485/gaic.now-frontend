import crypto from 'node:crypto';
import fs from 'node:fs';
import { runCommand, submitForm, formSpec } from '../core/commands.js';
import { newOrg, audit } from '../core/store.js';
import { welcomeResponse, GOVERNANCE_CHANNELS } from '../core/provisioning.js';
import { setupStartCard, setupForm, SETUP_STEPS } from '../core/onboarding.js';
import { alertCard, regionOfRegulation } from '../core/cards.js';
import { toChatMessage, formMessage, answersFromInputs } from './render.js';
import { saveReport, saveFile } from '../web/reports.js';

/**
 * Google Chat app (Google Workspace). Chat sends interaction events to POST /gchat/events
 * with a Google-signed bearer token; the app answers synchronously with a message, or calls
 * the Chat API with its service account for proactive work (spaces, members, DMs, alerts).
 *
 * Env: GCHAT_PROJECT_NUMBER (token audience), GCHAT_SERVICE_ACCOUNT (JSON key, or a path),
 * GCHAT_MARKETPLACE_URL (Workspace Marketplace listing for the install button).
 * Creating spaces and adding members with app authentication needs the
 * chat.app.spaces.create and chat.app.memberships scopes, approved once by a Workspace admin.
 */
const CHAT = 'https://chat.googleapis.com/v1';
const CERTS = 'https://www.googleapis.com/service_accounts/v1/metadata/x509/chat@system.gserviceaccount.com';
const b64url = (b) => Buffer.from(b).toString('base64url');

let certCache = { at: 0, certs: {} };
async function chatCerts() {
  if (Date.now() - certCache.at < 3600e3) return certCache.certs;
  const r = await fetch(CERTS);
  if (!r.ok) throw new Error(`cert fetch ${r.status}`);
  certCache = { at: Date.now(), certs: await r.json() };
  return certCache.certs;
}

/** Verify the bearer token Chat sends (RS256, issuer chat@system.gserviceaccount.com, audience = project number). */
export async function verifyChatToken(authHeader, audience = process.env.GCHAT_PROJECT_NUMBER, { certs } = {}) {
  const token = String(authHeader || '').replace(/^Bearer\s+/i, '');
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return false;
  const header = JSON.parse(Buffer.from(h, 'base64url'));
  const payload = JSON.parse(Buffer.from(p, 'base64url'));
  const cert = (certs || (await chatCerts()))[header.kid];
  if (!cert || header.alg !== 'RS256') return false;
  const ok = crypto.createVerify('RSA-SHA256').update(`${h}.${p}`).verify(cert, Buffer.from(s, 'base64url'));
  const now = Date.now() / 1000;
  return ok && payload.iss === 'chat@system.gserviceaccount.com' && String(payload.aud) === String(audience) && payload.exp > now;
}

function serviceAccount() {
  const raw = process.env.GCHAT_SERVICE_ACCOUNT;
  if (!raw) throw new Error('GCHAT_SERVICE_ACCOUNT is not set');
  return JSON.parse(raw.trim().startsWith('{') ? raw : fs.readFileSync(raw, 'utf8'));
}

let tokenCache = {};
/** Service-account access token for the Chat API (JWT bearer grant). */
async function appToken(scopes = ['https://www.googleapis.com/auth/chat.bot']) {
  const key = scopes.join(' ');
  if (tokenCache[key] && tokenCache[key].exp > Date.now() + 60e3) return tokenCache[key].token;
  const sa = serviceAccount();
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iss: sa.client_email, scope: key, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }))}`;
  const assertion = `${unsigned}.${crypto.createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url')}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) });
  if (!r.ok) throw new Error(`token ${r.status} ${await r.text()}`);
  const j = await r.json();
  tokenCache[key] = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}
const ADMIN_SCOPES = ['https://www.googleapis.com/auth/chat.app.spaces.create', 'https://www.googleapis.com/auth/chat.app.spaces', 'https://www.googleapis.com/auth/chat.app.memberships'];

async function chat(method, url, json, scopes) {
  const r = await fetch(`${CHAT}${url}`, { method, headers: { Authorization: `Bearer ${await appToken(scopes)}`, 'Content-Type': 'application/json' }, body: json ? JSON.stringify(json) : undefined });
  if (!r.ok) throw new Error(`Chat ${method} ${url} failed: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

export function createGoogleChatApp({ store }) {
  // One gaic.now office per Google Workspace customer (domain); DMs and spaces share it.
  const orgIdFor = (ev) => `gchat_${ev.user?.domainId || ev.space?.name || 'unknown'}`;
  const userOf = (ev) => ev.user?.name; // users/123…

  const loadOrg = (ev) => {
    const id = orgIdFor(ev);
    let org = store.getOrg(id);
    if (!org) {
      org = newOrg({ id, platform: 'gchat', name: 'Google Workspace', installerUserId: userOf(ev) });
      org.setup = { status: 'pending', installer: userOf(ev), startedAt: new Date().toISOString() };
      org.settings.plan = 'free';
      org.gchat = { dms: {} };
    }
    org.gchat ||= { dms: {} };
    org.people ||= {};
    if (ev.user?.displayName && userOf(ev)) org.people[userOf(ev)] = ev.user.displayName;
    if (ev.space?.type === 'DM' || ev.space?.spaceType === 'DIRECT_MESSAGE') org.gchat.dms[userOf(ev)] = ev.space.name;
    return org;
  };

  const msg = (org, res) => toChatMessage(res, { names: org.people, org: org.name });

  async function post(space, message) {
    if (space) await chat('POST', `/${space}/messages`, message);
  }

  /** Direct message to a user: reuse a known DM space, else ask Chat for it. */
  async function dmUser(org, userId, message) {
    let space = org.gchat.dms[userId];
    if (!space) {
      const found = await chat('GET', `/spaces:findDirectMessage?name=${encodeURIComponent(userId)}`, null, ['https://www.googleapis.com/auth/chat.bot']).catch(() => null);
      space = found?.name;
      if (space) org.gchat.dms[userId] = space;
    }
    if (!space) throw new Error(`no DM space with ${userId} (they need to open gaic.now once)`);
    await post(space, message);
  }

  /** Create the governance spaces (needs one-time admin approval of the chat.app.* scopes). */
  async function provision(org, channels = GOVERNANCE_CHANNELS, installer) {
    for (const ch of channels) {
      if (org.channels[ch.key]) continue;
      const space = await chat('POST', '/spaces', { spaceType: 'SPACE', displayName: ch.displayName, spaceDetails: { description: ch.purpose.replace(/`/g, '').slice(0, 150) }, customer: org.gchat.customer ? `customers/${org.gchat.customer}` : undefined }, ADMIN_SCOPES);
      org.channels[ch.key] = space.name;
      if (installer) await addMembers(org, ch.key, [installer]).catch(() => {});
      await post(space.name, msg(org, welcomeResponse(ch)));
    }
    store.saveOrg(org);
  }
  async function addMembers(org, key, users) {
    const space = org.channels[key];
    for (const u of users) await chat('POST', `/${space}/members`, { member: { name: u, type: 'HUMAN' } }, ADMIN_SCOPES).catch((e) => { if (!/ALREADY_EXISTS|409/.test(e.message)) throw e; });
  }

  async function runEffects(org, effects = [], installer) {
    for (const fx of effects) {
      try {
        if (fx.type === 'provision') await provision(org, fx.channels, installer);
        else if (fx.type === 'invite') await addMembers(org, fx.channel, (fx.users || []).filter(Boolean));
        else if (fx.type === 'post') await post(org.channels[fx.channel], msg(org, fx.response));
        else if (fx.type === 'dm') await dmUser(org, fx.user, msg(org, fx.response));
      } catch (e) {
        console.error(`[gchat] effect ${fx.type} failed`, e.message);
        if (fx.type === 'provision' && installer) await dmUser(org, installer, msg(org, { text: 'Spaces not created', blocks: [
          { type: 'section', text: '⚠️ **I could not create the gaic.now spaces yet.** A Google Workspace admin needs to approve gaic.now creating spaces (one click in the Admin console). Everything else already works here.' },
          { type: 'actions', buttons: [{ label: '🔁 Try again', command: 'setup finish', style: 'primary' }] },
        ] })).catch(() => {});
      }
    }
    store.saveOrg(org);
  }

  const forms = new Map(); // last form spec per user, to type the answers on submit

  /** Turn a core result into the synchronous reply, running effects in the background. */
  function reply(org, userId, res, { update = false } = {}) {
    store.saveOrg(org);
    if (res.form || res.next) {
      const spec = res.form || res.next;
      forms.set(`${org.id}:${userId}:${spec.id}`, spec);
      return { ...(update ? { actionResponse: { type: 'UPDATE_MESSAGE' } } : {}), ...formMessage(spec, { names: org.people }) };
    }
    if (res.effects?.length) runEffects(org, res.effects, userId).catch((e) => console.error('[gchat] effects', e.message));
    if (res.file && org.channels.reports) post(org.channels.reports, msg(org, res)).catch(() => {});
    return { ...(update ? { actionResponse: { type: 'UPDATE_MESSAGE' } } : {}), ...msg(org, res) };
  }

  async function onEvent(ev) {
    const org = loadOrg(ev);
    const userId = userOf(ev);
    const ctx = { org, userId, store, publishReport: async (html) => saveReport(html), publishFile: async (bytes, name) => saveFile(bytes, name) };
    if (ev.type === 'ADDED_TO_SPACE') {
      org.gchat.customer ||= ev.user?.domainId;
      audit(org, userId, 'install', { platform: 'gchat', space: ev.space?.name });
      store.saveOrg(org);
      return msg(org, org.setup?.status === 'done' ? await runCommand('home', ctx) : setupStartCard(org));
    }
    if (ev.type === 'REMOVED_FROM_SPACE') { audit(org, userId, 'uninstall', { space: ev.space?.name }); store.saveOrg(org); return {}; }
    if (ev.type === 'CARD_CLICKED') {
      const params = Object.fromEntries((ev.common?.parameters ? Object.entries(ev.common.parameters) : []).map(([k, v]) => [k, v]));
      if (ev.common?.invokedFunction === 'gaic_form') {
        const meta = JSON.parse(params.meta || '{}');
        const spec = forms.get(`${org.id}:${userId}:${params.formId}`) || (SETUP_STEPS.includes(params.formId) ? setupForm(org, params.formId) : formSpec(params.formId, '', '', []));
        const answers = answersFromInputs(ev.common?.formInputs, spec);
        if (params.formId === 'evidence') answers.scope = meta.scope;
        const res = await submitForm(params.formId, answers, { ...ctx, meta });
        if (res.errors) return { actionResponse: { type: 'NEW_MESSAGE' }, ...msg(org, { text: 'Please fix', blocks: [{ type: 'section', text: `⚠️ Please fix: ${Object.entries(res.errors).map(([k, v]) => `${k}: ${v}`).join('; ')}` }] }) };
        return reply(org, userId, res, { update: true });
      }
      return reply(org, userId, await runCommand(params.cmd || 'home', ctx));
    }
    // MESSAGE: anything typed (or an @mention in a space) opens Home; typed commands still work.
    return reply(org, userId, await runCommand((ev.message?.argumentText || ev.message?.text || '').trim(), ctx));
  }

  async function handler(req, res) {
    try {
      if (process.env.GCHAT_PROJECT_NUMBER && !(await verifyChatToken(req.headers.authorization))) return res.status(401).end();
      res.json(await onEvent(req.body || {}));
    } catch (e) {
      console.error('[gchat] event error', e);
      res.json({ text: '⚠️ gaic.now hit an error. Please try again.' });
    }
  }

  const postCard = (org, key, r) => post(org.channels[key] || org.channels.governance, msg(org, r));
  const postAlert = (org, alert) => {
    const rk = alert.regulation && `alerts-${regionOfRegulation(alert.regulation)}`;
    return postCard(org, rk && org.channels[rk] ? rk : 'alerts', alertCard(org, alert));
  };
  return { handler, onEvent, postCard, postAlert };
}
