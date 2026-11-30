# gaic.now – Get AI Compliant Now

> Developers: start with [HANDOVER.md](HANDOVER.md).

AI regulatory compliance that runs entirely inside **Slack**, **Microsoft Teams** and **Google Chat** (Google Workspace).

1. **Sign up on the website.** The Get started sheet asks three things: Slack, Teams or Google Chat, a plain-words permissions check, and operating regions plus terms. Then it hands off to the platform's own approval screen.
2. **Setup wizard in chat.** The installer gets a setup card by DM. It has four prefilled forms (organisation, rules, people and roles, alerts), a summary, then **Finish setup**.
3. **Finish setup** creates `gaic-governance`, `gaic-alerts` and `gaic-reports` (spaces in Google Chat), invites people by role, posts a region briefing and sends everyone a role-specific welcome card.
4. **Owners register AI systems** with a form. gaic.now maps each system to every applicable law and risk tier. High-risk systems go to the compliance team for **Approve / Request changes**.
5. **Evidence** is recorded from **My tasks** or the starter checklist, against a unified control catalogue.
6. Anyone with access presses **📊 Compliance report** for the score by regulation, domain and system. It comes as a chat card and a full HTML report.
7. **Alerts and a weekly digest** arrive as cards with buttons.

## Country landing pages

The landing page is a set of country pages: Saudi Arabia, UAE, EU, UK, US, Canada, Brazil, China, Singapore, India, Japan, South Korea, plus a Global page. Visitors can switch with a clickable world map or the country button in the nav.
- **Detection order:** the `#sa`-style link, then the country from the CDN geo header (Cloudflare `CF-IPCountry`, Vercel, CloudFront, App Engine, Fastly; the server injects it as `<meta name="gaic-country">`), then the visitor's last choice, then browser time zone, then non-English browser language, falling back to Global.
- Each page's laws, dates and obligations come from the regulation library. `npm run build:landing` regenerates `public/index.html` from `public/landing.template.html`, and inlines a Natural Earth 1:110m map projected with d3-geo.
- The Add to Slack / Teams / Google Chat options (Sign up menu, top right) carry `?region=xx`. The server remembers that in a cookie, and Slack installs start with `settings.homeRegion`, which `gaic help` shows.
- Countries and their regulations are defined in `src/core/regions.js`.

## Sign-up and onboarding

| Step | Where | What happens |
|---|---|---|
| Get started sheet | Landing page | Platform, permissions in plain words, region chips (prefilled from the detected country), optional email, terms |
| Hand-off | `/slack/install?region=sa&regions=sa,ae`, `/teams/install?…` or `/gchat/install?…` | Choices kept in a signed, HTTP-only cookie for 15 minutes (`src/web/signup.js`) |
| Approval | Slack / Teams / Google Workspace | The platform's own consent screen (Marketplace install for Google Chat) |
| Welcome page | `/welcome?platform=…&state=…` | `installed`, `teams`, `back`, `pending` (copyable request for IT), `cancelled`, `error` |
| Setup wizard | DM with gaic.now | `src/core/onboarding.js`: 4 forms with defaults, summary with Edit per step, Finish setup, or **Use defaults and finish** |
| Finish | Chat | Channels (private or public), role-based invites, region briefing, welcome DMs, admin control panel |

The installer is admin. People picked in the wizard become compliance, contributor (AI system owner) or viewer. Everyone else gets the default role. A button that needs a higher role shows a **Request access** card, which notifies admins. Admins grant access with one button.

## Cards (admins and users, per region)

**Information as an image, input as a card.** Anything that needs no input (scores, reports, briefings, alerts, digests, lists) is sent as a branded image rendered by gaic.now; only buttons and forms stay as native cards. See `docs/05-contextual-images.md`.

Cards are neutral responses in `src/core/cards.js`. They render to Slack Block Kit (`src/slack/render.js`), Adaptive Cards (`src/teams/render.js`) and Google Chat cardsV2 (`src/gchat/render.js`). Forms are neutral specs, `{id, title, intro, questions[{type, default}]}`. They render as Slack modals, inline Teams cards or inline Google Chat cards and support text, select, multiselect, checkbox and people pickers (`users_select` / Teams people search).

- **Free plan:** setup card, 2 wizard steps, free home, AI policy, upgrade prompt
- **Admins and compliance:** setup card, 4 wizard steps, setup summary, control panel, people and roles, region briefing, starter checklist, review request, weekly digest, access request, ISO 42001 readiness, region reports
- **Everyone else:** role welcome (compliance, contributor, viewer), home, intake form, assessment result, my tasks, evidence form, review outcome, deadline alert, viewer home, request access

Region packs (`src/core/region-packs.js`) control what changes per region: laws tracked, a starter checklist mapped to unified controls, intake defaults and tone notes (draft, voluntary, proposed). Slack App Home shows the role-aware home. `npm run build:cards` writes `public/cards.html`, a gallery of every card for every region in Slack, Teams and Google Chat styles.

