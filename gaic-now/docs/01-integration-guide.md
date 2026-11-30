# 01 · Integration guide

How to run gaic.now against real Slack, Microsoft Teams and Google Chat tenants. One Express server
(`src/server.js`) hosts the website and all three platforms. Each platform switches on only when its
credentials are set, and `GET /healthz` reports which ones are on.

## 0. Common setup

1. Node 20 or later (developed on Node 22). `npm install`, then `npm test`.
2. A public HTTPS URL for the server (for local work use a tunnel such as ngrok or Cloudflare Tunnel).
   Put it in `PUBLIC_URL`. It is used in report links and in the app registrations below.
3. `cp .env.example .env` and set at least:
   - `PUBLIC_URL`
   - `SIGNUP_SECRET`: a long random value that signs the sign-up cookie (there is a development
     fallback, which must not be used in production)
   - `GAIC_DATA_DIR`: where the JSON store writes (until it is replaced by a database)
4. `npm start`, then open `PUBLIC_URL/healthz`.

### The sign-up hand-off (all platforms)
The website's sign-up sheet sends the visitor to `/slack/install`, `/teams/install` or `/gchat/install`
with `region`, `regions`, `plan` and optionally `email`. `src/web/signup.js` stores these in a signed,
HTTP-only cookie for 15 minutes, then the platform's own install starts:

| Platform | What `/<platform>/install` does | How the choices reach the org |
| --- | --- | --- |
| Slack | Bolt's OAuth install (`/slack/install`, then `/slack/oauth_redirect`) | Read from the cookie at the OAuth callback, so the org starts with the regions and plan |
| Teams | Redirects to `/welcome?platform=teams&state=teams`, which opens the Teams app install link | Teams installs happen inside Teams, so the cookie can't be read. The setup wizard asks for regions |
| Google Chat | Redirects to `/welcome?platform=gchat&state=gchat`, which opens the Workspace Marketplace listing | Same as Teams: the wizard asks for regions |

The landing page served by the server carries `<meta name="gaic-live">`. Without it (static preview),
the sheet opens the prototype instead of a real install.

---

## 1. Slack

1. Go to https://api.slack.com/apps, choose **Create New App → From an app manifest**, and paste
   `manifests/slack-manifest.yml` after replacing `https://gaic.now` with your `PUBLIC_URL`.
2. Under **Basic Information**, upload `manifests/icons/slack-app-icon.png` and copy the client id,
   client secret and signing secret into `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` and
   `SLACK_SIGNING_SECRET`. Set `SLACK_STATE_SECRET` to a long random value.
