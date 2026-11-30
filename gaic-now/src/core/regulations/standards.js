/**
 * Voluntary frameworks. They apply to every system when an organisation opts in,
 * and they support the safe harbours in Colorado and Texas.
 */
export const NIST_AI_RMF = {
  id: 'nist-ai-rmf',
  jurisdiction: 'GLOBAL',
  name: 'NIST AI Risk Management Framework 1.0 + Generative AI Profile (NIST AI 600-1)',
  shortName: 'NIST AI RMF',
  regulator: 'US National Institute of Standards and Technology',
  status: 'voluntary',
  binding: false,
  optIn: true,
  summary: 'Four functions (Govern, Map, Measure, Manage) for trustworthy AI. Referenced as a safe harbour by Colorado and Texas.',
  keyDates: [{ date: '2023-01-26', label: 'AI RMF 1.0' }, { date: '2024-07-26', label: 'Generative AI Profile' }],
  penalties: 'None (voluntary).',
  lastReviewed: '2026-11-27',
  classify: () => ({ tier: 'framework', reasons: ['Opt-in framework'] }),
  obligations: [
    { id: 'NIST-GV', ref: 'GOVERN', title: 'Policies, accountability, culture, workforce and third-party risk', controls: ['GOV-01', 'GOV-02', 'GOV-03', 'VEN-01'] },
    { id: 'NIST-MP', ref: 'MAP', title: 'Context, categorisation and impacts are mapped', controls: ['INV-01', 'RSK-01', 'IMP-01'] },
    { id: 'NIST-MS', ref: 'MEASURE', title: 'Risks are measured: testing, fairness, security, monitoring', controls: ['TST-01', 'FAIR-01', 'TST-02', 'MON-01'] },
    { id: 'NIST-MG', ref: 'MANAGE', title: 'Risks are prioritised, treated, and incidents responded to', controls: ['RSK-03', 'INC-01'] },
  ],
};

export const ISO_42001 = {
  id: 'iso-42001',
  jurisdiction: 'GLOBAL',
  name: 'ISO/IEC 42001:2023 – AI management system',
  shortName: 'ISO/IEC 42001',
  regulator: 'ISO/IEC (certifiable standard)',
  status: 'voluntary',
  binding: false,
  optIn: true,
  summary: 'Certifiable management-system standard for AI (Plan-Do-Check-Act), with Annex A controls. gaic.now maps every law\'s requirements onto it, so the evidence you collect for regulators also prepares you for certification.',
  keyDates: [{ date: '2023-12-18', label: 'Published' }],
  penalties: 'None (voluntary; certification by accredited bodies).',
  lastReviewed: '2026-11-27',
  classify: () => ({ tier: 'framework', reasons: ['Opt-in framework'] }),
  // Every clause (4–10) and Annex A group, mapped to gaic.now controls (see core/iso42001.js).
  obligations: [
    { id: 'ISO-4', ref: 'Cl. 4', title: 'Context of the organisation', controls: ['MS-01', 'REG-01', 'INV-01'] },
    { id: 'ISO-5', ref: 'Cl. 5', title: 'Leadership', controls: ['GOV-01', 'GOV-02'] },
    { id: 'ISO-6', ref: 'Cl. 6', title: 'Planning', controls: ['RSK-01', 'RSK-02', 'RSK-03', 'IMP-01', 'MS-02'] },
    { id: 'ISO-7', ref: 'Cl. 7', title: 'Support', controls: ['GOV-01', 'GOV-03', 'TRN-01', 'DOC-01'] },
    { id: 'ISO-8', ref: 'Cl. 8', title: 'Operation', controls: ['RSK-03', 'RSK-01', 'IMP-01'] },
    { id: 'ISO-9', ref: 'Cl. 9', title: 'Performance evaluation', controls: ['MON-01', 'REG-02', 'MS-03', 'MS-04'] },
    { id: 'ISO-10', ref: 'Cl. 10', title: 'Improvement', controls: ['MS-04', 'INC-01'] },
    { id: 'ISO-A2', ref: 'Annex A.2', title: 'Policies related to AI', controls: ['GOV-02'] },
    { id: 'ISO-A3', ref: 'Annex A.3', title: 'Internal organisation', controls: ['GOV-01', 'HUM-02'] },
    { id: 'ISO-A4', ref: 'Annex A.4', title: 'Resources for AI systems', controls: ['INV-01', 'DAT-01', 'GOV-01', 'GOV-03'] },
    { id: 'ISO-A5', ref: 'Annex A.5', title: 'Assessing impacts of AI systems', controls: ['IMP-01', 'FAIR-01'] },
    { id: 'ISO-A6', ref: 'Annex A.6', title: 'AI system life cycle', controls: ['RSK-03', 'TST-02', 'DOC-01', 'FAIR-01', 'TST-01', 'HUM-01', 'MON-01', 'DOC-02'] },
    { id: 'ISO-A7', ref: 'Annex A.7', title: 'Data for AI systems', controls: ['DAT-01', 'DAT-02', 'FAIR-01'] },
    { id: 'ISO-A8', ref: 'Annex A.8', title: 'Information for interested parties', controls: ['TRN-01', 'TRN-02', 'TRN-03', 'INC-01', 'HUM-02'] },
    { id: 'ISO-A9', ref: 'Annex A.9', title: 'Use of AI systems', controls: ['GOV-02', 'HUM-01', 'INV-01', 'RSK-02'] },
    { id: 'ISO-A10', ref: 'Annex A.10', title: 'Third-party and customer relationships', controls: ['VEN-01'] },
  ],
};

export default [NIST_AI_RMF, ISO_42001];
