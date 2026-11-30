# gaic.now as a Google Chat app

Google Chat apps are configured in the Google Cloud console rather than with a manifest file.
These are the settings gaic.now expects (see `src/gchat/app.js`).

## 1. Google Cloud project
- Create a project and enable the **Google Chat API** and the **Google Workspace Marketplace SDK**.
- Note the **project number**. Set it as `GCHAT_PROJECT_NUMBER`: incoming requests are checked
  against it (Google signs each request with a JWT whose audience is the project number).
- Create a **service account** and a JSON key. Put the JSON (or a file path to it) in
  `GCHAT_SERVICE_ACCOUNT`. gaic.now uses it to post cards, alerts and DMs.

## 2. Chat API → Configuration
| Setting | Value |
| --- | --- |
| App name | gaic.now |
| Avatar URL | `https://<PUBLIC_URL>/brand/gaic-mark.png` |
| Description | Get AI Compliant Now: AI compliance with buttons and forms |
| Interactive features | On |
| Functionality | Receive 1:1 messages, join spaces and group conversations |
| Connection settings | HTTP endpoint URL: `https://<PUBLIC_URL>/gchat/events` |
| Authentication audience | Project number |
| Visibility | Your domain while testing, then publish through the Marketplace |

Card buttons call the action `gaic_cmd` (parameter `cmd`). Form cards submit with `gaic_form`
(parameters `formId`, `meta`) and are updated in place.

## 3. Creating the governance spaces
Finish setup creates three spaces (gaic governance, gaic alerts, gaic reports) and adds the people
picked in the forms. This uses **app authentication** with these scopes, which a Google Workspace
admin approves once in the Admin console:

- `https://www.googleapis.com/auth/chat.app.spaces.create`
- `https://www.googleapis.com/auth/chat.app.spaces`
- `https://www.googleapis.com/auth/chat.app.memberships`

Everyday messages use `https://www.googleapis.com/auth/chat.bot`. If the admin has not approved the
app scopes yet, gaic.now sends the installer a DM with a ready-made request for their admin, and
everything else keeps working in the DM.

## 4. Workspace Marketplace listing
- Integrations: Google Chat app. Install type: admin install for the domain (recommended) or individual.
- Put the listing URL in `GCHAT_MARKETPLACE_URL`. The website's **Add to Google Chat** button goes
  to `/gchat/install`, which records the sign-up choices and then opens the listing.
- Marketplace review needs a privacy policy, terms, support URL and screenshots. Use the Google
  Workspace and Google Chat names and logos only as Google's brand rules allow.
