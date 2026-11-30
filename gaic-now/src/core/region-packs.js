import { REGIONS } from './regions.js';
import { getRegulation } from './regulations/index.js';
import { getControl } from './controls.js';
import { REGION_LABELS } from './regulations/helpers.js';

/**
 * Region packs: what changes per region on the cards (laws tracked, starter checklist,
 * intake hints, tone). Cards and buttons are identical everywhere; only this content changes.
 * Each starter action points at a unified control, so the work counts across every law.
 */
export const REGION_PACKS = {
  sa: {
    intakeRegions: ['SA'],
    tone: 'draft',
    note: 'The SDAIA Responsible AI Policy is a consultation draft. gaic.now tracks it so you are ready when it is final.',
    starter: [
      { text: 'Name an accountable owner for AI', controlId: 'GOV-01' },
      { text: 'Build your AI system inventory', controlId: 'INV-01' },
      { text: 'Run impact assessments for high-risk uses', controlId: 'IMP-01' },
      { text: 'Check data protection (PDPL) for training and inputs', controlId: 'DAT-02' },
      { text: 'Plan for the ethics badge and audit readiness', controlId: 'REG-02' },
    ],
  },
  ae: {
    intakeRegions: ['AE'],
    tone: 'mixed',
    note: 'The UAE AI Charter is guidance. DIFC Regulation 10 is binding inside the DIFC.',
    starter: [
      { text: 'List AI systems that process personal data in the DIFC', controlId: 'INV-01' },
      { text: 'Name an owner for autonomous systems', controlId: 'GOV-01' },
      { text: 'Publish clear notices where people meet AI', controlId: 'TRN-01' },
    ],
  },
  eu: {
    intakeRegions: ['EU'],
    tone: 'binding',
    starter: [
      { text: 'Screen every system for prohibited practices', controlId: 'RSK-02' },
      { text: 'Classify high-risk systems (Annex III)', controlId: 'RSK-01' },
      { text: 'Start AI literacy training for staff', controlId: 'GOV-03' },
      { text: 'Label AI-generated content and chatbots', controlId: 'TRN-02' },
    ],
  },
  uk: {
    intakeRegions: ['UK'],
    tone: 'principles',
    note: 'The UK applies five principles through existing regulators, plus binding automated-decision rules.',
    starter: [
      { text: 'Add human review for significant automated decisions', controlId: 'HUM-01' },
      { text: 'Map each system to the five principles', controlId: 'RSK-03' },
      { text: 'Set up a route for people to challenge outcomes', controlId: 'HUM-02' },
    ],
  },
  us: {
    intakeRegions: ['US', 'US-CO', 'US-CA', 'US-NYC'],
    tone: 'binding',
    starter: [
      { text: 'Flag hiring and other consequential-decision systems', controlId: 'INV-01' },
      { text: 'Schedule bias audits for hiring tools (NYC)', controlId: 'FAIR-01' },
      { text: 'Prepare Colorado impact assessments and notices', controlId: 'IMP-01' },
      { text: 'Avoid deceptive AI claims (FTC)', controlId: 'TRN-01' },
    ],
  },
  ca: {
    intakeRegions: ['CA'],
    tone: 'mixed',
    starter: [
      { text: 'Tell people when a decision is fully automated (Quebec)', controlId: 'TRN-01' },
      { text: 'Disclose AI use in job postings (Ontario)', controlId: 'TRN-03' },
      { text: 'Adopt the voluntary generative AI code', controlId: 'GOV-02' },
    ],
  },
  br: {
    intakeRegions: ['BR'],
    tone: 'proposed',
    note: 'PL 2338/2023 is still a bill. LGPD Art. 20 already applies to automated decisions.',
    starter: [
      { text: 'Offer review of automated decisions (LGPD Art. 20)', controlId: 'HUM-02' },
      { text: 'Keep a risk assessment per system', controlId: 'RSK-03' },
      { text: 'Build your AI inventory before the bill passes', controlId: 'INV-01' },
    ],
  },
  cn: {
    intakeRegions: ['CN'],
    tone: 'binding',
    starter: [
      { text: 'Check algorithm filing requirements', controlId: 'REG-01' },
      { text: 'Label AI-generated content', controlId: 'TRN-02' },
      { text: 'Run security assessments for public generative AI', controlId: 'TST-02' },
    ],
  },
  sg: {
    intakeRegions: ['SG'],
    tone: 'voluntary',
    note: 'Singapore\'s frameworks are voluntary but widely expected by customers and regulators.',
    starter: [
      { text: 'Adopt the Model AI Governance Framework', controlId: 'GOV-01' },
      { text: 'Test key systems with AI Verify', controlId: 'TST-01' },
      { text: 'Follow PDPC guidance on personal data in AI', controlId: 'DAT-02' },
    ],
  },
  in: {
    intakeRegions: ['IN'],
    tone: 'mixed',
    starter: [
      { text: 'Label synthetic content', controlId: 'TRN-02' },
      { text: 'Map personal data to DPDP consent', controlId: 'DAT-02' },
      { text: 'Name a grievance officer', controlId: 'HUM-02' },
    ],
  },
  jp: {
    intakeRegions: ['JP'],
    tone: 'voluntary',
    starter: [
      { text: 'Work through the AI Guidelines for Business checklist', controlId: 'GOV-02' },
      { text: 'Assign a governance owner', controlId: 'GOV-01' },
      { text: 'Log and review AI incidents', controlId: 'INC-01' },
    ],
  },
  kr: {
    intakeRegions: ['KR'],
    tone: 'binding',
    starter: [
      { text: 'Identify high-impact AI systems', controlId: 'RSK-01' },
      { text: 'Tell users when they meet generative AI', controlId: 'TRN-02' },
      { text: 'Check whether you need a domestic representative', controlId: 'REG-01' },
    ],
  },
  global: {
    intakeRegions: [],
    tone: 'voluntary',
    starter: [
      { text: 'Write your AI policy', controlId: 'GOV-02' },
      { text: 'Start an AI risk register', controlId: 'RSK-03' },
      { text: 'Build your AI system inventory', controlId: 'INV-01' },
    ],
  },
};

