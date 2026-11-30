# GAIC.now sign-up, onboarding and chat cards: requirements analysis

Nov 27, 2026 · @Ashish Sharma

## Summary

An organisation goes from the landing page to a working AI governance office in Slack or Teams in under five minutes. After that, every admin and user task is a button or a short form in chat.

What gets built:

- **Sign-up on the landing page.** A Get started sheet: pick Slack or Teams, see in plain words what GAIC.now will be allowed to do, pick operating regions, accept terms, then go to the platform's own install screen.
- **Post-install pages.** Success, waiting-for-IT-approval (with a ready-to-send request), cancelled, and error.
- **Admin setup wizard in chat.** Four short forms: organisation, people and roles, alerts, confirm. On confirm GAIC.now creates the channels, invites people and sends each person a welcome card for their role.
- **Admin and user cards.** Each role gets its own home card, task cards, alerts, digests and review requests. Each card adapts to the organisation's regions.

Design principles:

1. **No portal.** Nothing needs a separate web login. The web is used only for sign-up and the read-only report link.
2. **No learning curve.** Every action is a button. Every input is a form with defaults. Typed commands still work for power users but never appear in onboarding or on cards.
3. **Region-aware from the first click.** The region detected on the landing page pre-fills the sign-up sheet, the wizard, the starter checklist and the wording on every card.
4. **Same cards on both platforms.** One neutral card model renders to Slack Block Kit and Teams Adaptive Cards, so admins and users see the same content wherever they work.
5. **Least privilege.** GAIC.now asks only for the permissions it uses, and explains each one before the platform's consent screen.

## Personas and permissions

Four roles, ranked so that each one can do everything the role below it can. The installer becomes the first admin. Everyone else starts as a contributor unless the admin picks otherwise in the wizard.

| Role | Who it is | What they see first | Typical tasks |
| --- | --- | --- | --- |
| Admin | Head of risk, CISO, legal ops lead, or whoever installs | Admin control panel | Run setup, assign roles, choose regions and frameworks, approve high-risk systems |
| Compliance | Compliance officer, DPO, internal audit | Compliance home with org score | Review evidence, approve or return systems, share reports, watch deadlines |
| Contributor | AI system owner, product or data science lead | My tasks card | Register systems, record evidence, answer review requests |
| Viewer | Executives, board members, auditors | Score summary and report button | Read reports and scores, ask for access |

| Action | Viewer | Contributor | Compliance | Admin |
| --- | --- | --- | --- | --- |
| See score and report | Yes | Yes | Yes | Yes |
| Browse regulation library and deadlines | Yes | Yes | Yes | Yes |
| Register an AI system | No | Yes | Yes | Yes |
| Record evidence on own systems | No | Yes | Yes | Yes |
| Record org-level evidence (policies, training) | No | No | Yes | Yes |
| Approve or return a high-risk system | No | No | Yes | Yes |
| Send region briefing and weekly digest | No | No | Yes | Yes |
| Change roles, regions, frameworks, alert settings | No | No | No | Yes |
| Re-run setup | No | No | No | Yes |

A viewer who presses a button they can't use gets a short card explaining why, with a Request access button that notifies admins. They never see an error.

## Sign-up journey

The visitor makes three choices on the web (platform, regions, terms) and approves once on the platform's own screen. Everything after that happens in chat.

1. **Landing page.** The region is detected (for example Saudi Arabia). Every Get started or Add to Slack/Teams button opens the sign-up sheet. None of them link out directly.
2. **Sign-up sheet, step 1: platform.** Two large tiles, Slack and Microsoft Teams, each with a one-line "what happens next".
3. **Step 2: permissions in plain words.** For example: "Create 3 channels", "Post cards and alerts", "Read who is in the channels so you can assign roles", and "Never reads your other messages". Shown before the platform's consent screen so nothing there is a surprise.
4. **Step 3: regions and terms.** Region chips are pre-selected from the detected region plus related ones (Saudi preselects Saudi Arabia and UAE). Optional work email for the setup receipt. A terms and privacy checkbox is required.
5. **Hand-off.** Slack goes to `/slack/install?region=sa&regions=sa,ae`. GAIC.now stores the choices in a short-lived cookie, then Slack shows its consent screen. Teams goes to `/teams/install`, which stores the same choices and opens the Teams app install deep link.
6. **Platform consent.** The user approves in Slack or in Teams.
7. **Install completes.** GAIC.now creates the org record with home region and operating regions, makes the installer admin, and sends the installer the setup card by direct message. The channels are created when setup finishes, so they get the privacy the admin chose.
8. **Welcome page.** Shows a four-step progress tracker (Signed up, Installed, Finish setup in chat, Channels created and team invited) and an Open Slack / Open Teams button.

Edge cases the journey must handle:

| Situation | What the user sees | What GAIC.now does |
| --- | --- | --- |
| Slack workspace requires admin approval | "Waiting for your Slack admin" page with a copyable request message | Nothing installed. The Slack admin approves, and the install finishes on the next visit |
| Teams tenant blocks custom apps | "Ask IT to allow GAIC.now" page, with the request message and the app's Teams Store or admin-centre link | Records the attempt and the regions, so setup resumes when the app is allowed |
| Teams installed in personal chat, not a team | Setup card asks which team to use, with an Add to a team button | Channels are created only after it is added to a team |
| User cancels on the consent screen | "No problem" page with Try again and a link to the permissions explanation | Nothing stored |
| Channel names already exist | Nothing extra | Joins and reuses them instead of failing |
| Channel creation not permitted (Teams Graph consent missing) | The setup card says which permission IT must grant, with a Retry button | Everything else works in the current chat in the meantime |
| Re-install by the same workspace | Welcome back page | Keeps existing systems, evidence and roles |
| Second person tries to install | Told who the admin is, with a Request admin access button | Notifies current admins |

## Admin setup wizard in chat

The admin finishes setup in four forms in about two minutes. Every field has a default, so pressing Next four times gives a working setup. It starts from a Start setup button on the DM card, and Resume setup reappears until it is done.

| Step | Fields | Defaults |
| --- | --- | --- |
| 1. Organisation | Organisation name; sector (financial services, healthcare, public sector, technology, retail, energy, telecoms, education, other); size (under 50, 50 to 249, 250 to 999, 1,000 or more); headquarters region; operating regions (multi-select) | Name from the workspace or team; regions from the landing page |
| 2. Rules to track | Region laws, which follow from the regions picked; optional frameworks (NIST AI RMF, ISO/IEC 42001) | Region laws on; ISO 42001 suggested when size is 250 or more |
| 3. People and roles | User pickers for compliance team, AI system owners and viewers; default role for everyone else | Installer is admin; default role contributor |
| 4. Alerts and channels | Deadline reminders (30, 7 and 1 days); weekly digest day; channels private or public; send welcome cards now (yes or no) | 30/7/1, Monday, private for governance and reports, welcome cards on |

The summary card lists every choice with an Edit button per step and a Finish setup button. When the admin presses Finish setup, GAIC.now:

- creates or reuses the three channels and sets their privacy
- invites the people picked in step 3 to the right channels (compliance to all three; owners to governance and alerts; viewers to reports)
- saves roles, regions, frameworks and alert settings, and writes each change to the audit log
- posts a region briefing card in the governance channel
- sends each invited person a welcome card for their role
- shows the admin their control panel with a starter checklist for their regions

On Slack the steps are modals, and the people pickers are multi-user selects. On Teams each step is an Adaptive Card in the personal chat, and the people pickers use the card's people search. Steps are saved as they go, so closing the form loses nothing.

## Card catalogue

There are 15 cards: 8 for admins and the compliance team, and 7 for every user. Each card is built once and rendered to Slack Block Kit and Teams Adaptive Cards. Its wording and starter items change with the organisation's regions.

Admin and compliance cards:

| Card | When it appears | What it shows | Buttons |
| --- | --- | --- | --- |
| Setup wizard | Right after install, by DM to the installer | Regions picked on the landing page, 4 steps, time to finish | Start setup |
| Setup summary | After step 4 | Every choice, grouped by step | Edit per step, Finish setup |
| Admin control panel | After setup; on the Home button; in Slack App Home | Org score and RAG, systems by tier, people by role, next deadline, setup checklist progress | Register system, People and roles, Region briefing, Compliance report, Settings |
| People and roles | Button on control panel | Members grouped by role | Change roles (form with user pickers), Invite people |
| Region briefing | Posted in governance channel after setup; on demand | Per region: laws tracked, status (in force, draft, voluntary), next key date, top 3 starter actions | Start checklist, Open library |
| Review request | A high-risk or prohibited system is registered; sent to compliance and admins | System, owner, tier per law, top gaps | Approve, Request changes (form with note), Open assessment |
| Weekly digest | Chosen weekday, in governance channel | Score change since last week, new and overdue gaps, deadlines in the next 30 days, systems awaiting review | Compliance report, Gaps |
| Access request | A user presses Request access | Who, what they asked for | Grant contributor, Grant compliance, Decline |

User cards:

| Card | When it appears | What it shows | Buttons |
| --- | --- | --- | --- |
| Role welcome | After setup, by DM to each invited person | What GAIC.now is in one line, their role, what they can do, their regions | Role-specific: contributor gets Register AI system; viewer gets Compliance report |
| Home | Home button; Slack App Home; Teams personal tab message | Personal: my systems and their scores, my open tasks, next deadline | Register system, My tasks, Compliance report, Regulation library |
| My tasks | Button; also as a reminder when tasks go overdue | Top 5 evidence gaps across my systems, ranked by impact | Record evidence (per task), Mark not applicable |
| Register AI system form | Button on any card | Intake form, with regions pre-ticked from the org settings | Submit |
| Assessment result | After registration or evidence | Tier per law, score, top gaps | Record evidence, Gaps, Report |
| Deadline alert | 30, 7 and 1 days before a key date, in alerts channel | Law, date, what changes, affected systems | See affected systems, Record evidence |
| Review outcome | Compliance approves or returns the owner's system | Decision, reviewer, note | Open assessment, Record evidence |

