import { inRegion, flag, anyFlag, inDomain, CONSEQUENTIAL } from './helpers.js';

/**
 * Saudi Arabia – SDAIA draft Responsible AI Policy (RAI Policy).
 * Source: public consultation draft as described in a November 2026 law-firm briefing.
 * The draft moves Saudi AI governance from voluntary guidance to a supervisory regime.
 * No effective dates or penalty amounts have been published yet.
 */
export const SA_RAI = {
  id: 'sa-rai-policy',
  jurisdiction: 'SA',
  name: 'Responsible AI Policy (draft)',
  shortName: 'SDAIA RAI Policy',
  regulator: 'Saudi Data & AI Authority (SDAIA)',
  status: 'draft',
  binding: true,
  featured: true,
  summary:
    'Draft policy turning SDAIA\'s previously voluntary AI Ethics Principles into binding obligations with SDAIA supervisory and enforcement powers. '
    + 'Covers public, private and non-profit entities and individuals developing, operating, deploying or using AI in the Kingdom across the full lifecycle. '
    + 'Four risk tiers (Critical = prohibited, High, Limited, Minimal). High-risk systems need a safety report reviewed by SDAIA before deployment, an annual accredited third-party audit, '
    + 'a minimum "Assured" AI Ethics Badge and an AI Regulatory Sandbox certificate before market entry.',
  riskTiers: ['Critical (prohibited)', 'High', 'Limited', 'Minimal / no risk'],
  keyDates: [
    { date: '2026-11-04', label: 'Draft RAI Policy in public consultation (date of briefing)' },
    { date: null, label: 'Phase 1 – mandatory for high-risk sectors & large companies (date TBC by SDAIA)' },
  ],
  penalties: 'Formal SDAIA supervisory and enforcement powers; sanction amounts not yet published.',
  relatedLaws: ['Personal Data Protection Law (PDPL)', 'SDAIA AI Ethics Principles', 'AI-First Policy (draft, public sector)'],
  openItems: [
    'Effective dates and phase-in timetable',
    'Penalty amounts and sanctions',
    'Incident-notification timelines',
    'Board-level accountability expectations',
  ],
  sourceNote: 'Encoded from the consultation draft as summarised in public commentary; verify against the final SDAIA text.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['SA'])) return null;
    if (anyFlag(s, ['socialScoring', 'manipulative', 'untargetedFaceScraping'])) {
      return { tier: 'prohibited', reasons: ['Use case likely falls in the Critical Risk tier (deployment prohibited)'] };
    }
    if (inDomain(s, [...CONSEQUENTIAL, 'lawEnforcement', 'criticalInfrastructure', 'biometrics']) || flag(s, 'biometricId') || flag(s, 'safetyComponent')) {
      return { tier: 'high', reasons: ['Affects individuals\' rights/critical functions in a sensitive domain'] };
    }
    if (anyFlag(s, ['interactsWithPublic', 'generatesContent', 'personalData'])) {
      return { tier: 'limited', reasons: ['Public-facing or content-generating AI'] };
    }
    return { tier: 'minimal', reasons: ['No elevated risk indicators'] };
  },
  obligations: [
    { id: 'SA-1', ref: '(c) Risk-based approach', title: 'Inventory AI systems and classify each against the four SDAIA risk tiers', controls: ['INV-01', 'RSK-01'] },
    { id: 'SA-2', ref: '(c) Risk-based approach', title: 'Do not deploy Critical-risk AI', controls: ['RSK-02'] },
    { id: 'SA-3', ref: '(b) Fairness & ethics', title: 'Embed the seven AI Ethics Principles and assess bias/discrimination across the lifecycle', controls: ['GOV-02', 'FAIR-01'] },
    { id: 'SA-4', ref: '(e) Governance & accountability', title: 'Establish governance structures, defined roles, oversight mechanisms and internal controls', controls: ['GOV-01'] },
    { id: 'SA-5', ref: '(e) Governance & accountability', title: 'Keep lifecycle documentation and records for traceability and auditability', controls: ['DOC-01', 'DOC-02'] },
    { id: 'SA-6', ref: '(f) Human oversight', title: 'Ensure meaningful human oversight; appoint responsible AI assessor(s)', controls: ['HUM-01'], when: { tiers: ['high', 'limited'] } },
    { id: 'SA-7', ref: '(g) Safety reports', title: 'Pre-deployment safety testing and safety report (guardrails, I/O tests, misuse scenarios, monitoring plan) submitted to SDAIA', controls: ['TST-01', 'REG-01'], when: { tiers: ['high'] } },
    { id: 'SA-8', ref: '(g) Safety reports', title: 'Annual audit by an accredited third party', controls: ['REG-02'], when: { tiers: ['high'] } },
    { id: 'SA-9', ref: '(g) Safeguards', title: 'Proportionate safeguards, continuous post-deployment monitoring and risk mitigation', controls: ['RSK-03', 'MON-01'] },
    { id: 'SA-10', ref: '(h) Data governance', title: 'Data used for AI complies with PDPL (quality, accuracy, security, privacy)', controls: ['DAT-01', 'DAT-02'] },
    { id: 'SA-11', ref: 'Takeaways (private sector)', title: 'Transparency and explainability of AI-generated outcomes', controls: ['TRN-01'] },
    { id: 'SA-12', ref: '(d) Registration & badges', title: 'Register AI products on the SDAIA AI Governance Platform (mandatory for AI service providers)', controls: ['REG-01'], when: { roles: ['provider'] } },
    { id: 'SA-13', ref: '(d) Registration & badges', title: 'Hold minimum AI Ethics Badge (High: "Assured"; Limited: "Confirmative")', controls: ['REG-02'], when: { tiers: ['high', 'limited'] } },
    { id: 'SA-14', ref: '(j) AI Regulatory Sandbox', title: 'Obtain AI Regulatory Sandbox certificate before offering high-risk AI in the market', controls: ['REG-02'], when: { tiers: ['high'], roles: ['provider'] } },
  ],
};

