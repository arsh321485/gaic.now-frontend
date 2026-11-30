# 03 · Production readiness

The MVP runs as one Node process with JSON-file storage and an in-process timer. This is what has to
change, and what to check, before real customers use it.

## Hosting
- Any Node 20+ host behind HTTPS: a container platform (Cloud Run, Azure Container Apps, ECS/Fargate,
  Fly.io, Render) or Kubernetes. Teams is often easiest on Azure, Google Chat on Google Cloud, but any works.
- Put it behind a CDN or proxy that sets a country header (Cloudflare `CF-IPCountry`, Vercel,
  CloudFront, App Engine or Fastly). The landing page uses it to open the right country page.
- Run at least two instances once storage is external. The only in-memory state today is the
  Google Chat pending-form map in `src/gchat/app.js` (form specs per user); move it to the database or
  Redis, or carry the spec in the card's `meta` parameter.
- Serve `public/` from the same app or a CDN. Rebuild the pages with `npm run build` in CI.

## Contextual images
- Install Chromium (`playwright-core`) and `fonts-noto-color-emoji` in the image, or start with
  `GAIC_IMAGES=off`. Move `data/visuals` to object storage behind a CDN with the database. See doc 05.

## Database
- Replace `JsonStore` with a database (Postgres recommended). See "Store interface" in doc 02.
- Replace the Slack `fileInstallationStore` (`src/slack/app.js`) with a database installation store.
- Store Slack bot tokens, Teams conversation references and any Google credentials encrypted
  (KMS / Key Vault / Secret Manager), not inside the org JSON.
- Back up daily, keep point-in-time recovery, and define data residency per region if customers need it
  (EU and Saudi customers may ask where data is kept).

## Scheduled jobs
- Move `sweepAlerts` (deadline alerts and weekly digest, `src/server.js`) to a scheduled job
  (Cloud Scheduler, Azure Functions timer, a cron worker or a queue). It must run on one instance only.
  It is idempotent per alert key and per ISO week.

## Security
- Set `SIGNUP_SECRET` and `SLACK_STATE_SECRET` to long random values. The code has development fallbacks
  that must never be used in production.
- Request verification is in place: Slack signing secret (Bolt), Bot Framework auth (botbuilder), and
  the Google Chat JWT check (`verifyChatToken`, audience = project number). Keep `GCHAT_PROJECT_NUMBER`
  set in production so the check is enforced.
- Report links are unguessable tokens that expire after `GAIC_REPORT_TTL_DAYS`. Consider SSO-protected
  report links for larger customers (not built).
- Role checks run on the server for every command. Keep it that way for new features.
- Add rate limiting on the public routes, security headers (helmet), and dependency scanning in CI.
- Run a penetration test before launch, and a threat model of the install and report-link flows.

## Privacy
- Stored: org settings, user ids with roles, AI system records, evidence status, notes and links,
  the audit log. Not stored: message history, evidence files, names or emails from the directory.
  The data-flow page (`public/dataflows.html`) shows this per flow and is a good start for the
  privacy notice and records of processing.
- Needed before launch: privacy policy, terms, data processing agreement, sub-processor list, a
  retention policy (for example delete org data 30 days after uninstall) and an uninstall handler on
  each platform that triggers it.

## Monitoring
- Structured logs with org id and platform on every request; error tracking (Sentry or similar).
- Alerts on: failed channel or space creation, failed DMs, token errors (revoked installs), the
  alert job not running.
- `GET /healthz` for uptime checks.

## Store listings and approvals
| Platform | What is needed |
| --- | --- |
| Slack | App Directory submission (icon, screenshots, privacy policy, support URL, scope justification) |
| Microsoft Teams | Teams Store / Partner Center submission or org catalogue; publisher verification; RSC permissions justified |
| Google Chat | Workspace Marketplace listing and review; OAuth verification for the `chat.app.*` scopes; admin-install guidance |

Use each vendor's name and logo only as their brand guidelines allow (see `docs/brand-guidelines.md`).

## Content and legal
- The regulation library (`src/core/regulations/`) is encoded from public sources as of 27 Nov 2026.
  It needs legal review per region, and an owner and process for updates (each update triggers the
  library-change alert).
- The Saudi entry is based on commentary on the SDAIA consultation draft, not on the official text.
- Generated documents (report, policy, Statement of Applicability) say they are not legal advice. Keep that.

## Launch checklist
- [ ] Database and secret store in place; JSON store removed
- [ ] Alert job scheduled; single-runner guarantee
- [ ] Secrets set; development fallbacks unreachable
- [ ] Slack, Teams and Google Chat apps registered for production, with icons from `manifests/icons/`
- [ ] End-to-end test on each platform: install, setup, register, evidence, review, report, alert, uninstall
- [ ] Contextual images render in production (Chromium, fonts) and load in each platform
- [ ] Monitoring, logs and uptime checks
- [ ] Privacy policy, terms, DPA, retention and uninstall handling
- [ ] Legal review of the regulation library and region starter checklists
- [ ] Billing for the Pro plan (not built) and trial expiry handling
- [ ] Store listings approved; vendor brand approvals for logos on the website
