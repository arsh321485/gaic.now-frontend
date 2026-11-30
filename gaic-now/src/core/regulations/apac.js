import { inRegion, flag, anyFlag, inDomain, CONSEQUENTIAL } from './helpers.js';

/** China – generative AI, algorithm, deep-synthesis and labelling rules. */
export const CN_AI = {
  id: 'cn-genai-measures',
  jurisdiction: 'CN',
  name: 'China generative AI, algorithm recommendation, deep synthesis & AI content labelling rules',
  shortName: 'China AI rules',
  regulator: 'Cyberspace Administration of China (CAC) with MIIT, MPS and others',
  status: 'in-force',
  binding: true,
  featured: true,
  summary:
    'A stack of targeted CAC regulations: the Interim Measures for Generative AI Services (2023) for public-facing GenAI in mainland China; Algorithm Recommendation (2022) and '
    + 'Deep Synthesis (2023) provisions; and the Measures for Labelling AI-Generated Synthetic Content with mandatory national standard GB 45438-2025. Services with public-opinion '
    + 'attributes or social-mobilisation capability need a security assessment and algorithm filing. PIPL governs personal data and automated decision-making; the amended '
    + 'Cybersecurity Law adds AI provisions from 2026.',
  keyDates: [
    { date: '2022-03-01', label: 'Algorithm Recommendation Provisions' },
    { date: '2023-01-10', label: 'Deep Synthesis Provisions' },
    { date: '2023-08-15', label: 'Interim Measures for Generative AI Services' },
    { date: '2025-09-01', label: 'AI-generated content labelling measures and GB 45438-2025' },
    { date: '2026-01-01', label: 'Amended Cybersecurity Law (AI governance provisions) effective' },
  ],
  penalties: 'Warnings, rectification orders, service suspension; PIPL fines up to RMB 50m or 5% of prior-year turnover.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['CN'])) return null;
    if (flag(s, 'publicOpinion') || (flag(s, 'generatesContent') && flag(s, 'interactsWithPublic'))) {
      return { tier: 'high', reasons: ['Public-facing GenAI / public-opinion attributes – filing and security assessment'] };
    }
    if (anyFlag(s, ['generatesContent', 'deepfake', 'personalData'])) return { tier: 'limited', reasons: ['Labelling / PIPL obligations'] };
    return { tier: 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'CN-FIL', ref: 'Algorithm Provisions Art. 24; GenAI Measures Art. 17', title: 'Algorithm filing with CAC and security assessment for public-opinion services', controls: ['REG-01', 'TST-01'], when: { tiers: ['high'] } },
    { id: 'CN-DAT', ref: 'GenAI Measures Art. 7-8', title: 'Lawful training data, IP respect, data labelling rules and quality', controls: ['DAT-01'], when: { flags: ['generatesContent'], roles: ['provider'] } },
    { id: 'CN-LBL', ref: 'Labelling Measures; GB 45438-2025', title: 'Explicit and implicit (metadata) labels on AI-generated text, images, audio, video', controls: ['TRN-02'], when: { flags: ['generatesContent', 'deepfake'] } },
    { id: 'CN-CNT', ref: 'GenAI Measures Art. 4, 14', title: 'Content controls, illegal-content handling and reporting', controls: ['MON-01', 'INC-01'], when: { flags: ['generatesContent'] } },
    { id: 'CN-USR', ref: 'GenAI Measures Art. 9-10, 15', title: 'User agreements, minors protection, complaints mechanism', controls: ['TRN-01', 'HUM-02'], when: { flags: ['interactsWithPublic'] } },
    { id: 'CN-PIPL', ref: 'PIPL Art. 24, 55', title: 'Transparent and fair automated decisions; opt-out of personalisation; personal information impact assessment', controls: ['DAT-02', 'IMP-01', 'HUM-02'], when: { flags: ['personalData'] } },
  ],
};