Rendering rules: at most 5 buttons per row, one primary button per card, and plain-language labels starting with a verb. Every form is a Slack modal or an inline Teams card with defaults filled in.

## Regional adaptation

The cards and buttons stay the same everywhere. Each region gets a "region pack" that changes four things: which laws are tracked, which questions the intake form asks first, the starter checklist, and the reminder dates.

What a region pack holds:

- **Laws and status.** Taken from the regulation library, with a draft or voluntary label where relevant (for example Saudi Arabia's SDAIA policy is a consultation draft).
- **Starter checklist.** 3 to 5 first actions, each linked to a unified control, so the work counts across every law.
- **Intake hints.** Which flags to ask about first and which examples to show.
- **Key dates.** These feed the deadline alerts and the briefing.
- **Tone notes.** For example, voluntary regimes are worded as "recommended", not "required".

| Region | Laws tracked | Starter checklist (first three) |
| --- | --- | --- |
| Saudi Arabia | SDAIA Responsible AI Policy (draft), PDPL | Name an accountable AI owner; build the AI inventory; run impact assessments for high-risk uses |
| UAE | UAE AI Charter, DIFC Regulation 10 | Inventory systems processing personal data in DIFC; appoint an autonomous systems officer where needed; publish AI notices |
| EU | AI Act | Screen for prohibited practices; classify high-risk systems (Annex III); start AI literacy training |
| UK | Pro-innovation principles, UK GDPR automated decisions | Document lawful basis and human review for automated decisions; map systems to the five principles; set up a complaints route |
| US | Federal (FTC, TAKE IT DOWN), Colorado, California, NYC, Texas, Illinois, Utah | Flag hiring and consequential-decision systems; schedule NYC bias audits; prepare Colorado impact assessments and notices |
| Canada | Quebec Law 25, Ontario Bill 149, federal ADM directive, voluntary code | Notify people of automated decisions (Quebec); disclose AI in job postings (Ontario); adopt the voluntary code |
| Brazil | PL 2338/2023 (proposed), LGPD Art. 20 | Offer review of automated decisions; keep a risk assessment per system; track the bill's status |
| China | GenAI Measures, algorithm filing, deep synthesis, labelling rules | Check algorithm filing needs; label AI-generated content; run security assessments for public GenAI |
| Singapore | Model AI Governance Framework, AI Verify, PDPC guidelines | Adopt the model framework; test with AI Verify; follow PDPC guidance on personal data in AI |
| India | AI Governance Guidelines, DPDP Act and Rules, IT Rules (synthetic content) | Label synthetic content; map personal data to DPDP consent; name a grievance officer |
| Japan | AI Promotion Act, AI Guidelines for Business | Adopt the business guidelines checklist; assign governance owner; log incidents |
| South Korea | AI Basic Act | Identify high-impact AI; notify users of generative AI; appoint a domestic representative if required |
| Global | NIST AI RMF, ISO/IEC 42001 (opt-in) | Write the AI policy; run the risk register; plan the management system scope |

Organisations with several regions get one combined checklist, with duplicates merged by control. The briefing card shows one section per region, and alerts name the region in their first line.

## Non-functional requirements and open questions

Security and permissions:

- **Slack scopes:** commands, chat:write, channels:manage, groups:write, channels:read, groups:read, users:read, im:write, im:history, app\_mentions:read. There is no scope for reading channel history beyond messages sent to GAIC.now.
- **Teams:** bot in team, personal and group chat. Uses the RSC permissions Channel.Create.Group and ChannelSettings.Read.Group, and TeamMember.Read.Group for people pickers. A tenant-wide Graph permission is needed only if RSC is disabled.
- **Data:** GAIC.now stores org settings, roles, systems, evidence links and the audit log. It does not copy evidence files, only links. Report links expire after 30 days.
- **Every role check runs on the server.** A hidden button is a convenience, not the control.
- **Install hand-off:** the region and regions cookie is signed, HTTP-only and lasts 15 minutes. The OAuth state parameter protects against CSRF.

Usability and accessibility:

- Every card reads correctly with a screen reader. Icons are decoration and always come with words. Colour is never the only signal; RAG always has a label.
- Forms have at most 6 fields. Longer inputs are split into steps.
- Card text is English for this release. Region packs carry the strings so Arabic and other languages can be added later.

Out of scope for this release: billing and plans, SSO for the web report, evidence file upload, Jira or ServiceNow sync, and translations.

Open questions:

- [ ] Should the free tier limit the number of AI systems or regions?
- [ ] Should the Teams install go through the Teams Store or a sideloaded package for the pilot?
- [ ] Who signs off on the region-pack starter checklists before launch (legal review)?
- [ ] Is Arabic card text needed for the Saudi and UAE launch?
- [ ] Should viewers be allowed to self-join the reports channel, or only by admin invite?
