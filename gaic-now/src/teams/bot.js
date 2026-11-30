import {
  CloudAdapter, ConfigurationBotFrameworkAuthentication, TeamsActivityHandler, CardFactory,
  TeamsInfo, TurnContext,
} from 'botbuilder';
import { runCommand, submitForm } from '../core/commands.js';
import { newOrg, audit } from '../core/store.js';
import { GOVERNANCE_CHANNELS, welcomeResponse } from '../core/provisioning.js';
import { setupStartCard } from '../core/onboarding.js';
import { alertCard, regionOfRegulation } from '../core/cards.js';
import { toAdaptiveCard, formCard, intakeCard, evidenceCard, answersFromCard } from './render.js';
import { saveReport, saveFile } from '../web/reports.js';

const APP_ID = () => process.env.MICROSOFT_APP_ID;

/** App-only Microsoft Graph token (needs Channel.Create.Group RSC or the Channel.Create application permission). */
async function graphToken(tenantId) {
  const body = new URLSearchParams({
    client_id: process.env.MICROSOFT_APP_ID,
    client_secret: process.env.MICROSOFT_APP_PASSWORD,
    scope: 'https://graph.microsoft.com/.default',
    grant_type: 'client_credentials',
  });
  const r = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, { method: 'POST', body });
  if (!r.ok) throw new Error(`Graph token failed: ${r.status} ${await r.text()}`);
  return (await r.json()).access_token;
}