const STATUS_WORD = { 'in-force': 'In force', 'phasing-in': 'Phasing in', draft: 'Draft', proposed: 'Proposed', voluntary: 'Voluntary' };
export const statusWord = (s) => STATUS_WORD[s] || s;

/** Region keys an org operates in (falls back to home region, then global). */
export function orgRegions(org) {
  const r = org?.settings?.regions?.filter((k) => REGIONS[k]) || [];
  if (r.length) return r;
  if (org?.settings?.homeRegion && REGIONS[org.settings.homeRegion]) return [org.settings.homeRegion];
  return ['global'];
}

/** Laws tracked for a region, with status and the next dated milestone. */
export function regionLaws(key, today = new Date().toISOString().slice(0, 10)) {
  return (REGIONS[key]?.regs || []).map(getRegulation).filter(Boolean).map((r) => {
    const next = (r.keyDates || []).filter((d) => d.date && d.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
    return { id: r.id, shortName: r.shortName, status: r.status, statusWord: statusWord(r.status), next };
  });
}

/** Intake region codes (REGION_LABELS keys) to pre-tick on the intake form. */
export function intakeDefaults(org) {
  return [...new Set(orgRegions(org).flatMap((k) => REGION_PACKS[k]?.intakeRegions || []))];
}

/**
 * Combined starter checklist across the org's regions, de-duplicated by control,
 * each item marked done when org-level evidence for that control is implemented.
 */
export function starterChecklist(org) {
  const seen = new Map();
  for (const k of orgRegions(org)) {
    for (const s of REGION_PACKS[k]?.starter || []) {
      if (seen.has(s.controlId)) { seen.get(s.controlId).regions.push(k); continue; }
      seen.set(s.controlId, { ...s, regions: [k], control: getControl(s.controlId) });
    }
  }
  const latest = {};
  for (const e of org?.evidence || []) if (e.scope === 'org') latest[e.controlId] = e.status;
  return [...seen.values()].map((s) => ({ ...s, status: latest[s.controlId] || 'missing', done: ['implemented', 'na'].includes(latest[s.controlId]) }));
}

/* ───────────── Multi-region operation ───────────── */

/** Intake region codes (EU, US-CO, SA…) that belong to a landing/org region key. */
export function regionCodes(key) {
  if (!key || key === 'global') return [];
  const K = key.toUpperCase();
  return Object.keys(REGION_LABELS).filter((c) => c === K || c.startsWith(`${K}-`));
}

/** Systems used in a region. */
export const systemsInRegion = (org, key) => org.systems.filter((s) => (s.profile?.regions || []).some((c) => regionCodes(key).includes(c)));

/** A copy of the org limited to one region: its systems, judged only against that region's laws (+ frameworks). */
export function scopedToRegion(org, key) {
  const codes = regionCodes(key);
  return {
    ...org,
    systems: systemsInRegion(org, key).map((s) => ({ ...s, profile: { ...s.profile, regions: s.profile.regions.filter((c) => codes.includes(c)) } })),
  };
}

/** Region key for a regulation id (first region page that lists it). */
export function regionOfRegulation(id) {
  return Object.keys(REGIONS).find((k) => k !== 'global' && REGIONS[k].regs.includes(id)) || 'global';
}
