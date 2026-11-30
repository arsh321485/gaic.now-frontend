import { inRegion, flag, anyFlag, inDomain, CONSEQUENTIAL } from './helpers.js';

/** United States – federal posture (no comprehensive AI statute). */
export const US_FED = {
  id: 'us-federal',
  jurisdiction: 'US',
  name: 'US federal AI policy (Executive Orders, FTC Act §5, TAKE IT DOWN Act)',
  shortName: 'US federal',
  regulator: 'FTC, EEOC, CFPB, sector agencies; OSTP / OMB for federal agencies',
  status: 'in-force',
  binding: true,
  summary:
    'No comprehensive federal AI law. Policy favours deregulation (EO 14179, Jan 2025; America\'s AI Action Plan, Jul 2025) and a December 2025 EO seeking a national framework '
    + 'and challenging conflicting state AI laws. Existing law still bites: the FTC polices deceptive AI claims and unfair practices, anti-discrimination laws apply to AI decisions, '
    + 'and the TAKE IT DOWN Act requires platforms to remove non-consensual intimate imagery (including AI deepfakes) within 48 hours.',
  keyDates: [
    { date: '2025-01-23', label: 'EO 14179 – Removing Barriers to American Leadership in AI' },
    { date: '2025-05-19', label: 'TAKE IT DOWN Act signed (platform notice-and-removal by May 2026)' },
    { date: '2025-07-23', label: 'America\'s AI Action Plan' },
    { date: '2025-12-11', label: 'EO on a national AI policy framework / state-law preemption efforts' },
  ],
  penalties: 'FTC civil penalties per violation; agency enforcement under existing statutes.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US'])) return null;
    if (inDomain(s, CONSEQUENTIAL)) return { tier: 'high', reasons: ['Anti-discrimination and consumer-protection exposure'] };
    if (anyFlag(s, ['interactsWithPublic', 'generatesContent'])) return { tier: 'limited', reasons: ['FTC deception standards'] };
    return { tier: 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'US-FTC', ref: 'FTC Act §5', title: 'Substantiate AI marketing claims; avoid deceptive or unfair AI practices', controls: ['TRN-01', 'DOC-01'] },
    { id: 'US-CIV', ref: 'ECOA / FCRA / Title VII / FHA', title: 'Test AI decisions for disparate impact; give adverse-action reasons', controls: ['FAIR-01', 'HUM-02'], when: { tiers: ['high'] } },
    { id: 'US-NIST', ref: 'NIST AI RMF (voluntary)', title: 'Adopt a recognised AI risk-management framework (also a safe harbour in several states)', controls: ['RSK-03', 'GOV-01'] },
    { id: 'US-TIDA', ref: 'TAKE IT DOWN Act', title: 'Notice-and-removal of non-consensual intimate imagery within 48 hours', controls: ['INC-01'], when: { flags: ['generatesContent', 'largePlatform'] } },
  ],
};

