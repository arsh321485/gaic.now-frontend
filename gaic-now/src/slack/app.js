import fs from 'node:fs';
import path from 'node:path';
import bolt from '@slack/bolt';
import { runCommand, submitForm } from '../core/commands.js';
import { newOrg, audit } from '../core/store.js';
import { GOVERNANCE_CHANNELS, welcomeResponse } from '../core/provisioning.js';
import { setupStartCard } from '../core/onboarding.js';
import { alertCard, regionOfRegulation } from '../core/cards.js';
import { readSignup } from '../web/signup.js';
import { toSlackBlocks, formModal, answersFromView, mrkdwn } from './render.js';
import { saveReport, saveFile } from '../web/reports.js';

const { App, ExpressReceiver } = bolt;

export const SLACK_SCOPES = [
  'commands', 'chat:write', 'chat:write.public', 'channels:manage', 'channels:read', 'channels:join',
  'groups:write', 'groups:read', 'files:write', 'users:read', 'app_mentions:read', 'im:history', 'im:write',
];

/** File-backed Slack installation store (swap for a database in production). */
function fileInstallationStore(dir) {
  const d = path.join(dir, 'slack-installations');
  fs.mkdirSync(d, { recursive: true });
  const key = (q) => (q.isEnterpriseInstall && q.enterpriseId ? `E_${q.enterpriseId}` : `T_${q.teamId}`);
  return {
    storeInstallation: async (inst) => {
      const k = inst.isEnterpriseInstall ? `E_${inst.enterprise.id}` : `T_${inst.team.id}`;
      fs.writeFileSync(path.join(d, `${k}.json`), JSON.stringify(inst));
    },
    fetchInstallation: async (q) => {
      const f = path.join(d, `${key(q)}.json`);
      if (!fs.existsSync(f)) throw new Error('No installation');
      return JSON.parse(fs.readFileSync(f, 'utf8'));
    },
    deleteInstallation: async (q) => { fs.rmSync(path.join(d, `${key(q)}.json`), { force: true }); },
  };
}

const orgIdFor = (teamId) => `slack_${teamId}`;

/**
 * Create (or reuse) #gaic-governance, #gaic-alerts and #gaic-reports and post a welcome in each.
 * `privacy` maps channel key -> 'private' | 'public'. Idempotent.
 */
