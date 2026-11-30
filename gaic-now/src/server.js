import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { JsonStore } from './core/store.js';
import { dueAlerts, markSent } from './core/alerts.js';
import { reportRoute } from './web/reports.js';
import { countryFromHeaders } from './core/regions.js';
import { signupMiddleware } from './web/signup.js';
import { weeklyDigest } from './core/cards.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.GAIC_DATA_DIR || './data';
const store = new JsonStore(dataDir);
const server = express();
const adapters = {};

// Remember the regions picked in the sign-up sheet, so the new workspace starts with them.
server.use(['/slack/install', '/teams/install', '/gchat/install'], signupMiddleware);

// Slack: Add-to-Slack OAuth (/slack/install, /slack/oauth_redirect) + events/commands (/slack/events)
if (process.env.SLACK_CLIENT_ID && process.env.SLACK_SIGNING_SECRET) {
  const { createSlackApp } = await import('./slack/app.js');
  const slack = createSlackApp({ store, dataDir });
  server.use(slack.receiver.router);
  adapters.slack = slack;
  console.log('🟩 Slack enabled');
}

// Microsoft Teams: Bot Framework endpoint
if (process.env.MICROSOFT_APP_ID) {
  const { createTeamsBot } = await import('./teams/bot.js');
  const teams = createTeamsBot({ store });
  server.post('/api/messages', express.json(), teams.handler);
  adapters.teams = teams;
  console.log('🟪 Teams enabled');
}

// Google Chat (Google Workspace): interaction events
if (process.env.GCHAT_SERVICE_ACCOUNT || process.env.GCHAT_PROJECT_NUMBER) {
  const { createGoogleChatApp } = await import('./gchat/app.js');
  const gchat = createGoogleChatApp({ store });
  server.post('/gchat/events', express.json(), gchat.handler);
  adapters.gchat = gchat;
  console.log('🟦 Google Chat enabled');
}

// Landing page + signup routing
server.get('/gchat/install', (_req, res) => {
  // The welcome page explains the Google step and opens the Workspace Marketplace listing.
  const listing = process.env.GCHAT_MARKETPLACE_URL || 'https://workspace.google.com/marketplace';
  res.redirect(`/welcome?platform=gchat&state=gchat&open=${encodeURIComponent(listing)}`);
});
server.get('/teams/install', (_req, res) => {
  const id = process.env.TEAMS_APP_ID || process.env.MICROSOFT_APP_ID;
  // The welcome page explains the Teams step and opens Teams' own install screen.
  const deep = id ? `https://teams.microsoft.com/l/app/${id}?source=gaic-landing` : 'https://teams.microsoft.com/';
  res.redirect(`/welcome?platform=teams&state=teams&open=${encodeURIComponent(deep)}`);
});
server.get('/reports/:token', reportRoute);
// Contextual images: read-only information is sent as a designed PNG (src/visuals)
if (process.env.GAIC_IMAGES !== 'off') {
  const { createVisualService } = await import('./visuals/service.js');
  const { setImagePublisher } = await import('./core/visuals.js');
  const visuals = createVisualService({ dir: path.join(dataDir, 'visuals') });
  setImagePublisher((visual, ctx) => visuals.register(visual, ctx));
  server.get('/v/:id', visuals.route);
}
server.get('/healthz', (_req, res) => res.json({ ok: true, slack: !!adapters.slack, teams: !!adapters.teams, gchat: !!adapters.gchat }));
// The landing page is shared with the static preview; mark it live so the install buttons go to Slack/Teams.
server.get(['/', '/index.html'], (req, res) => {
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  // Country from the CDN/host geo header (Cloudflare, Vercel, CloudFront, App Engine, Fastly) picks the country page.
  const country = countryFromHeaders(req.headers);
  const metas = ['<meta name="gaic-live" content="1">', country ? `<meta name="gaic-country" content="${country}">` : ''].join('\n');
  res.set('Vary', 'CF-IPCountry, X-Vercel-IP-Country, CloudFront-Viewer-Country');
  res.type('html').send(html.replace('<head>', `<head>\n${metas}`));
});
server.get(['/welcome', '/signup'], (req, res) => res.sendFile(path.join(__dirname, '../public/welcome.html')));
server.use(express.static(path.join(__dirname, '../public')));

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** Weekly digest on the chosen weekday, once per ISO week. */
async function sendDigest(org, adapter, now = new Date()) {
  const day = org.settings?.digestDay || 'mon';
  if (org.setup?.status !== 'done' || day === 'off' || DAY_KEYS[now.getUTCDay()] !== day || !adapter.postCard) return;
  const week = `${now.getUTCFullYear()}-${Math.floor((now - Date.UTC(now.getUTCFullYear(), 0, 1)) / 6048e5)}`;
  if (org.lastDigest?.week === week) return;
  const card = weeklyDigest(org, now);
  await adapter.postCard(org, 'governance', card);
  org.lastDigest = { week, score: Number(card.text.match(/(\d+)%/)?.[1]) || null, at: now.toISOString() };
}

/** Regulatory alert sweep (deadlines + library updates) -> #gaic-alerts, plus the weekly digest. */
async function sweepAlerts() {
  for (const org of store.listOrgs()) {
    const ad = adapters[org.platform];
    if (ad) await sendDigest(org, ad).catch((e) => console.error(`[digest] ${org.id}`, e.message));
    const alerts = dueAlerts(org);
    const adapter = adapters[org.platform];
    if (!alerts.length || !adapter) { markSent(org, []); store.saveOrg(org); continue; }
    for (const a of alerts) {
      try { await adapter.postAlert(org, a); } catch (e) { console.error(`[alerts] ${org.id}`, e.message); }
    }
    markSent(org, alerts);
    store.saveOrg(org);
  }
}
setInterval(sweepAlerts, Number(process.env.GAIC_ALERT_INTERVAL_MS || 6 * 3600 * 1000)).unref();

const port = Number(process.env.PORT || 3978);
server.listen(port, () => console.log(`🛡️  gaic.now listening on http://localhost:${port}`));