/** Colorado Artificial Intelligence Act – SB 24-205 (as delayed by SB 25B-004). */
export const US_CO = {
  id: 'us-co-ai-act',
  jurisdiction: 'US-CO',
  name: 'Colorado Artificial Intelligence Act (SB 24-205)',
  shortName: 'Colorado AI Act',
  regulator: 'Colorado Attorney General',
  status: 'in-force',
  binding: true,
  featured: true,
  summary:
    'First US state law on algorithmic discrimination by high-risk AI systems that make or substantially factor in consequential decisions (education, employment, lending, '
    + 'essential government services, healthcare, housing, insurance, legal services). Duties for developers and deployers; a rebuttable presumption of reasonable care '
    + 'if they follow NIST AI RMF / ISO 42001 and meet the statute\'s requirements.',
  keyDates: [
    { date: '2024-05-17', label: 'Signed into law' },
    { date: '2026-06-30', label: 'Obligations take effect (delayed from 1 Feb 2026)' },
  ],
  datesNote: 'Further amendment attempts are possible; confirm current text.',
  penalties: 'Enforced by the AG as a deceptive trade practice: up to $20,000 per violation.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US-CO'])) return null;
    if (inDomain(s, CONSEQUENTIAL)) return { tier: 'high', reasons: ['Makes or substantially factors in a consequential decision'] };
    if (flag(s, 'interactsWithPublic')) return { tier: 'limited', reasons: ['Consumer-facing AI disclosure (§6-1-1704)'] };
    return null;
  },
  obligations: [
    { id: 'CO-D1', ref: '§6-1-1702', title: 'Developer: provide deployers with documentation, known risks and impact-assessment inputs', controls: ['DOC-01', 'VEN-01'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'CO-D2', ref: '§6-1-1702(4)', title: 'Developer: publish statement of high-risk systems and discrimination-risk management', controls: ['TRN-03'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'CO-D3', ref: '§6-1-1702(5) / 1703(7)', title: 'Notify the AG within 90 days of discovering algorithmic discrimination', controls: ['INC-01'], when: { tiers: ['high'] } },
    { id: 'CO-R1', ref: '§6-1-1703(2)', title: 'Deployer: risk-management policy and programme (NIST AI RMF / ISO 42001)', controls: ['RSK-03', 'GOV-02'], when: { tiers: ['high'], roles: ['deployer'] } },
    { id: 'CO-R2', ref: '§6-1-1703(3)', title: 'Deployer: impact assessment annually and within 90 days of substantial modification', controls: ['IMP-01', 'FAIR-01'], when: { tiers: ['high'], roles: ['deployer'] } },
    { id: 'CO-R3', ref: '§6-1-1703(4)', title: 'Notify consumers before a consequential decision; explain adverse decisions; correction and appeal with human review', controls: ['TRN-01', 'HUM-02'], when: { tiers: ['high'], roles: ['deployer'] } },
    { id: 'CO-R4', ref: '§6-1-1703(5)', title: 'Deployer: publish website statement on high-risk systems in use', controls: ['TRN-03'], when: { tiers: ['high'], roles: ['deployer'] } },
    { id: 'CO-C1', ref: '§6-1-1704', title: 'Disclose to consumers that they are interacting with AI', controls: ['TRN-01'], when: { flags: ['interactsWithPublic'] } },
  ],
};

/** California – frontier AI, training-data transparency, content provenance, chatbots, CCPA ADMT. */
export const US_CA = {
  id: 'us-ca-ai-laws',
  jurisdiction: 'US-CA',
  name: 'California AI statutes (SB 53, AB 2013, SB 942, SB 243) & CCPA ADMT regulations',
  shortName: 'California AI laws',
  regulator: 'California AG, CPPA, Office of Emergency Services, Civil Rights Council',
  status: 'phasing-in',
  binding: true,
  summary:
    'A package of targeted laws: SB 53 (Transparency in Frontier AI Act) for large frontier developers; AB 2013 training-data disclosure for generative AI; SB 942 AI Transparency Act '
    + '(detection tools and latent disclosures for large GenAI providers); SB 243 companion-chatbot safeguards; and CPPA regulations on automated decision-making technology (ADMT) '
    + 'and risk assessments under the CCPA. Civil Rights Council rules also cover automated decision systems in employment.',
  keyDates: [
    { date: '2025-10-01', label: 'Civil Rights Council employment ADS regulations effective' },
    { date: '2026-01-01', label: 'SB 53, AB 2013 and SB 243 effective; CCPA risk-assessment duties begin' },
    { date: '2026-08-02', label: 'SB 942 AI Transparency Act operative (as amended by AB 853)' },
    { date: '2027-01-01', label: 'CCPA ADMT notice, opt-out and access requirements apply' },
  ],
  penalties: 'SB 53: up to $1m per violation; SB 942: $5,000 per violation per day; CCPA: up to $7,988 per intentional violation (inflation-adjusted).',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US-CA'])) return null;
    if (inDomain(s, CONSEQUENTIAL) && flag(s, 'personalData')) return { tier: 'high', reasons: ['ADMT used for significant decisions'] };
    if (anyFlag(s, ['generatesContent', 'companionChatbot', 'frontierModel', 'interactsWithPublic'])) return { tier: 'limited', reasons: ['GenAI / chatbot transparency duties'] };
    return { tier: 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'CA-SB53a', ref: 'SB 53', title: 'Large frontier developer: publish frontier AI framework and transparency reports', controls: ['TRN-03', 'RSK-03'], when: { flags: ['frontierModel'], roles: ['provider'] } },
    { id: 'CA-SB53b', ref: 'SB 53', title: 'Report critical safety incidents to Cal OES within 15 days (24h if imminent harm)', controls: ['INC-01'], when: { flags: ['frontierModel'], roles: ['provider'] } },
    { id: 'CA-AB2013', ref: 'AB 2013', title: 'Publish high-level summary of generative AI training data', controls: ['TRN-03', 'DAT-01'], when: { flags: ['generatesContent'], roles: ['provider'] } },
    { id: 'CA-SB942', ref: 'SB 942', title: 'Provide free AI-detection tool and latent provenance disclosures (>1m monthly users)', controls: ['TRN-02'], when: { flags: ['largePlatform'], roles: ['provider'], effective: '2026-08-02' } },
    { id: 'CA-SB243', ref: 'SB 243', title: 'Companion chatbots: AI disclosure, self-harm protocols, protections for minors', controls: ['TRN-01', 'INC-01'], when: { flags: ['companionChatbot'] } },
    { id: 'CA-RA', ref: 'CCPA regs §7150+', title: 'Risk assessment before using ADMT for significant decisions or processing sensitive data', controls: ['IMP-01', 'DAT-02'], when: { tiers: ['high'] } },
    { id: 'CA-ADMT', ref: 'CCPA regs §7200+', title: 'Pre-use ADMT notice, opt-out (or human appeal) and access rights', controls: ['TRN-01', 'HUM-02'], when: { tiers: ['high'], effective: '2027-01-01' } },
    { id: 'CA-CRC', ref: '2 CCR §11008+', title: 'Employment ADS: anti-bias testing and 4-year record retention', controls: ['FAIR-01', 'DOC-02'], when: { domains: ['employment'] } },
  ],
};