async function graph(token, method, url, json) {
  const r = await fetch(`https://graph.microsoft.com/v1.0${url}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: json ? JSON.stringify(json) : undefined,
  });
  if (!r.ok) throw new Error(`Graph ${method} ${url} failed: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

export function createTeamsBot({ store }) {
  const auth = new ConfigurationBotFrameworkAuthentication({
    MicrosoftAppId: process.env.MICROSOFT_APP_ID,
    MicrosoftAppPassword: process.env.MICROSOFT_APP_PASSWORD,
    MicrosoftAppType: process.env.MICROSOFT_APP_TYPE || 'MultiTenant',
    MicrosoftAppTenantId: process.env.MICROSOFT_APP_TENANT_ID,
  });
  const adapter = new CloudAdapter(auth);
  adapter.onTurnError = async (context, error) => {
    console.error('[teams] turn error', error);
    await context.sendActivity('⚠️ gaic.now hit an error. Please try again.');
  };

  // One gaic.now office per Microsoft 365 tenant: personal chat and the governance team share it.
  const tenantOf = (ctx) => ctx.activity.channelData?.tenant?.id || ctx.activity.conversation?.tenantId || 'unknown';
  const orgIdFor = (ctx) => `teams_${tenantOf(ctx)}`;
  const userOf = (ctx) => ctx.activity.from?.aadObjectId || ctx.activity.from?.id;

  const loadOrg = (ctx) => {
    const id = orgIdFor(ctx);
    let org = store.getOrg(id);
    if (!org) {
      const cd = ctx.activity.channelData || {};
      org = newOrg({ id, platform: 'teams', name: cd.team?.name || 'Microsoft Teams', installerUserId: userOf(ctx) });
      org.teams = { tenantId: tenantOf(ctx), serviceUrl: ctx.activity.serviceUrl, refs: {} };
      org.setup = { status: 'pending', installer: userOf(ctx), startedAt: new Date().toISOString() };
      org.settings.plan = 'free'; // upgrade from chat: Start Pro trial
    }
    org.teams ||= { tenantId: tenantOf(ctx), refs: {} };
    org.teams.serviceUrl = ctx.activity.serviceUrl;
    org.people ||= {};
    if (ctx.activity.from?.name && userOf(ctx)) org.people[userOf(ctx)] = ctx.activity.from.name;
    return org;
  };

  const card = (org, res) => ({ attachments: [CardFactory.adaptiveCard(toAdaptiveCard(res, { names: org.people, org: org.name }))], summary: res.text });

  /** Send a card into one of the governance channels (by channel id) using the team's stored reference. */
  async function postToChannel(org, channelId, activity) {
    const base = org.teams?.refs?.team;
    if (!base || !channelId) return;
    const ref = { ...base, conversation: { ...base.conversation, id: channelId } };
    await adapter.continueConversationAsync(APP_ID(), ref, async (c) => { await c.sendActivity(activity); });
  }

  /** Proactive 1:1 message to a user by AAD object id. */
  async function dmUser(org, aadId, activity) {
    const params = {
      isGroup: false,
      bot: { id: `28:${APP_ID()}` },
      members: [{ id: aadId, aadObjectId: aadId }],
      tenantId: org.teams.tenantId,
      channelData: { tenant: { id: org.teams.tenantId } },
    };
    await adapter.createConversationAsync(APP_ID(), 'msteams', org.teams.serviceUrl, null, params, async (c) => { await c.sendActivity(activity); });
  }

  /** Create the three governance channels in the team via Graph and post a welcome in each. */
  async function provisionTeams(org, channels = GOVERNANCE_CHANNELS) {
    const groupId = org.teams?.aadGroupId;
    if (!groupId) throw new Error('gaic.now has not been added to a team yet');
    const token = await graphToken(org.teams.tenantId);
    const existing = await graph(token, 'GET', `/teams/${groupId}/channels`);
    for (const ch of channels) {
      if (org.channels[ch.key]) continue;
      let channel = existing.value.find((c) => c.displayName === ch.displayName);
      // Standard channels: Teams bots cannot post into private channels, so access follows team membership.
      channel ||= await graph(token, 'POST', `/teams/${groupId}/channels`, { displayName: ch.displayName, description: ch.purpose.replace(/`/g, ''), membershipType: 'standard' });
      org.channels[ch.key] = channel.id;
      await postToChannel(org, channel.id, card(org, welcomeResponse(ch)));
    }
    store.saveOrg(org);
  }

  /** Execute side effects a core command returned. `ctx` is the current turn (may be personal chat). */
  async function runEffects(ctx, org, effects = []) {
    for (const fx of effects) {
      try {
        if (fx.type === 'provision') await provisionTeams(org, fx.channels);
        else if (fx.type === 'post') await postToChannel(org, org.channels[fx.channel], card(org, fx.response));
        else if (fx.type === 'dm') await dmUser(org, fx.user, card(org, fx.response));
        // 'invite': governance channels are standard channels, so team members already have them.
        // People outside the team get their welcome card by DM with a link instead.
      } catch (e) {
        console.error(`[teams] effect ${fx.type} failed`, e.message);
        if (fx.type === 'provision' && ctx) {
          await ctx.sendActivity(card(org, { text: 'Channels not created', blocks: [
            { type: 'section', text: '⚠️ **I could not create the gaic.now channels yet.** Add gaic.now to the team you want to use, or ask IT to allow channel creation for gaic.now. Everything else already works here.' },
            { type: 'actions', buttons: [{ label: '🔁 Try again', command: 'setup finish', style: 'primary' }] },
          ] }));
        }
      }
    }
  }

  async function sendForm(ctx, org, form) {
    await ctx.sendActivity({ attachments: [CardFactory.adaptiveCard(formCard(form))] });
  }

  async function execute(ctx, text) {
    const org = loadOrg(ctx);
    const res = await runCommand(text, { org, userId: userOf(ctx), store, publishReport: async (html) => saveReport(html), publishFile: async (bytes, name) => saveFile(bytes, name) });
    store.saveOrg(org);
    if (res.form) {
      await sendForm(ctx, org, res.form);
      return;
    }
    await ctx.sendActivity(card(org, res));
    await runEffects(ctx, org, res.effects);
    store.saveOrg(org);
    // Mirror reports into the GAIC Reports channel for the compliance team.
    if (res.file && org.channels.reports && ctx.activity.conversation.id !== org.channels.reports) {
      await postToChannel(org, org.channels.reports, card(org, res)).catch((e) => console.error('[teams] mirror report failed', e.message));
    }
  }

  async function handleForm(ctx, formId, answers, meta) {
    const org = loadOrg(ctx);
    const res = await submitForm(formId, answers, { org, userId: userOf(ctx), store, meta: meta || {}, publishReport: async (html) => saveReport(html), publishFile: async (bytes, name) => saveFile(bytes, name) });
    store.saveOrg(org);
    if (res.errors) {
      await ctx.sendActivity(card(org, { text: 'Please fix', blocks: [{ type: 'section', text: `⚠️ Please fix: ${Object.entries(res.errors).map(([k, v]) => `${k}: ${v}`).join('; ')}` }] }));
      return;
    }
    const activity = res.next ? { attachments: [CardFactory.adaptiveCard(formCard(res.next))] } : card(org, res);
    // Replace the submitted form card in place, so a wizard reads as one card that moves forward.
    const replyTo = ctx.activity.replyToId;
    if (replyTo) {
      try { await ctx.updateActivity({ ...activity, type: 'message', id: replyTo }); } catch { await ctx.sendActivity(activity); }
    } else await ctx.sendActivity(activity);
    if (!res.next) await runEffects(ctx, org, res.effects);
    store.saveOrg(org);
  }

  class GaicBot extends TeamsActivityHandler {
    constructor() {
      super();

      this.onMessage(async (ctx, next) => {
        const value = ctx.activity.value;
        if (value?.gaicForm) await handleForm(ctx, value.gaicForm, answersFromCard(value), value.meta);
        else if (value?.gaicIntake) await handleForm(ctx, 'intake', answersFromCard(value));
        else if (value?.gaicEvidence) await handleForm(ctx, 'evidence', { ...answersFromCard(value), scope: value.scope }, { scope: value.scope });
        else if (value?.gaicCmd) await execute(ctx, value.gaicCmd);
        else {
          const text = TurnContext.removeRecipientMention(ctx.activity) || ctx.activity.text || '';
          await execute(ctx, text.trim());
        }
        await next();
      });

      // Installed in a team or in personal chat: remember where, then hand the installer the setup card.
      this.onInstallationUpdateAdd(async (ctx, next) => {
        const org = loadOrg(ctx);
        const cd = ctx.activity.channelData || {};
        if (cd.team?.id) {
          try {
            const details = await TeamsInfo.getTeamDetails(ctx);
            org.teams.aadGroupId = details.aadGroupId;
            org.teams.teamName = details.name;
          } catch (e) { console.error('[teams] team details failed', e.message); }
          org.teams.refs.team = TurnContext.getConversationReference(ctx.activity);
          if (org.name === 'Microsoft Teams' && cd.team?.name) org.name = cd.team.name;
        }
        audit(org, userOf(ctx), 'install', { platform: 'teams', scope: cd.team?.id ? 'team' : 'personal' });
        store.saveOrg(org);
        const userId = userOf(ctx);
        const start = org.setup?.status === 'done' ? await runCommand('home', { org, userId, store }) : setupStartCard(org);
        if (cd.team?.id && org.setup?.status !== 'done') {
          await ctx.sendActivity(card(org, { text: 'gaic.now was added to this team', blocks: [
            { type: 'section', text: `🛡️ **gaic.now was added to this team.** ${org.people[userId] ? `**${org.people[userId]}**` : 'The person who added it'} is finishing setup in a personal chat with gaic.now. The governance channels appear here when setup is done.` },
          ] }));
          await dmUser(org, userId, card(org, start)).catch(() => ctx.sendActivity(card(org, start)));
        } else {
          await ctx.sendActivity(card(org, start));
        }
        await next();
      });
    }
  }

  const bot = new GaicBot();

  async function postCard(org, channelKey, res) {
    await postToChannel(org, org.channels[channelKey] || org.channels.governance, card(org, res));
  }
  const postAlert = (org, alert) => {
    const rk = alert.regulation && `alerts-${regionOfRegulation(alert.regulation)}`;
    return postCard(org, rk && org.channels[rk] ? rk : 'alerts', alertCard(org, alert));
  };

  const handler = (req, res) => adapter.process(req, res, (ctx) => bot.run(ctx));
  return { adapter, bot, handler, postAlert, postCard, intakeCard, evidenceCard };
}
