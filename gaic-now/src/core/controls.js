/**
 * gaic.now unified control catalogue.
 *
 * Every regulation in the library maps its obligations onto these controls, so one
 * piece of evidence (e.g. a completed impact assessment) satisfies the matching
 * obligation in every jurisdiction at once ("test once, comply many").
 */
export const CONTROLS = {
  'GOV-01': {
    name: 'AI governance structure & accountable owner',
    domain: 'Governance',
    icon: '🏛️',
    description: 'Named executive owner, AI governance committee or AI office, documented roles and responsibilities.',
    evidence: ['AI governance charter', 'RACI / roles document', 'Committee minutes'],
  },
  'GOV-02': {
    name: 'AI policy & acceptable-use standard',
    domain: 'Governance',
    icon: '📜',
    description: 'Approved organisation-wide responsible-AI policy covering ethics principles and acceptable use.',
    evidence: ['Responsible AI policy', 'Acceptable-use standard'],
  },
  'GOV-03': {
    name: 'AI literacy & staff training',
    domain: 'Governance',
    icon: '🎓',
    description: 'Staff who build, operate or use AI receive role-appropriate AI literacy training.',
    evidence: ['Training records', 'Course material'],
  },
  'INV-01': {
    name: 'AI system inventory',
    domain: 'Inventory & Risk',
    icon: '🗂️',
    description: 'Up-to-date register of all AI systems, models and vendors, with owner, purpose and role (provider/deployer).',
    evidence: ['AI register export'],
  },
  'RSK-01': {
    name: 'Risk classification',
    domain: 'Inventory & Risk',
    icon: '🚦',
    description: 'Each system classified against each applicable regime\'s risk tiers (e.g. prohibited / high / limited / minimal).',
    evidence: ['Classification record', 'Rationale memo'],
  },
  'RSK-02': {
    name: 'Prohibited-practice screening',
    domain: 'Inventory & Risk',
    icon: '⛔',
    description: 'Systems screened against banned uses (social scoring, manipulative techniques, untargeted facial scraping, etc.).',
    evidence: ['Screening checklist sign-off'],
  },
  'RSK-03': {
    name: 'Risk management system',
    domain: 'Inventory & Risk',
    icon: '🛡️',
    description: 'Documented, iterative lifecycle risk-management process with identified risks and mitigations.',
    evidence: ['Risk register', 'Risk management procedure'],
  },
  'IMP-01': {
    name: 'Algorithmic / fundamental-rights impact assessment',
    domain: 'Inventory & Risk',
    icon: '⚖️',
    description: 'Impact assessment on individuals\' rights, discrimination and safety before deployment and on material change.',
    evidence: ['Impact assessment (FRIA / AIA / DPIA)'],
  },
  'DAT-01': {
    name: 'Data governance & quality',
    domain: 'Data & Privacy',
    icon: '🧬',
    description: 'Training/input data provenance, quality, representativeness and lawful basis documented.',
    evidence: ['Datasheet', 'Data lineage record'],
  },
  'DAT-02': {
    name: 'Privacy & personal-data compliance',
    domain: 'Data & Privacy',
    icon: '🔒',
    description: 'Processing of personal data in AI complies with applicable data-protection law (GDPR, PDPL, DPDP, PIPL...).',
    evidence: ['DPIA', 'Records of processing', 'Consent records'],
  },
  'FAIR-01': {
    name: 'Bias & fairness testing',
    domain: 'Testing & Safety',
    icon: '🎯',
    description: 'Testing for discriminatory outcomes across protected groups, with remediation; independent bias audit where required.',
    evidence: ['Bias test report', 'Independent bias audit'],
  },
  'TST-01': {
    name: 'Pre-deployment testing & safety report',
    domain: 'Testing & Safety',
    icon: '🧪',
    description: 'Accuracy, robustness, security and misuse testing before release, captured in a safety/testing report.',
    evidence: ['Safety report', 'Red-team results', 'Model evaluation'],
  },
  'TST-02': {
    name: 'Cybersecurity & robustness',
    domain: 'Testing & Safety',
    icon: '🔐',
    description: 'Protection against adversarial attacks, data poisoning, prompt injection and model theft.',
    evidence: ['Security assessment', 'Pen-test report'],
  },
  'DOC-01': {
    name: 'Technical documentation',
    domain: 'Documentation',
    icon: '📘',
    description: 'Model/system cards, architecture, intended purpose, limitations and performance metrics.',
    evidence: ['Model card', 'Technical file'],
  },
  'DOC-02': {
    name: 'Logging & record-keeping',
    domain: 'Documentation',
    icon: '🧾',
    description: 'Automatic event logs and decision records retained for traceability and audit.',
    evidence: ['Logging design', 'Retention schedule'],
  },
  'TRN-01': {
    name: 'Transparency notice to users',
    domain: 'Transparency',
    icon: '📢',
    description: 'People are told when they interact with AI or are subject to an AI-assisted decision; explanation available.',
    evidence: ['User notice screenshot', 'Explanation template'],
  },
  'TRN-02': {
    name: 'AI-generated content labelling',
    domain: 'Transparency',
    icon: '🏷️',
    description: 'Synthetic/deepfake content labelled visibly and with machine-readable markers (watermark, metadata).',
    evidence: ['Labelling implementation', 'Watermark spec'],
  },
  'TRN-03': {
    name: 'Public disclosure / transparency report',
    domain: 'Transparency',
    icon: '🌐',
    description: 'Published statement on AI use, training-data summary or frontier safety framework where required.',
    evidence: ['Published URL'],
  },
  'HUM-01': {
    name: 'Human oversight & intervention',
    domain: 'Oversight',
    icon: '🧑‍⚖️',
    description: 'Competent humans can monitor, override or stop the system; responsible AI assessor appointed where required.',
    evidence: ['Oversight procedure', 'Assessor appointment'],
  },
  'HUM-02': {
    name: 'Contest, appeal & opt-out rights',
    domain: 'Oversight',
    icon: '🙋',
    description: 'Affected people can contest automated decisions, request human review, correct data or opt out.',
    evidence: ['Appeal process', 'Opt-out mechanism'],
  },
  'MON-01': {
    name: 'Post-deployment monitoring',
    domain: 'Operations',
    icon: '📈',
    description: 'Continuous monitoring of performance, drift and harms with a post-market monitoring plan.',
    evidence: ['Monitoring plan', 'Dashboard'],
  },
  'INC-01': {
    name: 'Incident management & regulator reporting',
    domain: 'Operations',
    icon: '🚨',
    description: 'Serious incidents detected, triaged and reported to regulators within statutory deadlines.',
    evidence: ['Incident procedure', 'Incident log'],
  },
  'REG-01': {
    name: 'Regulatory registration / filing',
    domain: 'Regulatory',
    icon: '🗳️',
    description: 'System registered or filed with the competent authority (EU database, CAC filing, SDAIA platform, etc.).',
    evidence: ['Registration certificate / reference'],
  },
  'REG-02': {
    name: 'Conformity assessment / third-party audit / certification',
    domain: 'Regulatory',
    icon: '🏅',
    description: 'Conformity assessment, accredited third-party audit, ethics badge or sandbox certificate obtained.',
    evidence: ['Certificate', 'Audit report'],
  },
  'VEN-01': {
    name: 'Third-party & vendor AI management',
    domain: 'Supply chain',
    icon: '🤝',
    description: 'AI vendors assessed; contracts allocate compliance duties; upstream documentation obtained.',
    evidence: ['Vendor assessment', 'Contract clauses'],
  },
  // ISO/IEC 42001 management-system controls: needed for certification, organisation-wide.
  'MS-01': {
    name: 'AI management system scope & context',
    domain: 'Management system',
    icon: '🧭',
    description: 'Context, interested parties, AI roles and the scope of the AI management system are documented (ISO/IEC 42001 cl. 4).',
    evidence: ['AIMS scope statement', 'Context and interested-parties register'],
  },
  'MS-02': {
    name: 'AI objectives & change planning',
    domain: 'Management system',
    icon: '🎯',
    description: 'Measurable AI objectives with plans to achieve them; changes to the AIMS are planned (cl. 6.2, 6.3).',
    evidence: ['AI objectives register', 'Change log'],
  },
  'MS-03': {
    name: 'Internal audit of the AI management system',
    domain: 'Management system',
    icon: '🔍',
    description: 'Planned internal audits check the AIMS conforms to ISO/IEC 42001 and the organisation\'s own rules (cl. 9.2).',
    evidence: ['Audit programme', 'Internal audit report'],
  },
  'MS-04': {
    name: 'Management review & corrective action',
    domain: 'Management system',
    icon: '♻️',
    description: 'Top management reviews the AIMS; nonconformities are corrected and the system continually improved (cl. 9.3, 10).',
    evidence: ['Management review minutes', 'Corrective action log'],
  },
};

export const DOMAINS = [...new Set(Object.values(CONTROLS).map((c) => c.domain))];

export function getControl(id) {
  const c = CONTROLS[id];
  if (!c) throw new Error(`Unknown control ${id}`);
  return { id, ...c };
}