/** New York City – Local Law 144 (Automated Employment Decision Tools). */
export const US_NYC = {
  id: 'us-nyc-ll144',
  jurisdiction: 'US-NYC',
  name: 'NYC Local Law 144 – Automated Employment Decision Tools',
  shortName: 'NYC LL 144',
  regulator: 'NYC Department of Consumer and Worker Protection',
  status: 'in-force',
  binding: true,
  summary: 'Employers and employment agencies using AEDTs to screen NYC candidates or employees must commission an annual independent bias audit, publish its summary, and give 10 business days\' notice.',
  keyDates: [{ date: '2023-07-05', label: 'Enforcement began' }],
  penalties: '$500 first violation, up to $1,500 for each subsequent violation (per day per tool).',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US-NYC']) || !inDomain(s, ['employment'])) return null;
    return { tier: 'high', reasons: ['AEDT used for hiring or promotion'] };
  },
  obligations: [
    { id: 'NYC-1', ref: '§20-871(a)(1)', title: 'Independent bias audit within the past year', controls: ['FAIR-01', 'REG-02'] },
    { id: 'NYC-2', ref: '§20-871(a)(2)', title: 'Publish bias-audit summary and tool distribution date', controls: ['TRN-03'] },
    { id: 'NYC-3', ref: '§20-871(b)', title: 'Notify candidates 10 business days before use; offer alternative process', controls: ['TRN-01', 'HUM-02'] },
  ],
};

/** Texas Responsible Artificial Intelligence Governance Act – HB 149. */
export const US_TX = {
  id: 'us-tx-traiga',
  jurisdiction: 'US-TX',
  name: 'Texas Responsible AI Governance Act (TRAIGA, HB 149)',
  shortName: 'Texas TRAIGA',
  regulator: 'Texas Attorney General',
  status: 'in-force',
  binding: true,
  summary: 'Prohibits developing or deploying AI intended to manipulate people into self-harm or crime, to unlawfully discriminate, or to produce CSAM/sexual deepfakes; bans government social scoring; requires government and healthcare AI disclosures; creates a 36-month regulatory sandbox.',
  keyDates: [{ date: '2026-01-01', label: 'Effective' }],
  penalties: 'AG enforcement with 60-day cure period; $10k–$12k per curable violation, $80k–$200k per uncurable violation, plus daily penalties.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US-TX'])) return null;
    if (flag(s, 'manipulative') || (flag(s, 'socialScoring') && s.publicSector)) return { tier: 'prohibited', reasons: ['TRAIGA prohibited purpose'] };
    if (s.publicSector || inDomain(s, ['healthcare'])) return { tier: 'limited', reasons: ['Disclosure duties'] };
    return { tier: 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'TX-1', ref: 'Ch. 552 Subch. B', title: 'Screen out prohibited purposes (manipulation, intentional discrimination, CSAM/deepfakes)', controls: ['RSK-02'] },
    { id: 'TX-2', ref: '§552.051', title: 'Disclose AI interaction (government agencies; healthcare services)', controls: ['TRN-01'], when: { tiers: ['limited'] } },
    { id: 'TX-3', ref: 'Safe harbour', title: 'Adopt NIST AI RMF and red-teaming to support affirmative defences', controls: ['RSK-03', 'TST-01'] },
  ],
};