## Plans

`org.settings.plan` is `free` or `pro` (missing means `pro`, for tests and demos). The sign-up sheet passes `plan` through the signed hand-off cookie; Slack, Teams and Google Chat installs default to `free`.

- **Free:** setup (2 steps), a complete AI governance policy (`src/core/policy.js`: document control, purpose, scope, definitions, principles, governance and RACI, four risk tiers, ten-step lifecycle, acceptable use of generative AI, data protection and cybersecurity, third-party AI, business- and region-specific requirements, oversight and incidents, plus Annex A use-case register, Annex B approved tools and Annex C legal references; tailored to sector, size, headquarters and regions, each section tagged with its ISO/IEC 42001 clauses). Every section can be edited from a form in chat (Edit a section), and the policy downloads as Word (`src/core/docx.js`, dependency-free), people and roles, and upgrade. Every other button returns the upgrade card.
- **Pro:** everything. An admin presses **Start Pro trial** in chat for 14 days; the trial then continues setup at step 3 (people) to create the channels.

## ISO/IEC 42001 alignment

`src/core/iso42001.js` maps every unified control (including the management-system controls MS-01 to MS-04) to ISO/IEC 42001 clauses 4 to 10 and Annex A (A.2 to A.10), and every ISO item to at least one control. Because each law's obligations already map to the same controls, evidence recorded for any law counts towards certification. The **ISO 42001 readiness** button shows a score by clause and the next controls, and publishes a Statement of Applicability. ISO 42001 is tracked by default for every org.

## Multi-region operation

