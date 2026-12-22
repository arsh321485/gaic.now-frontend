import site from '../data/site.json'

export const siteData = site
export const regions = site.regions
export const regs = site.regs

export const C = {
  cob: '#0a7d5b', cor: '#ff4f6e', sun: '#f5b400', mint: '#12b886',
  ink: '#10211b', vio: '#7048e8', sky: '#0c8599', org: '#fd7e14',
}

export const ST = {
  'in-force': ['In force', 'check', '#d3f9e8', '#087f5b'],
  'phasing-in': ['Phasing in', 'cal', '#fff3bf', '#8a6100'],
  draft: ['Draft', 'doc', '#ffe3e8', '#c2183f'],
  proposed: ['Proposed', 'plus', '#e5dbff', '#5f3dc4'],
  voluntary: ['Voluntary', 'hand', '#d2f7e8', '#0a7d5b'],
}

export const RCOL = {
  sa: C.mint, ae: C.ink, eu: C.cob, uk: C.ink, us: C.sky, ca: C.cor, br: C.mint,
  cn: C.cor, sg: C.cor, in: C.org, jp: C.cor, kr: C.cob, global: C.vio,
}

export const DOMICO = {
  Governance: 'users',
  'Inventory & Risk': 'search',
  'Data & Privacy': 'lock',
  'Testing & Safety': 'flask',
  Documentation: 'doc',
  Transparency: 'eye',
  Oversight: 'hand',
  Operations: 'bell',
  Regulatory: 'stamp',
  'Supply chain': 'link',
}

export const TCOL = [C.ink, C.cor, '#f59f00', C.mint, C.sky]
export const today = new Date().toISOString().slice(0, 10)

export function fmt(d) {
  if (!d) return 'TBC'
  return new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  })
}

export function scoreColor(score) {
  if (score >= 80) return C.mint
  if (score >= 50) return C.sun
  return C.cor
}

export function hashScore(value) {
  let h = 7
  for (const ch of value) h = (h * 31 + ch.charCodeAt(0)) % 997
  return 52 + (h % 41)
}

export function regionOfReg(id) {
  return Object.keys(regions).find((key) => key !== 'global' && regions[key].regs.includes(id)) || 'global'
}

export const FEATURES = [
  ['search', 'Risk classification', 'Each system is tiered under every regime that reaches it: prohibited, high, limited or minimal.', C.cor],
  ['globe', 'Multi-jurisdiction mapping', 'Tell iso42001ready.com where a system is used; it finds the laws that apply, including extraterritorial ones.', C.cob],
  ['layers', 'Unified controls', `${site.controls} controls across governance, data, testing, transparency, oversight and operations.`, C.vio],
  ['ban', 'Prohibited-use screening', 'Flags social scoring, manipulation, face scraping and other banned practices early.', C.ink],
  ['clip', 'Evidence tracking', 'Pick a control, choose its status and paste a link to the proof.', C.mint],
  ['bell', 'Deadline alerts', 'Reminders 30, 7 and 1 day before milestones that affect your systems.', C.sun],
  ['chart', 'Compliance report', 'Score by law, domain and system, as a chat card and a shareable report.', C.sky],
  ['tag', 'Draft-aware', 'Draft and proposed laws are marked, with unknowns listed as open items.', C.org],
]

export const TRUST = [
  ['key', 'Role-based access', 'Viewer, contributor, compliance and admin roles. Reports can be opened by anyone you grant access.', C.cob],
  ['list', 'Full audit trail', 'Every registration, evidence update and report is logged with who and when.', C.vio],
  ['link', 'Expiring report links', 'Shared reports sit behind unguessable links that expire after 30 days.', C.cor],
  ['lock', 'Your data stays yours', 'Stores AI system profiles and evidence links, not your models or training data.', C.mint],
  ['globe', 'Library kept current', 'Each regime records its last review date; changes trigger an alert in gaic-alerts.', C.sun],
  ['doc', 'Not legal advice', 'iso42001ready.com organises the work and shows the gaps. Your counsel makes the calls.', C.ink],
]

export const FAQS = [
  ['Why am I seeing this country?', 'iso42001ready.com picks your country from your location, time zone or browser language. Use the map or the country button at the top to switch; your choice is remembered on this device.'],
  ['We operate in several countries. Which page do we pick?', 'Any of them, and pick every country you operate in when you sign up. Each region can have its own compliance lead and alerts channel, gets its own report scored against its own laws, and the organisation report rolls them all up.'],
  ['What does the free plan include?', 'A complete AI governance policy (13 sections plus a use-case register, approved-tools list and legal references), written for your regions and sector and mapped to ISO/IEC 42001. Registering AI systems, evidence, reviews, alerts, reports and ISO readiness are in Pro, which you can try free for 14 days from any card.'],
  ['Can iso42001ready.com get us ISO/IEC 42001 certified?', 'It gets you ready. Every legal obligation is mapped to the ISO/IEC 42001 clauses and Annex A controls, so the same evidence counts for both, and iso42001ready.com produces your Statement of Applicability. An accredited certification body carries out the audit.'],
  ['Do we need a separate web app?', 'No. After you sign in on this page, everything runs in Slack, Microsoft Teams or Google Chat through buttons and short forms. Nobody needs to learn commands or another tool.'],
  ['How is the compliance level calculated?', 'Each applicable obligation is scored from the status of the controls it needs. Scores roll up per law, per system and for the organisation, weighted towards high-risk systems.'],
  ['How do you treat draft laws?', 'They are included so you can prepare early, clearly marked as drafts, with unknowns such as dates and penalties listed as open items.'],
  ['Who can see the report?', 'Anyone in the governance channels with viewer access or higher. Admins decide who has access.'],
]

export const DOMAIN_ROWS = [
  ['Regulatory filings', 41],
  ['Testing and safety', 55],
  ['Transparency', 68],
  ['Oversight', 76],
  ['Data and privacy', 83],
  ['Governance', 95],
].map(([name, score]) => ({ name, score, color: scoreColor(score) }))

export const LADDER = [
  ['Aware', 38, '#93ada1'],
  ['Adoptive', 52, C.sky],
  ['Confirmative', 66, C.mint],
  ['Assured', 82, C.cob],
  ['Visionary', 96, C.vio],
]

export const DUTIES = [
  ['list', 'AI inventory and risk tiers', C.cob],
  ['users', 'Governance and accountability', C.vio],
  ['eye', 'Human oversight and AI assessors', C.sky],
  ['flask', 'Safety report reviewed by SDAIA', C.cor],
  ['stamp', 'Registration on the AI Governance Platform', C.org],
  ['badge', 'Annual accredited audit', C.mint],
  ['box', 'Regulatory sandbox certificate', C.sun],
  ['lock', 'Data handled under the PDPL', C.ink],
]

export const FILTERS = [
  ['all', `All ${site.laws}`, 'globe'],
  ...Object.entries(ST).map(([key, value]) => [key, value[0], value[1]]),
]