/** Illinois – HB 3773 (Human Rights Act amendment) and AI Video Interview Act. */
export const US_IL = {
  id: 'us-il-ai-employment',
  jurisdiction: 'US-IL',
  name: 'Illinois HB 3773 (AI in employment) & AI Video Interview Act',
  shortName: 'Illinois AI employment',
  regulator: 'Illinois Department of Human Rights',
  status: 'in-force',
  binding: true,
  summary: 'Makes it a civil-rights violation to use AI that discriminates in employment decisions or to use ZIP code as a proxy, and requires notice to employees when AI is used. Video-interview AI requires notice, explanation and consent.',
  keyDates: [{ date: '2020-01-01', label: 'AI Video Interview Act' }, { date: '2026-01-01', label: 'HB 3773 effective' }],
  penalties: 'Illinois Human Rights Act remedies (damages, fees).',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US-IL']) || !inDomain(s, ['employment'])) return null;
    return { tier: 'high', reasons: ['AI used in employment decisions'] };
  },
  obligations: [
    { id: 'IL-1', ref: '775 ILCS 5/2-102(L)', title: 'Notify employees and applicants when AI is used in employment decisions', controls: ['TRN-01'] },
    { id: 'IL-2', ref: '775 ILCS 5/2-102(L)', title: 'Test that AI does not discriminate (no ZIP-code proxies)', controls: ['FAIR-01'] },
    { id: 'IL-3', ref: '820 ILCS 42', title: 'Video interviews: notice, explanation, consent, deletion on request', controls: ['TRN-01', 'DAT-02'] },
  ],
};

/** Utah – Artificial Intelligence Policy Act (as amended 2025). */
export const US_UT = {
  id: 'us-ut-aipa',
  jurisdiction: 'US-UT',
  name: 'Utah Artificial Intelligence Policy Act',
  shortName: 'Utah AI Policy Act',
  regulator: 'Utah Division of Consumer Protection; Office of AI Policy',
  status: 'in-force',
  binding: true,
  summary: 'Requires disclosure of generative AI when a consumer asks, and proactive disclosure in high-risk interactions and regulated occupations. Includes rules for mental-health chatbots and an AI learning laboratory (sandbox).',
  keyDates: [{ date: '2024-05-01', label: 'Effective' }, { date: '2025-05-07', label: '2025 amendments effective' }],
  penalties: 'Up to $2,500 per violation.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['US-UT']) || !anyFlag(s, ['generatesContent', 'interactsWithPublic'])) return null;
    return { tier: 'limited', reasons: ['Consumer-facing generative AI'] };
  },
  obligations: [
    { id: 'UT-1', ref: '§13-75-103', title: 'Disclose use of generative AI (on request; proactively in high-risk / regulated-occupation interactions)', controls: ['TRN-01'] },
  ],
};

