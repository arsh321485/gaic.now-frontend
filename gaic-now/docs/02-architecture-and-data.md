# 02 · Architecture, routes and data

## Modules

```
src/
  server.js                 Express server: website, sign-up hand-off, platform adapters, report links, alert sweep
  core/                     platform-neutral (no external dependencies)
    commands.js             runCommand(text, ctx): every button and typed command, plan gating, roles
    onboarding.js           setup wizard (forms, summary, finishSetup -> effects)
    cards.js                every card: home, control panel, people, briefing, checklist, review, digest, alerts, policy, ISO
    engine.js               applicability per law, risk tier, scoring, gaps, org roll-up
    regulations/            the regulation library (one file per region group) and its validator
    regions.js              the 13 country pages (headline, laws, flag, related regions)
    region-packs.js         per-region starter checklist, intake hints, tone notes
    controls.js             unified control catalogue (each law's obligations map to these)
    iso42001.js             controls -> ISO/IEC 42001 clauses 4-10 and Annex A; readiness score; Statement of Applicability
    policy.js               the free plan's AI governance policy (13 sections + Annexes A–C, following the reference template; each tagged with its ISO clause)
    report.js               compliance report (HTML + Markdown)
    alerts.js               deadline and library-change alerts
    assessment.js           intake questions for registering an AI system
    provisioning.js         governance channel definitions (name, display name, purpose)
    dataflows.js            the 10 data-flow diagram specs and the SVG renderer
    brand.js                gaic.now highlight CSS for generated HTML documents
    visuals.js              image-first split (imageFirst, present) and the visual spec builders
  visuals/                  templates.js (image layouts, pure) and service.js (PNG rendering, /v/:id route)
    store.js                JsonStore (files) and MemoryStore (tests); newOrg(), audit()
  slack/   app.js render.js Bolt app (OAuth, events, modals, App Home) and Block Kit renderer
  teams/   bot.js render.js Bot Framework bot, Graph channel creation, Adaptive Card renderer
  gchat/   app.js render.js Google Chat app (JWT check, cardsV2, spaces) and renderer
  web/                      reports.js (expiring report links), signup.js (signed hand-off cookie), platform-logos.js
  prototype/                sim.js + shims: browser simulator bundled into public/prototype.html
```

## Request flow

1. A chat event arrives at the adapter (`/slack/events`, `/api/messages`, `/gchat/events`).
2. The adapter loads the org (`store.getOrg(orgId)`; org ids are `slack_<teamId>`, `teams_<tenantId>` or `gchat_<domainId>`).
3. A button press carries a command string; a form submission carries `{formId, answers}`; a typed message is passed as text.
4. `runCommand(text, ctx)` (or the form handler) returns a **neutral response** and saves the org.
5. The adapter renders the response for its platform and runs its **effects**.

Role checks always run on the server in `commands.js`. Hiding a button is only a convenience.

## Neutral response

```js
{
  text: 'Fallback / notification text',
  blocks: [
    { type: 'header',  text: '📊 Compliance level: 61%' },
    { type: 'section', text: 'Markdown-ish **bold**, `code`, <@USERID> mentions', fields: ['**A**', '**B**'] },
    { type: 'facts',   items: [['Label', 'Value'], ...] },
    { type: 'divider' },
    { type: 'context', text: 'Small grey text' },
    { type: 'actions', buttons: [{ label: '📊 Report', command: 'report', style: 'primary' }, { label: 'Open', url: 'https://…' }] },
  ],
  form:    { ...neutral form },          // optional: open this form next
  effects: [ ...see below ],             // optional: side effects for the adapter
  file:    { name, content, mime },      // optional: HTML report / policy / SoA to attach or link
}
```

Effects (documented in `src/core/onboarding.js`):

| Effect | Meaning |
| --- | --- |
| `{ type: 'provision', privacy, channels }` | Create or reuse the governance channels (spaces in Google Chat) |
| `{ type: 'invite', channel, users }` | Add people to a governance channel |
| `{ type: 'post', channel, response }` | Post a card into a governance channel |
| `{ type: 'dm', user, response }` | Send a card to one person |

## Neutral form

```js
{ id: 'setup-org', title: 'gaic.now · Setup 1 of 4', intro: '…', submit: 'Next ➡️', meta: {…},
  questions: [
    { id: 'name', type: 'text' | 'textarea' | 'select' | 'multiselect' | 'checkbox' | 'user' | 'users',
      label: '…', required: true, default: '…', placeholder: '…', options: [{ label, value }] } ] }
```

Rendered as a Slack modal, an inline Teams Adaptive Card or an inline Google Chat card. Examples of
the same response and form on each platform are in `samples/cards/`.