/** United Arab Emirates – federal charter (voluntary) + DIFC Data Protection Regulation 10 (binding in DIFC). */
export const AE_AI = {
  id: 'ae-ai-framework',
  jurisdiction: 'AE',
  name: 'UAE AI Charter & DIFC Regulation 10 (autonomous systems)',
  shortName: 'UAE AI framework',
  regulator: 'UAE AI Office; DIFC Commissioner of Data Protection',
  status: 'in-force',
  binding: false,
  summary:
    'Federally, the UAE Charter for the Development and Use of AI (2024) sets 12 voluntary principles. In the DIFC free zone, Data Protection Regulation 10 '
    + 'imposes binding requirements on systems processing personal data autonomously: notices, purpose limits, and an Autonomous Systems Officer for high-risk processing.',
  keyDates: [
    { date: '2023-09-01', label: 'DIFC Regulation 10 issued' },
    { date: '2024-06-10', label: 'UAE Charter for the Development and Use of AI published' },
  ],
  penalties: 'DIFC Data Protection Law fines; federal charter has no penalties.',
  lastReviewed: '2026-11-27',
  classify(s) {
    if (!inRegion(s, ['AE'])) return null;
    if (flag(s, 'personalData') && (inDomain(s, CONSEQUENTIAL) || flag(s, 'biometricId'))) return { tier: 'high', reasons: ['High-risk autonomous processing of personal data'] };
    return { tier: flag(s, 'interactsWithPublic') ? 'limited' : 'minimal', reasons: ['Charter principles apply'] };
  },
  obligations: [
    { id: 'AE-1', ref: 'Charter', title: 'Apply the UAE AI Charter principles (safety, privacy, fairness, transparency, human oversight)', controls: ['GOV-02'] },
    { id: 'AE-2', ref: 'DIFC Reg 10', title: 'Give clear notice of autonomous processing and its purposes', controls: ['TRN-01'], when: { flags: ['personalData'] } },
    { id: 'AE-3', ref: 'DIFC Reg 10', title: 'Appoint an Autonomous Systems Officer and assess high-risk processing', controls: ['GOV-01', 'IMP-01'], when: { tiers: ['high'] } },
  ],
};

export default [SA_RAI, AE_AI];

