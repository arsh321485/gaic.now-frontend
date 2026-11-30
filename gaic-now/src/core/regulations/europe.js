import { inRegion, flag, anyFlag, inDomain, CONSEQUENTIAL } from './helpers.js';

const EU_ANNEX_III = [...CONSEQUENTIAL, 'lawEnforcement', 'migration', 'criticalInfrastructure', 'biometrics'];

/** EU Artificial Intelligence Act – Regulation (EU) 2024/1689. */
export const EU_AI_ACT = {
  id: 'eu-ai-act',
  jurisdiction: 'EU',
  name: 'EU Artificial Intelligence Act – Regulation (EU) 2024/1689',
  shortName: 'EU AI Act',
  regulator: 'European AI Office; national market surveillance authorities',
  status: 'phasing-in',
  binding: true,
  featured: true,
  summary:
    'The world\'s first comprehensive horizontal AI law. Risk-based: prohibited practices, high-risk systems (Annex I products and Annex III use cases) with full lifecycle '
    + 'obligations and conformity assessment, transparency duties for chatbots, emotion recognition and synthetic content, and obligations for general-purpose AI (GPAI) models, '
    + 'with extra duties for models with systemic risk. Extraterritorial: applies to anyone placing AI on the EU market or whose AI output is used in the EU.',
  riskTiers: ['Unacceptable (prohibited)', 'High', 'Transparency (limited)', 'Minimal'],
  keyDates: [
    { date: '2024-08-01', label: 'Entry into force' },
    { date: '2025-02-02', label: 'Prohibitions (Art. 5) and AI literacy (Art. 4) apply' },
    { date: '2025-08-02', label: 'GPAI model obligations, governance and penalties apply' },
    { date: '2026-08-02', label: 'Transparency (Art. 50) and Annex III high-risk obligations scheduled to apply*' },
    { date: '2027-08-02', label: 'High-risk AI in Annex I regulated products*' },
  ],
  datesNote: '*The Commission\'s Digital Omnibus (Nov 2025) proposed tying high-risk start dates to the availability of standards (backstops Dec 2027 / Aug 2028). Confirm the adopted timetable.',
  penalties: 'Up to €35m or 7% of worldwide turnover (prohibited practices); €15m or 3% (most other obligations); €7.5m or 1% (misleading information).',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['EU'])) return null;
    if (anyFlag(s, ['socialScoring', 'manipulative', 'untargetedFaceScraping', 'predictivePolicing'])
      || (flag(s, 'emotionRecognition') && inDomain(s, ['employment', 'education']))) {
      return { tier: 'prohibited', reasons: ['Matches an Art. 5 prohibited practice'] };
    }
    if (inDomain(s, EU_ANNEX_III) || flag(s, 'biometricId') || flag(s, 'safetyComponent')) {
      return { tier: 'high', reasons: ['Annex III use case or Annex I safety component'] };
    }
    if (anyFlag(s, ['interactsWithPublic', 'generatesContent', 'deepfake', 'emotionRecognition'])) {
      return { tier: 'limited', reasons: ['Art. 50 transparency obligations'] };
    }
    return { tier: 'minimal', reasons: ['No Annex III / Art. 50 trigger'] };
  },
  obligations: [
    { id: 'EU-4', ref: 'Art. 4', title: 'Ensure sufficient AI literacy of staff', controls: ['GOV-03'] },
    { id: 'EU-5', ref: 'Art. 5', title: 'Screen out prohibited AI practices', controls: ['RSK-02'] },
    { id: 'EU-6', ref: 'Art. 6 / Annex III', title: 'Classify systems and document non-high-risk determinations', controls: ['INV-01', 'RSK-01'] },
    { id: 'EU-9', ref: 'Art. 9', title: 'Risk management system across the lifecycle', controls: ['RSK-03'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-10', ref: 'Art. 10', title: 'Data and data governance (quality, representativeness, bias examination)', controls: ['DAT-01', 'FAIR-01'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-11', ref: 'Art. 11 / Annex IV', title: 'Technical documentation', controls: ['DOC-01'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-12', ref: 'Art. 12 / 19 / 26(6)', title: 'Automatic logging and log retention (deployers ≥ 6 months)', controls: ['DOC-02'], when: { tiers: ['high'] } },
    { id: 'EU-13', ref: 'Art. 13', title: 'Instructions for use and transparency to deployers', controls: ['DOC-01', 'VEN-01'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-14', ref: 'Art. 14 / 26(2)', title: 'Human oversight by competent, trained people', controls: ['HUM-01'], when: { tiers: ['high'] } },
    { id: 'EU-15', ref: 'Art. 15', title: 'Accuracy, robustness and cybersecurity', controls: ['TST-01', 'TST-02'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-17', ref: 'Art. 17', title: 'Quality management system', controls: ['GOV-01', 'GOV-02'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-43', ref: 'Art. 43 / 47 / 48', title: 'Conformity assessment, EU declaration of conformity and CE marking', controls: ['REG-02'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-49', ref: 'Art. 49', title: 'Register in the EU high-risk AI database', controls: ['REG-01'], when: { tiers: ['high'] } },
    { id: 'EU-26', ref: 'Art. 26', title: 'Deployer duties: use per instructions, monitor, inform workers and affected persons', controls: ['MON-01', 'TRN-01', 'VEN-01'], when: { tiers: ['high'], roles: ['deployer'] } },
    { id: 'EU-27', ref: 'Art. 27', title: 'Fundamental rights impact assessment (public bodies, credit scoring, life/health insurance)', controls: ['IMP-01'], when: { tiers: ['high'], roles: ['deployer'], domainsOrPublic: ['credit', 'insurance'] } },
    { id: 'EU-72', ref: 'Art. 72', title: 'Post-market monitoring plan', controls: ['MON-01'], when: { tiers: ['high'], roles: ['provider'] } },
    { id: 'EU-73', ref: 'Art. 73', title: 'Report serious incidents (≤15 days; 2 days for widespread/critical infrastructure; 10 days on death)', controls: ['INC-01'], when: { tiers: ['high'] } },
    { id: 'EU-86', ref: 'Art. 86', title: 'Right to explanation of individual decisions', controls: ['HUM-02'], when: { tiers: ['high'], roles: ['deployer'] } },
    { id: 'EU-50a', ref: 'Art. 50(1)', title: 'Tell people they are interacting with an AI system', controls: ['TRN-01'], when: { flags: ['interactsWithPublic'] } },
    { id: 'EU-50b', ref: 'Art. 50(2)', title: 'Mark synthetic audio, image, video and text in a machine-readable way', controls: ['TRN-02'], when: { flags: ['generatesContent'], roles: ['provider'] } },
    { id: 'EU-50c', ref: 'Art. 50(3)-(4)', title: 'Disclose deepfakes and emotion recognition / biometric categorisation', controls: ['TRN-01', 'TRN-02'], when: { flags: ['deepfake', 'emotionRecognition'] } },
    { id: 'EU-53', ref: 'Art. 53', title: 'GPAI: technical documentation, downstream information, copyright policy, public training-content summary', controls: ['DOC-01', 'TRN-03', 'VEN-01'], when: { flags: ['gpai'], roles: ['provider'] } },
    { id: 'EU-55', ref: 'Art. 55', title: 'GPAI with systemic risk: evaluations, adversarial testing, incident reporting, cybersecurity', controls: ['TST-01', 'TST-02', 'INC-01'], when: { flags: ['frontierModel'], roles: ['provider'] } },
  ],
};

/** United Kingdom – principles-based approach plus binding data-protection rules on automated decisions. */
export const UK_AI = {
  id: 'uk-ai-framework',
  jurisdiction: 'UK',
  name: 'UK pro-innovation AI framework & UK GDPR automated decision-making (as amended by the Data (Use and Access) Act 2025)',
  shortName: 'UK AI framework',
  regulator: 'Sector regulators (ICO, FCA, CMA, Ofcom, MHRA) coordinated by DSIT',
  status: 'in-force',
  binding: true,
  summary:
    'No AI-specific statute. Five cross-sector principles (safety & robustness; transparency & explainability; fairness; accountability & governance; contestability & redress) '
    + 'are applied by existing regulators. Binding hooks come from UK GDPR: the Data (Use and Access) Act 2025 relaxes the Art. 22 ban on solely automated decisions '
    + 'but requires safeguards (information, human intervention, ability to contest), with stricter rules for special-category data.',
  keyDates: [
    { date: '2024-02-06', label: 'Government response to AI regulation white paper' },
    { date: '2025-06-19', label: 'Data (Use and Access) Act 2025 Royal Assent (phased commencement)' },
  ],
  penalties: 'UK GDPR: up to £17.5m or 4% of worldwide turnover; sector regulators\' own powers.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['UK'])) return null;
    if (inDomain(s, EU_ANNEX_III) && flag(s, 'personalData')) return { tier: 'high', reasons: ['Significant automated decisions about individuals'] };
    if (anyFlag(s, ['interactsWithPublic', 'generatesContent'])) return { tier: 'limited', reasons: ['Transparency principle'] };
    return { tier: 'minimal', reasons: ['Principles apply proportionately'] };
  },
  obligations: [
    { id: 'UK-P1', ref: 'Principle 1', title: 'Safety, security and robustness of AI systems', controls: ['TST-01', 'TST-02'] },
    { id: 'UK-P2', ref: 'Principle 2', title: 'Appropriate transparency and explainability', controls: ['TRN-01', 'DOC-01'] },
    { id: 'UK-P3', ref: 'Principle 3', title: 'Fairness – no unlawful discrimination (Equality Act 2010)', controls: ['FAIR-01'] },
    { id: 'UK-P4', ref: 'Principle 4', title: 'Accountability and governance', controls: ['GOV-01', 'INV-01'] },
    { id: 'UK-P5', ref: 'Principle 5', title: 'Contestability and redress', controls: ['HUM-02'], when: { tiers: ['high'] } },
    { id: 'UK-ADM', ref: 'UK GDPR Art. 22A-D', title: 'Safeguards for significant automated decisions (inform, human intervention, contest)', controls: ['HUM-01', 'HUM-02', 'TRN-01'], when: { tiers: ['high'] } },
    { id: 'UK-DPIA', ref: 'UK GDPR Art. 35', title: 'DPIA for high-risk processing of personal data', controls: ['DAT-02', 'IMP-01'], when: { flags: ['personalData'] } },
  ],
};

export default [EU_AI_ACT, UK_AI];