3. Under **Manage Distribution**, turn on public distribution if other workspaces should install it.
4. Restart the server. These routes are now live:
   - `GET /slack/install`: starts OAuth (the website's sign-up sheet points here)
   - `GET /slack/oauth_redirect`: OAuth callback; creates the org, makes the installer admin, DMs the setup card
   - `POST /slack/events`: events, interactivity (buttons, modals) and the `/gaic` command
5. Test: open the website, choose **Sign up → Add to Slack**, approve, then finish the setup wizard in
   the DM. Finish setup creates `#gaic-governance`, `#gaic-alerts` and `#gaic-reports`.

Bot scopes (in the manifest): `commands`, `chat:write`, `chat:write.public`, `channels:manage`,
`channels:read`, `channels:join`, `groups:write`, `groups:read`, `files:write`, `users:read`,
`app_mentions:read`, `im:history`, `im:write`. gaic.now cannot read channel history beyond messages
sent to it.

Installations (bot tokens) are written by `fileInstallationStore` in `src/slack/app.js` to the data
folder. Replace it with a database-backed installation store with encrypted tokens for production.

## 2. Microsoft Teams

1. In Azure, create an **Azure Bot** resource with a **multi-tenant Entra ID app registration**.
   Copy the app id and a client secret into `MICROSOFT_APP_ID` and `MICROSOFT_APP_PASSWORD`.
   `MICROSOFT_APP_TYPE=MultiTenant`.
2. Set the bot's messaging endpoint to `PUBLIC_URL/api/messages` and turn on the Microsoft Teams channel.
3. Build the app package:
   - Fill in `manifests/teams-manifest.json`: replace `{{MICROSOFT_APP_ID}}` and the `gaic.now` domain.
   - Copy `manifests/icons/teams-color.png` to `color.png` (192×192) and
     `manifests/icons/teams-outline.png` to `outline.png` (32×32, white on transparent).
   - Zip `manifest.json`, `color.png` and `outline.png` together (files at the root of the zip).
4. Upload the package in Teams (Apps → Manage your apps → Upload) for a pilot, or submit it to the
   Teams Store / your organisation's app catalogue. Set `TEAMS_APP_ID` to the app's id so
   `/teams/install` deep-links to it.
5. Channel creation uses Microsoft Graph with the resource-specific consent permissions in the manifest
   (`Channel.Create.Group`, `ChannelMessage.Send.Group`, `TeamSettings.Read.Group`,
   `TeamMember.Read.Group`). If the tenant disables RSC, grant the `Channel.Create` application
   permission with admin consent instead.
6. Test: add the app to a team. The installer gets the setup card in a personal chat. Finish setup
   creates the three channels in that team.

Notes: Teams governance channels are standard channels, because bots cannot post into private
channels. Forms are inline Adaptive Cards that update in place.

## 3. Google Chat (Google Workspace)

Full settings are in `manifests/google-chat-app.md`. In short:

1. Create a Google Cloud project, enable the **Google Chat API** and the **Workspace Marketplace SDK**.
2. Put the project number in `GCHAT_PROJECT_NUMBER`. Incoming requests carry a Google-signed JWT whose
   audience is this number, and `verifyChatToken` in `src/gchat/app.js` checks it.
3. Create a service account and a JSON key. Put the JSON (or a path to the file) in `GCHAT_SERVICE_ACCOUNT`.
4. Chat API → Configuration: HTTP endpoint `PUBLIC_URL/gchat/events`, avatar
   `PUBLIC_URL/brand/gaic-mark.png` (or upload `manifests/icons/gchat-avatar.png`), interactive features on,
   1:1 messages and spaces on.
5. Creating the three governance spaces uses app authentication with
   `chat.app.spaces.create`, `chat.app.spaces` and `chat.app.memberships`. A Workspace admin approves
   these once. Until then gaic.now DMs the installer a ready-made request for their admin, and
   everything else keeps working in the DM.
6. Publish a Workspace Marketplace listing (icon `manifests/icons/marketplace-128.png`) and put its URL in
   `GCHAT_MARKETPLACE_URL`.
7. Test: install the app for your domain, open a DM with gaic.now, finish setup.

Events handled: `ADDED_TO_SPACE`, `MESSAGE` and `CARD_CLICKED`. Buttons call the action `gaic_cmd` with the
parameter `cmd`. Forms are inline cards that submit with `gaic_form` (`formId`, `meta`) and update in place.
The org id is `gchat_<domainId>`.

---

## 4. Adding another platform (for example Webex or Zoom Team Chat)

Everything platform-specific lives in one folder. A new adapter needs to:

1. **Receive events** and map them to `runCommand(text, ctx)` from `src/core/commands.js`, with
   `ctx = { org, userId, store, ... }`. A button press is just a command string (`btn.command`).
2. **Render** the neutral response (`{text, blocks}`) and neutral forms (see doc 02) to the platform's
   card format. Use `src/gchat/render.js` as the smallest example.
3. **Read form submissions** back into a plain `answers` object keyed by question id.
4. **Run effects** returned by the core: `provision` (create the governance channels), `invite`,
   `post` (send a card to a channel) and `dm` (send a card to a person).
5. Expose `postCard(org, channelKey, res)` and `postAlert(org, alert)` so the alert sweep and weekly
   digest in `src/server.js` can reach it, and register it in `adapters`.
6. Add the platform to the website (`public/landing.template.html`: Sign up menu, sign-up sheet,
   logo strip), the welcome page, the prototype and the gallery if it should be marketed.

## 5. Rebuilding the website and design pages

| Command | Writes |
| --- | --- |
| `npm run build:landing` | `public/index.html` from `public/landing.template.html` (world map, region data, platform logos) |
| `npm run build:cards` | `public/cards.html` (card gallery) and `public/dataflows.html` |
| `npm run build:prototype` | `public/prototype.html` (esbuild bundle of the real core) |
| `npm run build` | All of the above |
| `npm run samples` | `samples/` |
| `node scripts/brand-assets.js` | `public/brand/*.svg` logos |

Edit the `*.template.html` files, not the built pages.
