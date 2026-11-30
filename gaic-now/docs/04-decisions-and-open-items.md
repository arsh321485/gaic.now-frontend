# 04 · Product decisions and open items

## Decisions made (27 Nov 2026, by the product owner)

| Topic | Decision |
| --- | --- |
| Name and brand | **gaic.now – Get AI Compliant Now**, always written lowercase "gaic.now" (renamed from "AIGO – AI Governance Office"). See `brand-guidelines.md` |
| Where it runs | Only inside Slack, Microsoft Teams and Google Chat. No separate portal. The web is used only for sign-up and read-only report links |
| UX | No learning curve: buttons and short forms with defaults. Typed commands exist for power users but never appear in onboarding, cards or marketing |
| Sign-up | Per-country landing pages with a collapsible world map at the top; regulation library in the top menu; **Sign up** menu at the top right with Add to Slack / Microsoft Teams / Google Chat |
| Headline feature | An on-demand compliance-level report for the compliance team and anyone with access |
| Plans | **Free** gives only an AI governance policy, built on the product owner's reference policy template (all 13 sections and Annexes A–C), tailored to the chosen sector and regions (29 Nov 2026). **Pro** has everything else, with a 14-day trial. No price set yet |
| ISO/IEC 42001 | Every regulatory requirement is mapped to ISO/IEC 42001 so customers can work towards certification; readiness score and Statement of Applicability are built in |
| Multi-region | Customers can operate in several regions at once: a lead per region, alerts channel per region, report per region |
| Data flows | A data-flow diagram for every flow (in the product and on `dataflows.html`) |
| Branding of sources | Do not use any law firm's branding on gaic.now materials |
| Cards | Information that needs no input is sent as a branded image; cards keep only buttons and forms (29 Nov 2026) |
| Platforms | Google Chat (Google Workspace) added as the third platform; Slack, Microsoft Teams and Google Workspace logos shown on the website |

## Open questions for the product owner

- [ ] Pro pricing, billing provider and what happens when a trial ends
- [ ] Should the free plan also limit the number of AI systems or regions?
- [ ] Teams: Teams Store listing or a sideloaded package for the pilot?
- [ ] Who signs off the region starter checklists and the regulation library (legal review)?
- [ ] Is Arabic card text needed for the Saudi and UAE launch?
- [ ] Can viewers self-join the reports channel, or only by admin invite?
- [ ] Data residency: do EU or Saudi customers need their data kept in-region?
- [ ] Domain, support email and legal entity for the store listings

## Known limitations in the MVP

- JSON-file storage and an in-process scheduler (doc 03).
- Teams and Google Chat cannot carry the website's region choice through their install, so their setup
  wizard asks for regions again.
- Teams governance channels are standard channels (bots cannot post into private channels).
- Google Chat space creation needs one-time Workspace admin approval of the `chat.app.*` scopes.
- Native cards cannot show the gaic.now colour highlight, but the contextual images do, so most
  messages now carry the full brand. Buttons and forms remain plain.
- Not built: billing, SSO for report links, evidence file uploads, Jira/ServiceNow sync, translations,
  scheduled monthly reports, an AI-assisted classifier for free-text system descriptions.

## Requirements history

`docs/requirements/sign-up-onboarding-cards-requirements.md` is the original requirements analysis
(written before the rename and before Google Chat, the free plan, ISO alignment and multi-region were
added). Where it differs from this page or the code, this page and the code are current.