export async function provisionSlack(client, org, { privacy = {}, installerUserId, channels = GOVERNANCE_CHANNELS } = {}) {
  for (const ch of channels) {
    if (org.channels[ch.key]) continue;
    const isPrivate = privacy[ch.key] === 'private';
    let channelId;
    try {
      const created = await client.conversations.create({ name: ch.name, is_private: isPrivate });
      channelId = created.channel.id;
    } catch (e) {
      if (e.data?.error !== 'name_taken') throw e;
      const list = await client.conversations.list({ types: 'public_channel,private_channel', limit: 1000, exclude_archived: true });
      const found = list.channels.find((c) => c.name === ch.name);
      channelId = found?.id;
      if (channelId && !found.is_private) await client.conversations.join({ channel: channelId }).catch(() => {});
    }
    if (!channelId) continue;
    org.channels[ch.key] = channelId;
    await client.conversations.setPurpose({ channel: channelId, purpose: ch.purpose.replace(/`/g, '') }).catch(() => {});
    if (installerUserId) await client.conversations.invite({ channel: channelId, users: installerUserId }).catch(() => {});
    const w = welcomeResponse(ch);
    await client.chat.postMessage({ channel: channelId, text: mrkdwn(w.text), blocks: toSlackBlocks(w) });
  }
  return org;
}

/** Execute the side effects a core command returned (channels, invites, posts, DMs). */
export async function runSlackEffects(client, org, effects = [], store) {
  for (const fx of effects) {
    try {
      if (fx.type === 'provision') {
        await provisionSlack(client, org, { privacy: fx.privacy, channels: fx.channels });
        store?.saveOrg(org);
      } else if (fx.type === 'invite') {
        const channel = org.channels[fx.channel];
        const users = (fx.users || []).filter(Boolean);
        if (channel && users.length) await client.conversations.invite({ channel, users: users.join(','), force: true });
      } else if (fx.type === 'post') {
        const channel = org.channels[fx.channel];
        if (channel) await client.chat.postMessage({ channel, text: mrkdwn(fx.response.text), blocks: toSlackBlocks(fx.response) });
      } else if (fx.type === 'dm') {
        await client.chat.postMessage({ channel: fx.user, text: mrkdwn(fx.response.text), blocks: toSlackBlocks(fx.response) });
      }
    } catch (e) {
      if (!['already_in_channel', 'cant_invite_self'].includes(e.data?.error)) console.error(`[slack] effect ${fx.type} failed`, e.data?.error || e.message);
    }
  }
}

export function createSlackApp({ store, dataDir }) {
  const receiver = new ExpressReceiver({
    signingSecret: process.env.SLACK_SIGNING_SECRET,
    clientId: process.env.SLACK_CLIENT_ID,
    clientSecret: process.env.SLACK_CLIENT_SECRET,
    stateSecret: process.env.SLACK_STATE_SECRET || 'gaic-state-secret-change-me',
    scopes: SLACK_SCOPES,
    installationStore: fileInstallationStore(dataDir),
    installerOptions: {
      directInstall: true, // the sign-up sheet sends people straight to Slack's consent screen
      callbackOptions: {
        success: async (installation, _opts, req, res) => {
          const teamId = installation.team?.id || installation.enterprise?.id;
          const client = new bolt.webApi.WebClient(installation.bot.token);
          const existing = store.getOrg(orgIdFor(teamId));
          const org = existing || newOrg({ id: orgIdFor(teamId), platform: 'slack', name: installation.team?.name || teamId, installerUserId: installation.user.id });
          const signup = readSignup(req);
          if (!existing) {
            org.settings.plan = signup?.plan === 'pro' ? 'pro' : 'free';
            if (org.settings.plan === 'pro') org.settings.trialEnds = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
            if (signup?.region) org.settings.homeRegion = signup.region;
            if (signup?.regions?.length) org.settings.regions = signup.regions;
            if (signup?.email) org.settings.contactEmail = signup.email;
            org.setup = { status: 'pending', installer: installation.user.id, startedAt: new Date().toISOString() };
          }
          org.slack = { appId: installation.appId, botUserId: installation.bot.userId };
          audit(org, installation.user.id, existing ? 'reinstall' : 'install', { platform: 'slack', region: signup?.region });
          store.saveOrg(org);
          const card = org.setup?.status === 'done' ? (await runCommand('home', { org, userId: installation.user.id, store })) : setupStartCard(org);
          await client.chat.postMessage({ channel: installation.user.id, text: mrkdwn(card.text), blocks: toSlackBlocks(card) }).catch((e) => console.error('[slack] setup DM failed', e.data || e));
          const deep = installation.appId ? `https://slack.com/app_redirect?app=${installation.appId}&team=${teamId}` : 'https://slack.com/';
          res.writeHead(302, { Location: `/welcome?platform=slack&state=${existing ? 'back' : 'installed'}&open=${encodeURIComponent(deep)}` });
          res.end();
        },
        failure: (err, _opts, req, res) => {
          const cancelled = /error=access_denied/.test(req.url || '');
          console.error('[slack] install failed', err?.code || err);
          res.writeHead(302, { Location: `/welcome?platform=slack&state=${cancelled ? 'cancelled' : 'error'}` });
          res.end();
        },
      },
    },
  });

  const app = new App({ receiver });

  const loadOrg = (teamId, name) => {
    const id = orgIdFor(teamId);
    return store.getOrg(id) || store.saveOrg(newOrg({ id, platform: 'slack', name: name || teamId }));
  };

  async function post(client, channel, res, threadTs) {
    await client.chat.postMessage({ channel, text: mrkdwn(res.text), blocks: toSlackBlocks(res), thread_ts: threadTs });
  }

  async function execute({ text, teamId, teamName, userId, channel, client, respond, triggerId, threadTs }) {
    const org = loadOrg(teamId, teamName);
    const res = await runCommand(text, { org, userId, store, publishReport: async (html) => saveReport(html), publishFile: async (bytes, name) => saveFile(bytes, name) });
    if (res.form) {
      const meta = JSON.stringify({ formId: res.form.id, meta: res.form.meta || null, channel });
      if (triggerId) {
        await client.views.open({ trigger_id: triggerId, view: formModal(res.form, { privateMetadata: meta }) });
        return;
      }
      // No trigger (typed in a DM): offer a button that opens the form.
      res.blocks = [{ type: 'section', text: `📝 **${res.form.title}**` }, { type: 'actions', buttons: [{ label: '📝 Open form', command: text, style: 'primary' }] }];
    }
    if (respond) await respond({ response_type: 'in_channel', replace_original: false, text: mrkdwn(res.text), blocks: toSlackBlocks(res) });
    else await post(client, channel || userId, res, threadTs);
    await runSlackEffects(client, org, res.effects, store);
    // Reports are also filed as an HTML attachment in #gaic-reports for the compliance team.
    if (res.file) {
      const target = org.channels.reports || channel || userId;
      await client.filesUploadV2({
        channel_id: target,
        file: Buffer.from(res.file.content),
        filename: res.file.name,
        title: `gaic.now compliance report – ${res.report?.score ?? '–'}%`,
        initial_comment: `📊 Compliance report requested by <@${userId}>`,
      }).catch((e) => console.error('[slack] report upload failed', e.data || e));
    }
  }

  // /gaic <command> (optional: every action is also a button)
  app.command('/gaic', async ({ command, ack, client, respond }) => {
    await ack();
    await execute({ text: command.text, teamId: command.team_id, teamName: command.team_domain, userId: command.user_id, channel: command.channel_id, client, respond, triggerId: command.trigger_id });
  });

  // Buttons rendered from neutral "actions" blocks (messages and App Home)
  app.action(/^gaic_cmd_\d+$/, async ({ ack, body, action, client, respond }) => {
    await ack();
    const fromHome = body.container?.type === 'view';
    await execute({ text: action.value, teamId: body.team.id, teamName: body.team.domain, userId: body.user.id, channel: body.channel?.id || body.user.id, client, respond: body.response_url && !fromHome ? respond : undefined, triggerId: body.trigger_id });
    if (fromHome) await publishHome(client, body.team.id, body.user.id);
  });
  app.action(/^gaic_link_\d+$/, async ({ ack }) => ack());

  // Every form (setup wizard, intake, evidence, people, review) comes back here.
  app.view(/^gaic_(form|intake|evidence)$/, async ({ ack, body, view, client }) => {
    const meta = view.private_metadata ? JSON.parse(view.private_metadata) : {};
    const formId = meta.formId || view.callback_id.replace(/^gaic_/, '');
    const org = loadOrg(body.team.id, body.team.domain);
    const userId = body.user.id;
    const answers = answersFromView(view);
    if (formId === 'evidence') answers.scope = meta.meta?.scope ?? meta.scope;
    const res = await submitForm(formId, answers, { org, userId, store, meta: meta.meta || meta, publishReport: async (html) => saveReport(html), publishFile: async (bytes, name) => saveFile(bytes, name) });
    if (res.errors) {
      await ack({ response_action: 'errors', errors: res.errors });
      return;
    }
    if (res.next) {
      await ack({ response_action: 'update', view: formModal(res.next, { privateMetadata: JSON.stringify({ formId: res.next.id, meta: res.next.meta || null, channel: meta.channel }) }) });
      return;
    }
    await ack();
    const toChannel = ['intake', 'evidence'].includes(formId) ? org.channels.governance || meta.channel : meta.channel;
    await post(client, toChannel || userId, res).catch(() => post(client, userId, res));
    await runSlackEffects(client, org, res.effects, store);
  });

  // @gaic.now report  /  DM "report"
  app.event('app_mention', async ({ event, client, context }) => {
    const text = event.text.replace(/<@[^>]+>/g, '').trim();
    await execute({ text, teamId: context.teamId || event.team, userId: event.user, channel: event.channel, client, threadTs: event.thread_ts || event.ts });
  });
  app.message(async ({ message, client, context }) => {
    if (message.channel_type !== 'im' || message.subtype || message.bot_id) return;
    await execute({ text: message.text, teamId: context.teamId, userId: message.user, channel: message.channel, client });
  });

  // App Home: role-aware home (setup card for an admin who has not finished setup)
  async function publishHome(client, teamId, userId) {
    const org = loadOrg(teamId);
    const home = await runCommand('home', { org, userId, store });
    const blocks = org.setup?.status === 'pending' && org.members?.[userId] === 'admin'
      ? [...toSlackBlocks(setupStartCard(org)), { type: 'divider' }, ...toSlackBlocks(home)]
      : toSlackBlocks(home);
    await client.views.publish({ user_id: userId, view: { type: 'home', blocks: blocks.slice(0, 100) } });
  }
  app.event('app_home_opened', async ({ event, client, context }) => {
    if (event.tab && event.tab !== 'home') return;
    await publishHome(client, context.teamId, event.user);
  });

  async function clientFor(org) {
    const teamId = org.id.replace(/^slack_/, '');
    const inst = await receiver.installer.installationStore.fetchInstallation({ teamId, isEnterpriseInstall: false });
    return new bolt.webApi.WebClient(inst.bot.token);
  }

  /** Post a neutral card into one of the org's governance channels (used by the scheduler). */
  async function postCard(org, channelKey, res) {
    const channel = org.channels[channelKey] || org.channels.governance;
    if (!channel) return;
    await post(await clientFor(org), channel, res);
  }

  /** Deadline and library alerts, as cards with buttons. */
  const postAlert = (org, alert) => {
    const rk = alert.regulation && `alerts-${regionOfRegulation(alert.regulation)}`;
    return postCard(org, rk && org.channels[rk] ? rk : 'alerts', alertCard(org, alert));
  };

  return { app, receiver, postAlert, postCard };
}