## HTTP routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/`, `/index.html` | Landing page, with the live flag and the visitor's country injected |
| GET | `/welcome`, `/signup` | Post-install pages (`state` = installed, back, teams, gchat, pending, cancelled, error) |
| GET | `/slack/install` | Sign-up cookie, then Slack OAuth |
| GET | `/slack/oauth_redirect` | Slack OAuth callback: creates the org, DMs the setup card |
| POST | `/slack/events` | Slack events, interactivity and `/gaic` |
| GET | `/teams/install` | Sign-up cookie, then welcome page that opens the Teams app |
| POST | `/api/messages` | Bot Framework messages for Teams |
| GET | `/gchat/install` | Sign-up cookie, then welcome page that opens the Marketplace listing |
| POST | `/gchat/events` | Google Chat interaction events (JWT verified) |
| GET | `/reports/:token` | Read-only report link, or a file download such as the Word policy (expires after `GAIC_REPORT_TTL_DAYS`) |
| GET | `/v/:id.png` | Contextual image (expires after `GAIC_IMAGE_TTL_DAYS`, see doc 05) |
| GET | `/healthz` | `{ ok, slack, teams, gchat }` |
| GET | `/*` | Static files from `public/` |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | no (3978) | HTTP port |
| `PUBLIC_URL` | yes | Public base URL, used in report links and app registrations |
| `GAIC_DATA_DIR` | no (`./data`) | JSON store folder (until a database is added) |
| `SIGNUP_SECRET` | yes in production | Signs the sign-up cookie |
| `GAIC_REPORT_TTL_DAYS` | no (30) | Report link lifetime |
| `GAIC_ALERT_INTERVAL_MS` | no (6 h) | How often the alert and digest sweep runs |
| `GAIC_IMAGES` | no (on) | `off` sends text cards instead of contextual images |
| `GAIC_IMAGE_TTL_DAYS` | no (30) | Contextual image lifetime |
| `GAIC_CHROMIUM_PATH` | no | Chromium binary for rendering images, if not Playwright's own |
| `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_SIGNING_SECRET`, `SLACK_STATE_SECRET` | for Slack | Slack app credentials |
| `MICROSOFT_APP_ID`, `MICROSOFT_APP_PASSWORD`, `MICROSOFT_APP_TYPE`, `MICROSOFT_APP_TENANT_ID` | for Teams | Bot / Entra app credentials |
| `TEAMS_APP_ID` | for Teams | Teams app id for the install deep link |
| `GCHAT_PROJECT_NUMBER` | for Google Chat | Token audience check |
| `GCHAT_SERVICE_ACCOUNT` | for Google Chat | Service account JSON or a path to it |
| `GCHAT_MARKETPLACE_URL` | for Google Chat | Marketplace listing for the install button |

## Data model (one record per org)

```js
{
  id: 'slack_T123',                 // or 'teams_<tenantId>', 'gchat_<domainId>'
  platform: 'slack' | 'teams' | 'gchat',
  name: 'Northwind Group',
  createdAt, updatedAt,
  members: { U123: 'admin' | 'compliance' | 'contributor' | 'viewer' },
  channels: { governance, alerts, reports, 'alerts-eu', ... },   // platform channel / space ids
  settings: {
    plan: 'free' | 'pro', trialEnds,
    homeRegion: 'sa', regions: ['sa', 'ae'],
    frameworks: ['iso-42001', 'nist-ai-rmf'],
    alertDays: [30, 7, 1], digestDay: 'mon',
    regionLeads: { eu: 'U234' }, regionChannels: true,
    contactEmail, sector, size, ...
  },
  setup: { status: 'pending' | 'done', step, draft, editing, reviewed, installer, startedAt },
  systems: [ { id, name, description, owner, profile: { regions, role, domains, flags }, review: { status, by, note }, createdBy, createdAt } ],
  evidence: [ { id, scope: 'org' | systemId, controlId, status: 'implemented' | 'partial' | 'planned' | 'na', note, link, by, at } ],
  policy: { ... },                  // the generated AI policy (free plan)
  sentAlerts: [ 'alert keys already sent' ],
  lastDigest: { week, score, at },
  audit: [ { at, actor, action, detail } ],   // last 2,000 entries
  slack | teams | gchat: { ...platform ids and references }
}
```

Evidence stores links only, never files. Names and emails from the directory are not stored, only user ids.

## Store interface

`src/core/store.js` is synchronous today:

```js
getOrg(orgId) -> org | null
saveOrg(org)  -> org
listOrgs()    -> org[]
```

A database implementation will be asynchronous, so the call sites in the adapters, `commands.js`
and `server.js` need `await`. Suggested schema: an `orgs` table with the record as JSONB plus indexed
columns (`id`, `platform`, `plan`, `updated_at`), and separate `audit_log`, `evidence` and `systems`
tables once reporting across orgs is needed. Platform tokens belong in a secret store, not in the org record.

## Scoring in one paragraph

Each regulation in the library lists obligations with an applicability rule (regions, role, domains,
flags) and the unified controls that satisfy it. `engine.js` works out which obligations apply to each
system, takes the evidence status of their controls (implemented = 1, partial = 0.5, planned = 0.15,
missing = 0, na excluded) and rolls the result up per law, per system, per region and for the org.
The same controls map to ISO/IEC 42001 in `iso42001.js`, so evidence recorded once counts for every
law and for certification readiness.