Pick several regions at sign-up or in setup step 1. With more than one region, setup step 3 offers a compliance lead per region (given the compliance role and sent the region's review requests), and step 4 offers an alerts channel per region (`gaic-alerts-<region>`), where that region's deadline alerts are routed. **Region reports** scores each region only against its own laws; `report region <key>` produces that region's full report; the organisation report adds a by-region breakdown.

## Data flows

`src/core/dataflows.js` defines a data-flow diagram for each flow (sign-up and install, setup, register, evidence, review, report, alerts and digest, free AI policy, ISO readiness, people and access): actors, external systems, gaic.now processes, data stores and numbered data movements, plus what is stored and what never is. `npm run build:cards` also writes `public/dataflows.html`, and each card in the gallery links to its flow.

## Clickable prototype

`npm run build:prototype` bundles the real core with esbuild (`src/prototype/sim.js`, with small browser shims for `node:fs`, `node:path` and `node:crypto`) into `public/prototype.html`. It walks through sign-up (platform, plan, regions), a simulated consent screen and a simulated Slack, Teams or Google Chat workspace: channels and direct messages appear as the engine's effects run, forms open as Slack modals or inline Teams / Google Chat cards, and a side panel shows the data flow of the last action. A persona switcher (admin, compliance, two AI owners, viewer, new joiner), a sample-team preset, a deadline alert and a weekly digest cover the rest. The website's sign-up sheet opens the prototype in preview mode.

## Regulation library (20 regimes)

| Region | Regime | Status |
|---|---|---|
| Saudi Arabia | SDAIA Responsible AI Policy | Draft (consultation, Nov 2026) |
| EU | AI Act (Reg. 2024/1689) | Phasing in |
| UK | Pro-innovation framework + UK GDPR ADM (DUAA 2025) | In force |
| US federal | EOs, FTC Act §5, TAKE IT DOWN Act | In force |
| Colorado | AI Act SB 24-205 | In force from 30 Jun 2026 |
| California | SB 53, AB 2013, SB 942, SB 243, CCPA ADMT | Phasing in |
| New York City | Local Law 144 | In force |
| Texas | TRAIGA (HB 149) | In force |
| Illinois | HB 3773 + AI Video Interview Act | In force |
| Utah | AI Policy Act | In force |
| China | GenAI Measures, algorithm, deep synthesis, labelling rules | In force |
| Singapore | Model AI Governance Frameworks, AI Verify, PDPC guidelines | Voluntary |
| Canada | Quebec Law 25, Ontario Bill 149, federal ADM directive, voluntary code | In force |
| India | AI Governance Guidelines, DPDP Act + Rules, IT Rules (SGI) | Phasing in |
| Japan | AI Promotion Act + AI Guidelines for Business | In force (soft law) |
| South Korea | AI Basic Act | In force 22 Jan 2026 |
| Brazil | PL 2338/2023 + LGPD Art. 20 | Proposed |
| UAE | UAE AI Charter + DIFC Regulation 10 | In force |
| Global | NIST AI RMF, ISO/IEC 42001 (opt-in) | Voluntary |

Each regime is a module in `src/core/regulations/`. It has a `classify(system)` function that returns a risk tier, plus obligations mapped to the 25 controls in `src/core/controls.js`. Obligations can depend on tier, role, flags, decision domains, public sector and effective date. **Review each entry against the primary text before production use.** Draft and proposed regimes are flagged, and the Saudi entry lists its open items (dates, penalties, incident reporting).

## Architecture

```
src/
  core/            platform-neutral (no dependencies)
    regulations/   the library (one file per region group) + validator
    controls.js    unified control catalogue
    assessment.js  intake questionnaire (drives both Slack modal and Teams card)
    engine.js      applicability, scoring, gap analysis, org roll-up
    report.js      HTML + Markdown compliance report
    alerts.js      deadline / library-change alerts
    commands.js    command router -> neutral response blocks
    provisioning.js governance channel definitions
    store.js       JSON-file store (swap for Postgres etc.)
  slack/           Bolt app: OAuth install, channel provisioning, /gaic, modal, buttons, App Home
  teams/           Bot Framework bot: install -> Graph channel creation, Adaptive Cards, proactive alerts
  gchat/           Google Chat app: signed events, cardsV2 cards and inline forms, space creation, alerts
  visuals/         contextual images: layouts (templates.js) and PNG rendering + /v/:id route (service.js)
  web/platform-logos.js  Slack / Teams / Google Workspace logos for the website
  web/reports.js   expiring report links
  web/signup.js    signed sign-up hand-off cookie
  server.js        one Express server for landing page, Slack, Teams and Google Chat
public/            landing page (+ sign-up sheet), welcome/approval pages, card gallery
manifests/         Slack app manifest, Teams app manifest, Google Chat app setup
docs/              developer handover docs (integration, architecture, production, decisions, brand, requirements)
samples/           generated example outputs and cards per platform (npm run samples)
test/              node:test suite
scripts/demo.js    seeds a demo org and writes data/demo-report.html
```

## Run

```bash
npm install
npm test          # 35 tests
npm run build     # rebuild the landing page, card gallery, data-flow page and prototype
npm run demo      # prints a sample report, writes data/demo-report.html
cp .env.example .env   # fill in Slack, Teams and/or Google Chat credentials
npm start         # http://localhost:3978
```

**Slack:** create the app from `manifests/slack-manifest.yml` and replace `gaic.now` with your `PUBLIC_URL`. "Add to Slack" points to `/slack/install`.

**Teams:** create an Azure Bot plus an Entra app registration (multi-tenant) and set the messaging endpoint to `/api/messages`. Fill in `manifests/teams-manifest.json` and add `color.png` and `outline.png` icons. Channel creation uses Microsoft Graph and needs the `Channel.Create.Group` RSC permission, or the `Channel.Create` application permission with admin consent.

**Google Chat:** follow `manifests/google-chat-app.md`: a Google Cloud project with the Chat API, a service account, the HTTP endpoint `/gchat/events`, and a Workspace Marketplace listing. Set `GCHAT_PROJECT_NUMBER`, `GCHAT_SERVICE_ACCOUNT` and `GCHAT_MARKETPLACE_URL`. Creating the three governance spaces uses app authentication (`chat.app.spaces.create`, `chat.app.memberships`), which a Workspace admin approves once. Until then gaic.now DMs the installer a ready-made request for their admin.

### Platform logos

`src/web/platform-logos.js` holds the Slack, Microsoft Teams, Google Workspace and Google Chat logos used on the website (from the `@iconify-json/logos` and `simple-icons` packages). They are the vendors' trademarks: use them only to say gaic.now works with those products, never altered, and check each vendor's brand rules (and marketplace listing rules) before launch.

## Buttons first, commands optional

Users never have to learn commands. Every step is reachable through buttons and forms:
- setup is four prefilled forms, and **Use defaults and finish** does it in one press
- every card ends in buttons: Register AI system, My tasks, Record evidence, Approve, Compliance report…
- forms are prefilled from the org's regions and settings, and people are picked from the directory
- an unknown typed message gets the home card back, not an error

The commands below still work for power users.

### Commands (same in Slack, Teams and Google Chat)

`help · register · system add · systems · assess <system> · evidence <system|org> <CONTROL> <status> [link] · gaps · report [system] · regs [region] · reg <id> · controls · deadlines [days] · role <user> <role>`

Also: `home · setup · people · briefing · checklist · tasks · digest · review <system> [approve|changes]`. Roles: viewer < contributor < compliance < admin. Recording organisation-wide evidence and reviewing systems need compliance. Setup and roles need admin.

## MVP limits / next steps

- JSON-file storage and in-process scheduler. Move to a database and a job queue for production.
- The Teams flow has unit-tested renderers but needs a real tenant for end-to-end testing. Teams governance channels are standard channels (bots can't post into private channels), so channel privacy applies to Slack. Teams can't carry the website's region choice through its install, so the Teams wizard asks for regions.
- Library content is encoded from public sources as of 27 Nov 2026 and needs legal review. The Saudi entry comes from commentary on the consultation draft, not from the SDAIA text itself.
- Possible additions: evidence file uploads, Jira/ServiceNow task sync, scheduled monthly reports, an LLM-assisted classifier for free-text system descriptions.

gaic.now is not legal advice.