/** Canada – no federal AI statute (AIDA lapsed); federal ADM directive, Quebec Law 25, Ontario job-posting rule. */
export const CA_AI = {
  id: 'ca-ai-framework',
  jurisdiction: 'CA',
  name: 'Canada AI framework (Voluntary GenAI Code, Directive on ADM, Quebec Law 25, Ontario Bill 149)',
  shortName: 'Canada AI framework',
  regulator: 'ISED / Minister of AI; Treasury Board (federal ADM); provincial privacy commissioners',
  status: 'in-force',
  binding: true,
  summary:
    'The proposed Artificial Intelligence and Data Act (AIDA) died when Parliament was prorogued in January 2025, so there is no federal AI statute. Binding pieces include Quebec Law 25 '
    + '(notice of decisions based exclusively on automated processing), Ontario\'s requirement to disclose AI in public job postings, and the federal Directive on Automated '
    + 'Decision-Making for government. A Voluntary Code of Conduct covers advanced generative AI.',
  keyDates: [
    { date: '2023-09-22', label: 'Quebec Law 25 ADM transparency in force; Voluntary GenAI Code launched' },
    { date: '2025-01-06', label: 'AIDA (Bill C-27) lapsed on prorogation' },
    { date: '2026-01-01', label: 'Ontario: AI disclosure in publicly advertised job postings' },
  ],
  penalties: 'Quebec Law 25: up to C$25m or 4% of worldwide turnover.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['CA'])) return null;
    if (inDomain(s, CONSEQUENTIAL) && flag(s, 'personalData')) return { tier: 'high', reasons: ['Automated decisions about individuals'] };
    if (anyFlag(s, ['generatesContent', 'interactsWithPublic'])) return { tier: 'limited', reasons: ['Voluntary GenAI code'] };
    return { tier: 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'CA-QC', ref: 'Quebec Law 25 s.12.1', title: 'Inform individuals of exclusively automated decisions; allow review by a person', controls: ['TRN-01', 'HUM-02'], when: { tiers: ['high'] } },
    { id: 'CA-ON', ref: 'Ontario ESA (Bill 149)', title: 'Disclose AI use in publicly advertised job postings', controls: ['TRN-01'], when: { domains: ['employment'] } },
    { id: 'CA-ADM', ref: 'TBS Directive on ADM', title: 'Government: Algorithmic Impact Assessment, peer review, notice and recourse', controls: ['IMP-01', 'HUM-02'], when: { publicSector: true } },
    { id: 'CA-VC', ref: 'Voluntary Code', title: 'Advanced GenAI: accountability, safety, fairness, transparency, human oversight, robustness', controls: ['GOV-02', 'TST-01', 'TRN-02'], when: { flags: ['generatesContent'], roles: ['provider'] } },
  ],
};

/** Brazil – AI Bill PL 2338/2023 (passed Senate Dec 2024) plus LGPD Art. 20 (in force). */
export const BR_AI = {
  id: 'br-ai-bill',
  jurisdiction: 'BR',
  name: 'Brazil AI Bill (PL 2338/2023) & LGPD Art. 20',
  shortName: 'Brazil AI Bill',
  regulator: 'ANPD (coordinator of the proposed SIA national AI system)',
  status: 'proposed',
  binding: false,
  summary:
    'EU-style risk-based bill approved by the Senate in December 2024 and under review in the Chamber of Deputies. Bans excessive-risk AI, imposes governance, algorithmic impact '
    + 'assessments and human oversight on high-risk AI, and protects copyright holders. Today, LGPD Art. 20 already gives a right to review of automated decisions.',
  keyDates: [{ date: '2024-12-10', label: 'Approved by Federal Senate' }, { date: null, label: 'Chamber of Deputies vote pending' }],
  penalties: 'Proposed: up to BRL 50m or 2% of revenue per infraction. LGPD: up to 2% of Brazilian revenue, capped at BRL 50m.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['BR'])) return null;
    if (anyFlag(s, ['socialScoring', 'manipulative'])) return { tier: 'prohibited', reasons: ['Excessive risk'] };
    if (inDomain(s, [...CONSEQUENTIAL, 'lawEnforcement', 'criticalInfrastructure', 'biometrics'])) return { tier: 'high', reasons: ['High-risk use listed in the bill'] };
    return { tier: anyFlag(s, ['generatesContent', 'interactsWithPublic']) ? 'limited' : 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'BR-LGPD', ref: 'LGPD Art. 20', title: 'Right to request review of decisions based solely on automated processing', controls: ['HUM-02'], when: { flags: ['personalData'] } },
    { id: 'BR-PA', ref: 'PL 2338 (proposed)', title: 'Preliminary risk assessment before market placement', controls: ['RSK-01'], when: { roles: ['provider'] } },
    { id: 'BR-AIA', ref: 'PL 2338 (proposed)', title: 'Algorithmic impact assessment and governance measures for high-risk AI', controls: ['IMP-01', 'GOV-01', 'HUM-01'], when: { tiers: ['high'] } },
  ],
};

export default [US_FED, US_CO, US_CA, US_NYC, US_TX, US_IL, US_UT, CA_AI, BR_AI];