/** Singapore – voluntary model frameworks, AI Verify, PDPA advisory guidelines. */
export const SG_AI = {
  id: 'sg-model-framework',
  jurisdiction: 'SG',
  name: 'Singapore Model AI Governance Frameworks (traditional, GenAI, agentic AI), AI Verify & PDPA AI guidelines',
  shortName: 'Singapore Model Framework',
  regulator: 'IMDA, PDPC, MAS (financial sector)',
  status: 'voluntary',
  binding: false,
  summary:
    'Voluntary, practical governance: the Model AI Governance Framework (2nd ed.), the Model AI Governance Framework for Generative AI (2024) and the framework for agentic AI (2026), '
    + 'backed by the AI Verify testing toolkit. PDPC Advisory Guidelines explain PDPA duties for AI recommendation and decision systems. MAS FEAT principles and proposed AI risk-management '
    + 'guidelines apply to financial institutions.',
  keyDates: [
    { date: '2020-01-21', label: 'Model AI Governance Framework (2nd ed.)' },
    { date: '2024-03-01', label: 'PDPC Advisory Guidelines on personal data in AI systems' },
    { date: '2024-05-30', label: 'Model AI Governance Framework for Generative AI' },
    { date: '2026-01-22', label: 'Model AI Governance Framework for Agentic AI' },
  ],
  penalties: 'Framework is voluntary; PDPA fines up to 10% of Singapore turnover or S$1m.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['SG'])) return null;
    if (inDomain(s, CONSEQUENTIAL)) return { tier: 'high', reasons: ['Material impact on individuals'] };
    return { tier: anyFlag(s, ['generatesContent', 'interactsWithPublic']) ? 'limited' : 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'SG-1', ref: 'Model Framework §3.1', title: 'Internal governance structures and measures', controls: ['GOV-01'] },
    { id: 'SG-2', ref: 'Model Framework §3.2', title: 'Determine level of human involvement in AI-augmented decisions', controls: ['HUM-01', 'RSK-01'] },
    { id: 'SG-3', ref: 'Model Framework §3.3', title: 'Operations management: data, robustness, explainability, monitoring', controls: ['DAT-01', 'MON-01', 'TST-01'] },
    { id: 'SG-4', ref: 'Model Framework §3.4', title: 'Stakeholder interaction and communication', controls: ['TRN-01'] },
    { id: 'SG-5', ref: 'GenAI Framework', title: 'GenAI: content provenance, incident reporting, testing & assurance', controls: ['TRN-02', 'INC-01', 'REG-02'], when: { flags: ['generatesContent'] } },
    { id: 'SG-6', ref: 'PDPC Guidelines', title: 'Consent/notification and accountability for personal data used in AI', controls: ['DAT-02'], when: { flags: ['personalData'] } },
  ],
};

/** India – DPDP Act & Rules, IT Rules on synthetic content, India AI Governance Guidelines. */
export const IN_AI = {
  id: 'in-ai-framework',
  jurisdiction: 'IN',
  name: 'India AI Governance Guidelines, DPDP Act 2023 & Rules 2025, IT Rules (synthetically generated information)',
  shortName: 'India AI framework',
  regulator: 'MeitY; Data Protection Board of India',
  status: 'phasing-in',
  binding: true,
  summary:
    'India has opted against a standalone AI law: the India AI Governance Guidelines (Nov 2025) set principles and an institutional model. Binding duties come from the Digital Personal '
    + 'Data Protection Act 2023 and its Rules (notified Nov 2025, phased over 18 months) and IT Rules amendments requiring labelling of synthetically generated content by platforms and AI tools.',
  keyDates: [
    { date: '2025-11-05', label: 'India AI Governance Guidelines released' },
    { date: '2025-11-13', label: 'DPDP Rules notified (phased commencement)' },
    { date: '2027-05-13', label: 'DPDP core obligations fully in force (approx. 18 months)' },
  ],
  datesNote: 'Confirm the final status and commencement of the IT Rules amendment on synthetically generated information.',
  penalties: 'DPDP: up to INR 250 crore per breach.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['IN'])) return null;
    if (inDomain(s, CONSEQUENTIAL) && flag(s, 'personalData')) return { tier: 'high', reasons: ['Significant data fiduciary-type processing'] };
    return { tier: anyFlag(s, ['generatesContent', 'deepfake', 'personalData']) ? 'limited' : 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'IN-DP1', ref: 'DPDP s.5-6', title: 'Notice and consent (or legitimate use) for personal data used in AI', controls: ['DAT-02', 'TRN-01'], when: { flags: ['personalData'], effective: '2027-05-13' } },
    { id: 'IN-DP2', ref: 'DPDP s.8', title: 'Accuracy, security safeguards and breach notification', controls: ['DAT-01', 'TST-02', 'INC-01'], when: { flags: ['personalData'], effective: '2027-05-13' } },
    { id: 'IN-DP3', ref: 'DPDP s.10', title: 'Significant data fiduciary: DPIA, independent audit, algorithmic due diligence', controls: ['IMP-01', 'REG-02'], when: { tiers: ['high'], effective: '2027-05-13' } },
    { id: 'IN-SGI', ref: 'IT Rules (SGI amendment)', title: 'Label synthetically generated content and embed identifiers', controls: ['TRN-02'], when: { flags: ['generatesContent', 'deepfake'] } },
    { id: 'IN-GL', ref: 'AI Governance Guidelines', title: 'Apply the seven guiding principles (trust, people first, fairness, accountability, understandable by design, safety, innovation)', controls: ['GOV-02'] },
  ],
};

