# gaic.now – developer handover

**gaic.now – Get AI Compliant Now** is an AI regulatory compliance app. It runs entirely inside
**Slack**, **Microsoft Teams** and **Google Chat**: people press buttons and fill short forms in chat,
and there is no separate portal. The website is used only for sign-up (per-country landing pages
with a world map) and for read-only report links.

This package is a working MVP. The engine, the cards, the setup wizard, the three chat adapters,
the website and a clickable prototype are built and tested. Production work still to do: a real
database, hosted infrastructure, platform app registrations, store listings, legal review of the
regulation content, and billing (see [docs/04-decisions-and-open-items.md](docs/04-decisions-and-open-items.md)).

## What is in this zip

| Path | What it is |
| --- | --- |
| `HANDOVER.md` | This file: start here |
| `README.md` | Product and code overview, with the commands |
| `docs/01-integration-guide.md` | Step-by-step setup of Slack, Teams and Google Chat, and how to add a platform |
| `docs/02-architecture-and-data.md` | Modules, request flow, HTTP routes, environment variables, data model, response and form models |
| `docs/03-production-readiness.md` | Hosting, database, security, privacy, monitoring, store listings, launch checklist |
| `docs/05-contextual-images.md` | Information as an image, input as a card: how images are built, served and rendered |
| `docs/04-decisions-and-open-items.md` | Product decisions made so far and the open questions |
| `docs/brand-guidelines.md` | Logo, colours and the "gaic.now" highlight rule |
| `docs/requirements/` | Requirements analysis for sign-up, onboarding and cards |
| `src/` | Application code (Node 22, ES modules) |
| `public/` | Website templates and the built pages (landing, welcome, card gallery, data flows, prototype), plus `public/brand/` logos |
| `manifests/` | Slack app manifest, Teams app manifest, Google Chat app setup, app icons |
| `scripts/` | Build scripts for the website, gallery, prototype, brand assets, demo and samples |
| `samples/` | Generated example outputs: compliance report, AI policy, ISO 42001 readiness and Statement of Applicability, one card and one form rendered for each platform |
| `test/` | `node:test` suite (35 tests) |
| `.env.example` | Every environment variable, with notes |

`node_modules/` and `data/` are not included. Run `npm install` first.

## Quick start (about 5 minutes)

```bash
npm install
npm test               # 35 tests, all should pass
npm run build          # rebuilds public/index.html, cards.html, dataflows.html, prototype.html
npm run samples        # regenerates samples/
npm run demo           # prints a sample compliance report
cp .env.example .env   # add the credentials of the platforms you want to run
npm start              # http://localhost:3978
```

Open these without any credentials:
- `public/index.html`: the website. The **Sign up** menu at the top right opens the sign-up sheet.
  Without the `gaic-live` meta tag (the server adds it) the sheet continues into the prototype.
- `public/prototype.html`: the clickable prototype. It runs the real engine in the browser.
- `public/cards.html`: every card and form, for every region, in Slack, Teams and Google Chat styles.
- `public/dataflows.html`: the 10 data-flow diagrams (what data moves, what is stored, what never is).

## How it fits together

```
Website (sign-up sheet)  ->  /slack|teams|gchat/install  (signed 15-min cookie with region, regions, plan)
                         ->  platform consent / Marketplace install
Chat event  ->  platform adapter (src/slack | src/teams | src/gchat)
            ->  runCommand() in src/core/commands.js  (platform-neutral)
            ->  neutral response {text, blocks, form, effects, file}
            ->  adapter renders cards and runs effects (create channels/spaces, invite, post, DM)
Store (src/core/store.js, JSON files today)  <-  one org record per workspace / tenant / Google domain
```

Every feature is written once in `src/core` and rendered by each adapter. To change what a card
says, edit `src/core/cards.js` or `src/core/onboarding.js`; to change how a platform shows it, edit
that platform's `render.js`.

## Status by area

| Area | Status | Notes |
| --- | --- | --- |
| Core engine (applicability, scoring, gaps, ISO 42001 mapping, multi-region) | Done, unit-tested | Regulation content needs legal review |
| Regulation library: 20 regimes, 13 regional landing pages | Done | Encoded from public sources as of 27 Nov 2026 |
| Cards, forms, setup wizard, roles and access requests | Done, unit-tested | |
| Free plan (AI policy) and Pro trial | Done | No billing or payment provider yet |
| Slack adapter | Done | Test with a real workspace before launch |
| Teams adapter | Done, renderers unit-tested | Needs a real tenant for end-to-end testing |
| Google Chat adapter | Done, renderers and token check unit-tested | Needs a Google Cloud project and Workspace admin approval for spaces |
| Website, welcome pages, card gallery, data flows, prototype | Done | Static pages built from templates |
| Storage | MVP only (JSON files) | Replace with a database (see doc 03) |
| Scheduler (deadline alerts, weekly digest) | MVP only (in-process timer) | Move to a job queue or cron |
| Billing, SSO for report links, evidence uploads, translations | Not started | Out of scope for this release |

## Integration checklist for the development team

1. Read `docs/02-architecture-and-data.md`, then run the tests and the prototype.
2. Pick the hosting and database (doc 03). Implement the store interface (`getOrg`, `saveOrg`,
   `listOrgs`) on the database and move platform tokens into a secret store.
3. Register the apps: Slack (`manifests/slack-manifest.yml`), Teams (`manifests/teams-manifest.json`
   and `manifests/icons/`), Google Chat (`manifests/google-chat-app.md`). Set `PUBLIC_URL` and the
   credentials in `.env`.
4. Install Chromium and emoji fonts for the contextual images (doc 05), or set `GAIC_IMAGES=off` at first.
5. Deploy behind HTTPS, check `/healthz`, then install into a test workspace on each platform and
   go through the flow: sign-up, setup wizard, register a system, record evidence, report.
6. Move the alert sweep to a scheduled job, add monitoring and logging.
7. Before launch: legal review of the library, privacy policy and terms, store listings and
   vendor brand approvals (Slack, Microsoft, Google), and billing for Pro.

## Links

- Website (preview build): https://claude.ai/artifact/LHz5tT2zZFznbEzeoEZXZP
- Requirements analysis (live document): https://claude.ai/artifact/KsCKkWKt56ZTHVP9oYKYKX

gaic.now is not legal advice. All third-party names and logos are trademarks of their owners.