/** Japan – AI Promotion Act 2025 and AI Guidelines for Business. */
export const JP_AI = {
  id: 'jp-ai-promotion-act',
  jurisdiction: 'JP',
  name: 'Japan AI Promotion Act (2025) & AI Guidelines for Business',
  shortName: 'Japan AI Act',
  regulator: 'AI Strategy Headquarters (Cabinet); METI / MIC',
  status: 'in-force',
  binding: false,
  summary:
    'A light-touch framework law (Act on Promotion of Research, Development and Utilisation of AI-Related Technologies) that sets basic principles and an AI Basic Plan. '
    + 'Businesses must make efforts to cooperate with government measures; the government can investigate serious incidents and publicly name bad actors. '
    + 'Practical expectations sit in the METI/MIC AI Guidelines for Business.',
  keyDates: [
    { date: '2024-04-19', label: 'AI Guidelines for Business v1.0' },
    { date: '2025-06-04', label: 'AI Promotion Act promulgated' },
    { date: '2025-09-01', label: 'AI Promotion Act fully in force' },
    { date: '2025-12-23', label: 'AI Basic Plan adopted' },
  ],
  penalties: 'No financial penalties; government guidance and public disclosure of inappropriate conduct.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['JP'])) return null;
    return { tier: inDomain(s, CONSEQUENTIAL) ? 'high' : 'minimal', reasons: ['Soft-law expectations'] };
  },
  obligations: [
    { id: 'JP-1', ref: 'Act Art. 7', title: 'Cooperate with national AI measures and respond to government inquiries', controls: ['GOV-01'] },
    { id: 'JP-2', ref: 'AI Guidelines for Business', title: 'Risk-based governance, safety, fairness, privacy, transparency and accountability', controls: ['RSK-03', 'FAIR-01', 'TRN-01'] },
    { id: 'JP-3', ref: 'APPI', title: 'Personal data handled per the Act on the Protection of Personal Information', controls: ['DAT-02'], when: { flags: ['personalData'] } },
  ],
};

/** South Korea – Framework Act on AI Development and Establishment of Trust (AI Basic Act). */
export const KR_AI = {
  id: 'kr-ai-basic-act',
  jurisdiction: 'KR',
  name: 'Korea AI Basic Act (Framework Act on AI Development and Establishment of Trust)',
  shortName: 'Korea AI Basic Act',
  regulator: 'Ministry of Science and ICT (MSIT)',
  status: 'in-force',
  binding: true,
  featured: true,
  summary:
    'Asia\'s first comprehensive AI statute. "High-impact AI" (energy, water, healthcare, medical devices, nuclear, biometric analysis, hiring and lending decisions, transport, '
    + 'public services, student evaluation) must have risk management, explainability, user protection, human oversight and documentation. Generative AI must notify users and label '
    + 'outputs; deepfakes must be clearly indicated. Foreign businesses above thresholds must appoint a domestic representative.',
  keyDates: [
    { date: '2025-01-21', label: 'Promulgated' },
    { date: '2026-01-22', label: 'In force (grace period of at least one year on fines announced)' },
  ],
  penalties: 'Administrative fines up to KRW 30 million.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['KR'])) return null;
    if (inDomain(s, ['employment', 'credit', 'healthcare', 'education', 'criticalInfrastructure', 'biometrics', 'essentialServices']) || flag(s, 'biometricId')) {
      return { tier: 'high', reasons: ['High-impact AI domain'] };
    }
    if (anyFlag(s, ['generatesContent', 'deepfake'])) return { tier: 'limited', reasons: ['Generative AI transparency'] };
    return { tier: 'minimal', reasons: [] };
  },
  obligations: [
    { id: 'KR-31', ref: 'Art. 31', title: 'Notify users in advance of generative / high-impact AI; label generated outputs; indicate deepfakes', controls: ['TRN-01', 'TRN-02'], when: { tiers: ['high', 'limited'] } },
    { id: 'KR-32', ref: 'Art. 32', title: 'Large-compute models: lifecycle risk identification and safety measures', controls: ['RSK-03', 'TST-01'], when: { flags: ['frontierModel'] } },
    { id: 'KR-33', ref: 'Art. 33', title: 'Determine whether the system is high-impact (MSIT confirmation available)', controls: ['RSK-01'] },
    { id: 'KR-34', ref: 'Art. 34', title: 'High-impact AI: risk management plan, explanation, user protection, human oversight, documentation', controls: ['RSK-03', 'HUM-01', 'DOC-01', 'TRN-01'], when: { tiers: ['high'] } },
    { id: 'KR-35', ref: 'Art. 35', title: 'Impact assessment on fundamental rights for high-impact AI (effort duty)', controls: ['IMP-01'], when: { tiers: ['high'] } },
    { id: 'KR-36', ref: 'Art. 36', title: 'Foreign operators above thresholds: appoint domestic representative', controls: ['GOV-01', 'REG-01'], when: { roles: ['provider'], orgSize: ['large'] } },
  ],
};

export default [CN_AI, SG_AI, IN_AI, JP_AI, KR_AI];
