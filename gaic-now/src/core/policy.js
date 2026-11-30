import { brandHtml } from './brand.js';
import { REGIONS } from './regions.js';
import { getRegulation } from './regulations/index.js';
import { orgRegions } from './region-packs.js';
import { assessSystem } from './engine.js';
import { policyDocx as docxFrom } from './docx.js';

/**
 * The free plan's deliverable: a complete AI governance policy for the organisation.
 *
 * The structure follows the product owner's reference policy template section by section and
 * clause by clause (document control, purpose, scope, definitions, principles, governance and
 * RACI, four-tier risk classification, ten-step lifecycle, acceptable use of generative AI, data
 * protection and cybersecurity, third-party AI, entity-specific requirements, oversight /
 * incidents / training / compliance, and Annexes A-C). The content is tailored to the
 * organisation's sector, size, headquarters and regions, and every section is mapped to
 * ISO/IEC 42001 so the policy is ready for certification work.
 *
 * Items in [brackets] are for the organisation to confirm. It is a starting draft, not legal advice.
 */

/* ───────────── sector profiles: the examples and risks that change by business ───────────── */

const GENERIC = {
  word: '',
  ops: 'operations, products and support functions',
  goal: 'safer, faster and more competitive',
  assets: 'confidential business information, customer data and personal data',
  critical: 'core business systems',
  criticalShort: 'core systems',
  criticalDef: 'Systems the business cannot run without, or whose failure could harm people: production, payment, safety and control systems.',
  confidential: 'strategy, pricing, bids, contracts, source code, product designs and personal data',
  ml: 'forecasting, pricing, fraud and anomaly detection, recommendations',
  vision: 'document processing, image analysis and security systems',
  product: 'AI features inside products or services supplied to customers',
  high: 'AI that makes or materially shapes decisions about people (hiring, promotion, performance, dismissal, access to services); AI that controls safety-relevant or critical systems; AI agents that can commit the organisation (orders, payments, contract terms); AI in products supplied to critical-infrastructure customers',
  limited: 'Customer- or supplier-facing chatbots; AI-generated marketing content; demand and sales forecasting; AI that flags (not decides) exceptions for a person to review',
  restrictedOutput: 'any output used in a regulatory filing, financial statement, safety record, technical submission, contract or tender response',
  evidence: 'certificates, inspection or audit records, signatures or any compliance evidence',
  refs: 'laws, standards and regulator guidance',
  uses: 'Forecasting; customer service assistants; document drafting and review; analytics',
  risks: 'Wrong outputs acted on; leakage of confidential data; unfair outcomes for customers or staff',
  reqs: 'AI may recommend but a person approves material decisions; confidential data only in approved tools; customer-facing AI is disclosed',
  providerExample: 'analytics or assistant features sold to customers',
  sensitiveCustomers: 'customers in critical infrastructure',
  benefit: 'safety, quality, customer experience and working conditions',
  reliability: 'AI that touches product quality, customer outcomes or safety',
  software: 'office suite, ERP, CRM, HR and collaboration tools',
};

const SECTORS = {
  manufacturing: {
    word: 'manufacturing and industrial', ops: 'factories, engineering and support functions',
    assets: 'designs, customer data, personal data and operational technology (OT)', critical: 'operational technology (OT)', criticalShort: 'OT',
    criticalDef: 'Operational technology: control systems, PLCs, SCADA, test bays and production equipment.',
    confidential: 'designs, drawings, test data, pricing, bids, contracts, source code and personal data',
    ml: 'forecasting, predictive maintenance, quality inspection, pricing', vision: 'computer vision and sensor analytics on the shop floor, in test bays and in security systems',
    high: 'AI that affects product safety or conformity (test pass/fail, design calculations); AI that writes to or controls OT or test equipment; AI used in hiring, promotion, performance or dismissal; AI agents that can commit the organisation (orders, payments, contract terms); AI in products supplied to utilities or critical-infrastructure customers',
    limited: 'Customer- or supplier-facing chatbots; AI-generated marketing content; demand and sales forecasting; predictive maintenance advice; visual quality inspection that flags (not rejects) parts',
    restrictedOutput: 'any output used in a design calculation, test result, quality record, technical submittal or tender response',
    evidence: 'test certificates, inspection records, signatures or any compliance evidence', refs: 'standards references (for example IEC, IEEE, ISO and national standards)',
    uses: 'Demand forecasting; quote and BOM automation; visual inspection; predictive maintenance of production lines; design optimisation; configurators and drawing generation',
    risks: 'Wrong quotes, BOMs or drawings; defects passed by AI inspection; safety impact of design errors; integrity of test records; leakage of licensed designs',
    reqs: 'AI may flag but not finally reject or release product without human sign-off; AI-generated drawings or calculations are checked and signed by a qualified engineer; design and test uses are High-risk by default; AI never creates or alters test certificates; results are reproducible and logged; licensed and partner IP never enters external AI tools',
    providerExample: 'condition-monitoring analytics supplied with equipment', benefit: 'safety, quality, energy use and working conditions',
    reliability: 'AI that touches product quality, plant safety or critical infrastructure', software: 'office suite, ERP, CRM, PLM, CAD and MES',
  },
  energy: {
    word: 'energy and utilities', ops: 'plants, networks, field operations and support functions',
    assets: 'network data, customer data, personal data and operational technology (OT)', critical: 'operational technology (OT)', criticalShort: 'OT',
    criticalDef: 'Operational technology: control systems, SCADA, protection systems, plant and grid equipment.',
    confidential: 'network models, asset data, trading positions, tariffs, contracts, source code and personal data',
    ml: 'load and price forecasting, predictive maintenance, outage prediction, trading analytics', vision: 'drone and camera inspection of assets, site security and safety monitoring',
    high: 'AI that writes to or controls OT, grid or plant equipment; AI that affects safety or supply reliability; AI used in hiring, promotion, performance or dismissal; AI that decides customer disconnection, credit or tariffs; AI agents that can commit the organisation (trades, orders, payments)',
    limited: 'Customer chatbots; AI-generated customer communications; demand forecasting; predictive maintenance advice; inspection analytics that flag (not decide) defects',
    restrictedOutput: 'any output used in a safety case, regulatory filing, grid operation decision, trading decision or tender response',
    evidence: 'inspection records, safety certificates, meter or emissions data, signatures or any compliance evidence', refs: 'grid codes, safety standards and regulator guidance',
    uses: 'Load forecasting; predictive maintenance; asset inspection; outage management; customer service; energy trading analytics',
    risks: 'Safety or supply-reliability impact; cyber-physical attacks through AI; unfair treatment of vulnerable customers; market-conduct breaches',
    reqs: 'OT and grid uses are High-risk by default; no AI writes to OT without segregated architecture and human approval; vulnerable-customer decisions need human review; trading AI stays within approved limits',
    providerExample: 'energy-management analytics supplied to customers', sensitiveCustomers: 'critical-infrastructure customers',
    benefit: 'safety, reliability, energy efficiency and emissions', reliability: 'AI that touches plant safety, supply reliability or the grid', software: 'office suite, ERP, CRM, asset-management and GIS tools',
  },
  financial: {
    word: 'financial services', ops: 'customer services, risk, operations and support functions',
    assets: 'customer financial data, personal data and core banking and payment systems', critical: 'core banking, payment and trading systems', criticalShort: 'core financial systems',
    criticalDef: 'Core banking, payment, trading and settlement systems and the infrastructure they run on.',
    confidential: 'customer account and transaction data, credit files, trading positions, pricing, models, source code and personal data',
    ml: 'credit scoring, fraud and AML detection, pricing, forecasting, trading', vision: 'identity verification, document and cheque processing, and security systems',
    high: 'AI that decides or materially shapes credit, lending, insurance pricing or claims; AI used for identity verification or AML decisions; AI used in hiring, promotion, performance or dismissal; AI agents that can move money, trade or change customer terms',
    limited: 'Customer chatbots and virtual assistants; AI-generated marketing; fraud alerts that a person reviews; forecasting; complaint triage',
    restrictedOutput: 'any output used in a credit decision, regulatory report, financial statement, investment advice or customer communication about terms',
    evidence: 'regulatory returns, audit evidence, KYC records, signatures or any compliance evidence', refs: 'regulations, prudential rules and accounting standards',
    uses: 'Credit decisioning; fraud and AML monitoring; customer service; advice support; claims handling; spend and risk analytics',
    risks: 'Unfair or unexplainable credit and pricing decisions; model risk; market abuse; mis-selling; leakage of customer financial data',
    reqs: 'Credit, pricing and claims models follow model-risk management and are High-risk; customers can get an explanation and a human review; advice generated with AI is reviewed by a qualified person',
    providerExample: 'AI-driven advice or scoring offered to customers', sensitiveCustomers: 'vulnerable customers', benefit: 'fair outcomes, fraud prevention, service quality and working conditions',
    reliability: 'AI that touches customer outcomes, financial reporting or market integrity', software: 'office suite, core banking, CRM, HR and collaboration tools',
  },
  healthcare: {
    word: 'healthcare and life sciences', ops: 'clinical, research, operations and support functions',
    assets: 'patient data, research data, personal data and clinical systems and medical devices', critical: 'clinical systems and medical devices', criticalShort: 'clinical systems',
    criticalDef: 'Clinical systems, medical devices, laboratory systems and the infrastructure they run on.',
    confidential: 'patient records, trial data, research results, formulations, pricing, contracts, source code and personal data',
    ml: 'diagnostic support, patient-flow forecasting, drug discovery, claims and fraud analytics', vision: 'medical imaging analysis, pathology, and security systems',
    high: 'AI that supports diagnosis, triage or treatment; AI that is or is part of a medical device; AI used in patient eligibility or access to care; AI used in hiring, promotion, performance or dismissal; AI agents that can order, prescribe or change records',
    limited: 'Patient-facing chatbots for non-clinical questions; AI-generated patient communications; scheduling and capacity forecasting; documentation assistants with clinician review',
    restrictedOutput: 'any output used in a clinical decision, medical record, regulatory submission, trial report or safety report',
    evidence: 'clinical records, trial data, batch records, signatures or any compliance evidence', refs: 'clinical guidelines, medical-device rules and regulator guidance',
    uses: 'Imaging and diagnostic support; clinical documentation; scheduling; research and drug discovery; claims processing',
    risks: 'Patient harm from wrong outputs; bias across patient groups; breaches of health data; medical-device non-compliance',
    reqs: 'Clinical uses are High-risk and need clinician sign-off; AI that meets the medical-device definition follows device regulation; health data only in approved, in-region environments',
    providerExample: 'diagnostic or monitoring software supplied to providers', sensitiveCustomers: 'patients and vulnerable people', benefit: 'patient safety, outcomes, access and working conditions',
    reliability: 'AI that touches patient safety or clinical decisions', software: 'office suite, EHR, ERP, CRM and collaboration tools',
  },
  public: {
    word: 'public sector', ops: 'public services, operations and support functions', goal: 'better, fairer and more efficient',
    assets: 'citizen data, personal data and critical public systems', critical: 'critical public systems', criticalShort: 'critical systems',
    criticalDef: 'Systems that deliver essential public services or whose failure could harm citizens.',
    confidential: 'citizen records, case files, procurement data, policy drafts, source code and personal data',
    ml: 'demand forecasting, fraud and error detection, case prioritisation', vision: 'document processing, CCTV analytics and security systems',
    high: 'AI that decides or materially shapes eligibility for benefits or services, enforcement, inspections or case outcomes; biometric identification; AI used in hiring, promotion, performance or dismissal; AI agents that can take decisions on behalf of the organisation',
    limited: 'Citizen-facing chatbots; AI-generated public communications; forecasting; case triage that a person reviews',
    restrictedOutput: 'any output used in a decision about a citizen, a policy paper, a procurement decision or a legal document',
    evidence: 'case records, decision letters, audit evidence, signatures or any compliance evidence', refs: 'laws, government standards and guidance',
    uses: 'Citizen service assistants; case triage; fraud and error detection; document processing; policy research',
    risks: 'Unlawful or unfair decisions about citizens; loss of public trust; breaches of citizen data',
    reqs: 'Decisions about citizens are always made or confirmed by a person; algorithmic impact assessments are published where required; citizens can ask for an explanation and review',
    providerExample: 'AI services offered to other public bodies or citizens', sensitiveCustomers: 'vulnerable citizens', benefit: 'service quality, fairness, access and working conditions',
    reliability: 'AI that touches decisions about citizens or public safety', software: 'office suite, case-management, ERP, HR and collaboration tools',
  },
  technology: {
    word: 'technology', ops: 'products, engineering and support functions',
    assets: 'source code, customer data, personal data and production platforms', critical: 'production platforms and infrastructure', criticalShort: 'production systems',
    criticalDef: 'Production platforms, cloud infrastructure, CI/CD pipelines and systems that serve customers.',
    confidential: 'source code, model weights, product roadmaps, customer data, pricing, contracts and personal data',
    ml: 'recommendation, ranking, fraud and abuse detection, forecasting', vision: 'content moderation, identity verification and security systems',
    high: 'AI that decides or materially shapes outcomes for users (access, eligibility, moderation with legal effect); AI that can change production systems; AI used in hiring, promotion, performance or dismissal; AI agents with write access to code, infrastructure or customer data; AI in products supplied to regulated or critical-infrastructure customers',
    limited: 'Customer-facing chatbots; AI-generated marketing and documentation; forecasting; coding assistants with review; abuse detection that a person reviews',
    restrictedOutput: 'any output shipped to production, used in a security decision, customer contract or regulatory response',
    evidence: 'security attestations, audit logs, test results, signatures or any compliance evidence', refs: 'API documentation, security advisories and standards',
    uses: 'Coding assistants; AI features in products; support automation; analytics; security operations',
    risks: 'Vulnerable or licensed code entering products; leakage of customer data or code; harmful AI features in products',
    reqs: 'AI-written code is reviewed and scanned before merge; product AI features follow this lifecycle as provider; customer data is never used to train models without consent',
    providerExample: 'AI features in software sold to customers', benefit: 'product quality, security, customer value and working conditions',
    reliability: 'AI that touches production systems or customer outcomes', software: 'office suite, developer tools, CRM, HR and collaboration tools',
  },
  retail: {
    word: 'retail and consumer', ops: 'stores, e-commerce, supply chain and support functions',
    confidential: 'customer data, loyalty data, pricing, supplier terms, contracts, source code and personal data',
    ml: 'demand forecasting, pricing, personalisation, fraud detection', vision: 'store analytics, loss prevention and security systems',
    high: 'AI that decides credit, eligibility or individual prices for consumers; biometric identification in stores; AI used in hiring, promotion, performance, scheduling or dismissal; AI agents that can commit the organisation (orders, payments, supplier terms)',
    limited: 'Customer chatbots; AI-generated product content and marketing; personalised recommendations; demand forecasting',
    uses: 'Demand forecasting; dynamic pricing; personalisation; customer service; store analytics; workforce scheduling',
    risks: 'Manipulative or discriminatory personalisation and pricing; consumer-law breaches; misuse of customer data',
    reqs: 'Personalisation and pricing respect consumer law and do not exploit vulnerabilities; AI-generated product claims are checked; store cameras do not use facial recognition without approval',
    benefit: 'customer experience, waste reduction and working conditions',
  },
  telecoms: {
    word: 'telecoms and media', ops: 'networks, content, customer services and support functions',
    assets: 'subscriber data, content rights, personal data and network systems', critical: 'network and broadcast systems', criticalShort: 'network systems',
    criticalDef: 'Core network, broadcast and service platforms and their management systems.',
    confidential: 'subscriber data, traffic data, content rights, network plans, pricing, contracts and personal data',
    ml: 'network optimisation, churn prediction, fraud detection, recommendations', vision: 'content moderation, site inspection and security systems',
    high: 'AI that changes network configuration; AI that decides customer eligibility or credit; AI used in hiring, promotion, performance or dismissal; AI that generates or alters news content; AI agents that can commit the organisation',
    limited: 'Customer chatbots; AI-generated or AI-edited content (labelled); recommendations; churn and demand forecasting',
    uses: 'Network optimisation; customer service; content recommendation and production; fraud detection',
    risks: 'Network outages; misinformation or deepfakes in content; misuse of traffic and subscriber data',
    reqs: 'AI-generated media is labelled; network changes proposed by AI need engineer approval; traffic data is used only as the law allows',
  },
  education: {
    word: 'education', ops: 'teaching, research, student services and support functions', goal: 'better, fairer and more efficient',
    assets: 'student records, research data and personal data', confidential: 'student records, assessments, research data, contracts, source code and personal data',
    ml: 'student-success analytics, timetabling, forecasting', vision: 'exam proctoring, campus security and document processing',
    high: 'AI that decides or materially shapes admissions, grading, progression or discipline; exam proctoring; AI used in hiring, promotion, performance or dismissal; AI agents that can change student records',
    limited: 'Student-facing chatbots; AI-generated learning content; tutoring assistants; analytics that flag students for support',
    uses: 'Tutoring and learning assistants; admissions support; grading support; student services; research',
    risks: 'Unfair admissions or grading; academic-integrity breaches; misuse of children\'s or student data',
    reqs: 'Grades and admissions are decided by people; extra safeguards for minors; clear rules on AI use in assessed work',
    benefit: 'learning outcomes, access and working conditions', reliability: 'AI that touches assessment, admissions or student welfare',
  },
};
const sectorProfile = (k) => ({ ...GENERIC, ...(SECTORS[k] || {}) });

/* ───────────── policy details: everything the customer fills in, asked in one form ───────────── */

const AI_TOOLS = {
  'm365-copilot': { name: 'Microsoft 365 Copilot', licence: 'Enterprise, SSO', classes: 'Public, Internal', uses: 'Drafting, summarising, translation, meeting notes', who: 'All' },
  'chatgpt-enterprise': { name: 'ChatGPT Enterprise / Team', licence: 'Enterprise, SSO', classes: 'Public, Internal', uses: 'Drafting, summarising, translation, research', who: 'All' },
  'claude-work': { name: 'Claude for Work (Team / Enterprise)', licence: 'Enterprise, SSO', classes: 'Public, Internal', uses: 'Drafting, summarising, translation, analysis', who: 'All' },
  'gemini-workspace': { name: 'Gemini for Google Workspace', licence: 'Enterprise, SSO', classes: 'Public, Internal', uses: 'Drafting, summarising, translation, meeting notes', who: 'All' },
  'github-copilot': { name: 'GitHub Copilot Business / Enterprise', licence: 'Enterprise', classes: 'Public, Internal', uses: 'Code suggestions', who: 'IT, Engineering', cond: 'Code review and scanning before merge' },
};
const DEFAULT_BUSINESS = 'Sales, delivery and customer support';
const asList = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);

/** Saved policy details with defaults, so the policy never needs placeholders. */
export function policyDetails(org) {
  const st = org.settings || {};
  const p = st.policyDetails || {};
  const small = ['xs', 'sm'].includes(st.sizeBand);
  return {
    owner: p.owner || 'Head of Legal & Compliance',
    governingBody: p.governingBody || (small ? 'Senior leadership team' : 'Board of Directors'),
    riskCommittee: p.riskCommittee || (small ? 'Senior leadership team meeting' : 'Audit & Risk Committee'),
    chair: p.chair || 'Chief Executive Officer',
    effective: p.effective || 'On approval',
    isoMonths: p.isoMonths || '24',
    entities: p.entities || '',
    business: p.business || {},
    tools: asList(p.tools),
    otherTools: p.otherTools || '',
    done: !!st.policyDetails,
  };
}

/** The neutral form that collects every detail the policy needs. Prefilled; pressing Create works as is. */
/** The policy-detail questions (also shown on the free plan's setup step 2). */
export function policyQuestions(org) { return policyForm(org).questions; }

export function policyForm(org) {
  const v = policyDetails(org);
  const regions = orgRegions(org).filter((k) => k !== 'global');
  const hq = org.settings?.homeRegion && org.settings.homeRegion !== 'global' ? org.settings.homeRegion : regions[0];
  const opts = (pairs) => pairs.map(([value, label]) => ({ value, label }));
  return {
    id: 'policy-details', title: 'Your AI policy details', submit: 'Create my policy 📜',
    intro: '📜 A few details for your AI governance policy. Everything is pre-filled; change what is different for you.',
    questions: [
      { id: 'owner', type: 'text', label: '👤 Policy owner (role or name and role)', required: true, default: v.owner },
      { id: 'governingBody', type: 'select', label: '🏛️ Who approves the policy and owns AI risk?', required: true, options: opts([['Board of Directors', 'Board of Directors'], ['Senior leadership team', 'Senior leadership team'], ['Owners / partners', 'Owners or partners']]), default: v.governingBody },
      { id: 'riskCommittee', type: 'text', label: '📊 Where the AI risk report goes twice a year', required: true, default: v.riskCommittee },
      { id: 'chair', type: 'text', label: '🪑 Chair of the AI Governance Committee', required: true, default: v.chair },
      { id: 'effective', type: 'text', label: '📅 Effective date', required: true, default: v.effective, placeholder: 'On approval, or a date' },
      { id: 'isoMonths', type: 'select', label: '🏅 Align with ISO/IEC 42001 within', required: true, options: opts([['12', '12 months'], ['18', '18 months'], ['24', '24 months'], ['36', '36 months']]), default: v.isoMonths },
      ...regions.filter((k) => k !== hq).map((k) => ({ id: `business_${k}`, type: 'text', label: `🌍 What you do in ${REGIONS[k]?.name || k}`, required: true, default: v.business[k] || DEFAULT_BUSINESS })),
      { id: 'entities', type: 'textarea', label: '🏢 Subsidiaries or legal entities (one per line: name, country, what it does)', default: v.entities, placeholder: 'Acme Arabia, Saudi Arabia, manufacturing of switchgear' },
      { id: 'tools', type: 'multiselect', label: '🧰 AI tools you have approved (they go in the Approved AI Tools List)', options: Object.entries(AI_TOOLS).map(([value, t]) => ({ value, label: t.name })), default: v.tools },
      { id: 'otherTools', type: 'text', label: '➕ Other approved AI tools (comma separated)', default: v.otherTools },
    ],
  };
}

/** Validate and save the answers. Returns { errors } or { details }. */
export function savePolicyDetails(org, answers) {
  const errors = {};
  for (const k of ['owner', 'riskCommittee', 'chair', 'effective']) if (!String(answers[k] ?? '').trim()) errors[k] = 'Required';
  if (Object.keys(errors).length) return { errors };
  const business = {};
  for (const [k, val] of Object.entries(answers)) if (k.startsWith('business_') && String(val).trim()) business[k.slice(9)] = String(val).trim();
  org.settings = org.settings || {};
  org.settings.policyDetails = {
    owner: answers.owner.trim(), governingBody: answers.governingBody || 'Board of Directors', riskCommittee: answers.riskCommittee.trim(), chair: answers.chair.trim(),
    effective: answers.effective.trim(), isoMonths: String(answers.isoMonths || '24'), entities: String(answers.entities || '').trim(), business,
    tools: asList(answers.tools).filter((t) => AI_TOOLS[t]), otherTools: String(answers.otherTools || '').trim(),
  };
  return { details: org.settings.policyDetails };
}

/** 'Acme Arabia, Saudi Arabia, switchgear' lines -> [{ name, country, business, region }] */
function parseEntities(text) {
  return String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name, country = '', ...rest] = l.split(',').map((x) => x.trim());
    const c = country.toLowerCase();
    const region = Object.keys(REGIONS).find((k) => k !== 'global' && (REGIONS[k].name.toLowerCase() === c || REGIONS[k].code.toLowerCase() === c || (REGIONS[k].iso2 || []).some((i) => i.toLowerCase() === c))) || null;
    return { name, country: country || 'Not stated', business: rest.join(', ') || 'Not stated', region };
  });
}

/* ───────────── region profiles: the laws and duties that change by country ───────────── */

const RP = {
  sa: { privacy: 'PDPL', privacyFull: 'the Personal Data Protection Law (PDPL) and its implementing and transfer regulations', cyber: 'NCA ECC', cyberFull: 'the NCA Essential Cybersecurity Controls and, where applicable, the OT Cybersecurity Controls', ai: 'SDAIA', langs: ['Arabic'], values: true,
    risks: 'Draft AI rules becoming binding in phases; PDPL limits on transfers abroad', reqs: 'Apply the SDAIA AI Ethics Principles and prepare for the Responsible AI Policy (risk tiers, registration, ethics badge, audits); PDPL transfer rules for personal data leaving the Kingdom; NCA ECC for AI hosting; Arabic disclosures where customers expect them',
    refs: [['SDAIA AI Ethics Principles (2023) and Generative AI Guidelines (2024)'], ['SDAIA National AI Risk Management Framework; draft Responsible AI Policy (consultation, 2026)'], ['Personal Data Protection Law (PDPL) and implementing regulations'], ['NCA Essential Cybersecurity Controls; OT Cybersecurity Controls']] },
  ae: { privacy: 'UAE PDPL / DIFC DPL', privacyFull: 'the UAE Personal Data Protection Law (Federal Decree-Law 45 of 2021) and, in the free zones, the DIFC and ADGM data protection laws', cyber: 'UAE IA Standards', cyberFull: 'the UAE Information Assurance Standards and emirate-level cybersecurity rules', ai: 'UAE AI Charter', langs: ['Arabic'], values: true,
    risks: 'Different rules onshore and in the DIFC / ADGM free zones', reqs: 'Apply the UAE Charter for the Development and Use of AI; DIFC Regulation 10 duties for autonomous and semi-autonomous systems that process personal data in the DIFC; the data protection law of the zone concerned',
    refs: [['UAE Charter for the Development and Use of AI (2024)'], ['DIFC Data Protection Regulations, Regulation 10 (autonomous systems)'], ['UAE PDPL (Federal Decree-Law 45/2021); DIFC Data Protection Law 2020; ADGM Data Protection Regulations 2021'], ['UAE Information Assurance Standards']] },
  eu: { privacy: 'GDPR', privacyFull: 'the GDPR and national data protection law', cyber: 'NIS2', cyberFull: 'NIS2 as implemented nationally', ai: 'EU AI Act', langs: ['French', 'German', 'Spanish', 'Italian', 'Dutch'],
    risks: 'EU AI Act, GDPR and NIS2 obligations; works-council rules on monitoring employees', reqs: 'Maintain an EU AI Act inventory and AI-literacy training (Art. 4); screen for prohibited practices (Art. 5); consult employee representatives or works councils before AI that monitors or evaluates staff; label AI-generated content as required (Art. 50); assess provider duties for AI placed on the EU market',
    refs: [['EU AI Act (Regulation (EU) 2024/1689), as amended by the Digital Omnibus on AI'], ['GDPR; NIS2 as implemented nationally']] },
  uk: { privacy: 'UK GDPR', privacyFull: 'the UK GDPR and Data Protection Act 2018, as amended by the Data (Use and Access) Act 2025', cyber: 'NIS Regulations', cyberFull: 'the NIS Regulations 2018 and the Cyber Essentials scheme', ai: 'UK AI principles', langs: [],
    risks: 'Regulator-led enforcement through existing law; automated-decision safeguards', reqs: 'Apply the five UK AI principles as interpreted by the ICO, FCA, CMA and other sector regulators; safeguards and human review for significant automated decisions; DPIA before AI processes personal data at scale',
    refs: [['UK AI regulation principles (2023) and sector regulator guidance'], ['UK GDPR and Data Protection Act 2018, as amended by the Data (Use and Access) Act 2025'], ['NIS Regulations 2018']] },
  us: { privacy: 'US state privacy laws', privacyFull: 'applicable state privacy laws (for example the CCPA/CPRA) and sector laws (for example HIPAA, GLBA and FCRA)', cyber: 'NIST CSF', cyberFull: 'the NIST Cybersecurity Framework 2.0 and sector cybersecurity rules', ai: 'US federal and state AI laws', langs: ['Spanish'],
    risks: 'A patchwork of state AI laws; discrimination claims; FTC action on deceptive AI', reqs: 'Bias audits and notices for automated employment decision tools (NYC Local Law 144, Illinois); impact assessments and consumer notices for high-risk AI in consequential decisions (Colorado AI Act); generative-AI disclosures (Utah, California); no deceptive AI claims (FTC Act §5)',
    refs: [['US federal AI policy and FTC Act §5; Colorado AI Act; California AI laws; NYC Local Law 144; Texas TRAIGA; Illinois HB 3773; Utah AI Policy Act'], ['State privacy laws (for example CCPA/CPRA) and sector laws'], ['NIST Cybersecurity Framework 2.0']] },
  ca: { privacy: 'PIPEDA / Law 25', privacyFull: 'PIPEDA and provincial privacy laws, including Quebec\'s Law 25', cyber: 'CCCS baseline controls', cyberFull: 'the Canadian Centre for Cyber Security baseline controls', ai: 'Canada AI framework', langs: ['French'],
    risks: 'Provincial rules on automated decisions and AI in hiring', reqs: 'Quebec Law 25 notice and human review for automated decisions; disclosure of AI in Ontario job postings; the Voluntary Code of Conduct for generative AI; the Directive on Automated Decision-Making for federal public-sector work',
    refs: [['Voluntary Code of Conduct on Advanced Generative AI; Directive on Automated Decision-Making'], ['PIPEDA; Quebec Law 25; Ontario Working for Workers Act (Bill 149)']] },
  br: { privacy: 'LGPD', privacyFull: 'the LGPD and ANPD regulations', cyber: 'ANPD security rules', cyberFull: 'ANPD security regulations and sector cybersecurity rules', ai: 'Brazil AI Bill', langs: ['Portuguese'],
    risks: 'An AI law under debate; LGPD rights on automated decisions', reqs: 'LGPD Art. 20 right to review of automated decisions; data protection impact report (RIPD) for high-risk processing; prepare for the AI Bill (PL 2338/2023) risk classification and algorithmic impact assessments',
    refs: [['Brazil AI Bill (PL 2338/2023, proposed)'], ['LGPD (Law 13,709/2018) and ANPD regulations']] },
  cn: { privacy: 'PIPL', privacyFull: 'the Personal Information Protection Law (PIPL)', cyber: 'CSL / DSL', cyberFull: 'the Cybersecurity Law and Data Security Law', ai: 'China AI rules', langs: ['Chinese'],
    risks: 'Algorithm filing and content rules; limits on data export', reqs: 'File algorithms and generative AI services with the CAC where required; label AI-generated content (from 1 September 2025); security assessment or standard contract for cross-border data transfers; content controls for public-facing generative AI',
    refs: [['Interim Measures for Generative AI Services; algorithm recommendation and deep synthesis rules; AI content labelling measures'], ['PIPL; Cybersecurity Law; Data Security Law']] },
  sg: { privacy: 'PDPA', privacyFull: 'the Personal Data Protection Act (PDPA) and the PDPC advisory guidelines on AI', cyber: 'Cybersecurity Act', cyberFull: 'the Cybersecurity Act 2018', ai: 'Singapore Model Framework', langs: ['Chinese', 'Malay', 'Tamil'],
    risks: 'Voluntary frameworks that regulators and customers expect', reqs: 'Apply the Model AI Governance Framework (traditional, generative and agentic AI) and test with AI Verify where practical; PDPC guidelines on personal data in AI systems; MAS FEAT principles in financial services',
    refs: [['Model AI Governance Frameworks and AI Verify'], ['PDPA and PDPC Advisory Guidelines on AI; Cybersecurity Act 2018']] },
  in: { privacy: 'DPDP Act', privacyFull: 'the Digital Personal Data Protection Act 2023 and DPDP Rules 2025', cyber: 'CERT-In Directions', cyberFull: 'the IT Act 2000 and CERT-In Directions (incident reporting within 6 hours)', ai: 'India AI framework', langs: ['Hindi'],
    risks: 'Consent duties under the DPDP Act; labelling of synthetic content', reqs: 'Follow the India AI Governance Guidelines; DPDP consent and notice for personal data; label synthetically generated information under the IT Rules; report cyber incidents to CERT-In within 6 hours',
    refs: [['India AI Governance Guidelines (2025); IT Rules on synthetically generated information'], ['DPDP Act 2023 and Rules 2025; IT Act 2000; CERT-In Directions']] },
  jp: { privacy: 'APPI', privacyFull: 'the Act on the Protection of Personal Information (APPI)', cyber: 'Cybersecurity Basic Act', cyberFull: 'the Basic Act on Cybersecurity and sector guidelines', ai: 'Japan AI Act', langs: ['Japanese'],
    risks: 'Soft-law expectations; APPI rules on transfers', reqs: 'Follow the AI Promotion Act and the AI Guidelines for Business; APPI rules for personal data used in AI and cross-border transfers; cooperate with government AI investigations',
    refs: [['AI Promotion Act (2025) and AI Guidelines for Business'], ['APPI; Basic Act on Cybersecurity']] },
  kr: { privacy: 'PIPA', privacyFull: 'the Personal Information Protection Act (PIPA)', cyber: 'Network Act / ISMS-P', cyberFull: 'the Network Act and ISMS-P certification requirements', ai: 'Korea AI Basic Act', langs: ['Korean'],
    risks: 'High-impact AI duties under the AI Basic Act', reqs: 'Identify high-impact AI and meet risk-management, explanation and human-oversight duties under the AI Basic Act (from 22 January 2026); notify users of generative AI and label outputs; appoint a domestic representative where required; PIPA rules on automated decisions',
    refs: [['Korea AI Basic Act (2026) and enforcement decree'], ['PIPA; Network Act; ISMS-P']] },
  global: { privacy: 'local data protection law', privacyFull: 'the data protection law of each country concerned', cyber: 'ISO/IEC 27001', cyberFull: 'ISO/IEC 27001 good practice', ai: 'local AI rules', langs: [],
    risks: 'Rules that differ by country and change quickly', reqs: 'Apply this policy in full wherever no specific AI law exists; follow local data protection, consumer and employment law', refs: [] },
};
const rp = (k) => RP[k] || RP.global;
const rname = (k) => REGIONS[k]?.name || k;
/** Region name as used mid-sentence: 'the European Union', 'Saudi Arabia'. */
const rthe = (k) => (['eu', 'ae', 'uk', 'us'].includes(k) ? `the ${rname(k)}` : rname(k));
const rcode = (k) => REGIONS[k]?.code || String(k).toUpperCase();
const listJoin = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

const TIER_NAME = { prohibited: 'Prohibited', high: 'High', limited: 'Limited', minimal: 'Low', framework: 'Low' };
const STATUS_WORD = { draft: 'a consultation draft', proposed: 'proposed and under debate', 'phasing-in': 'phasing in', voluntary: 'voluntary', 'in-force': 'in force' };

/* ───────────── the document ───────────── */

/**
 * The full policy as structured content. Blocks: {p}, {ul}, {ol:[{lead, text, ul?}]}, {h}, {table:{head, rows, note?}},
 * {diagram:'governance'}. Inline **bold** is allowed in text.
 */
export function policyDocument(org, { now = new Date() } = {}) {
  const st = org.settings || {};
  const S = sectorProfile(st.sector);
  const P = policyDetails(org);
  const entities = parseEntities(P.entities);
  const name = org.name;
  const regions = orgRegions(org);
  const real = regions.filter((k) => k !== 'global');
  const hq = st.homeRegion && st.homeRegion !== 'global' ? st.homeRegion : real[0] || 'global';
  const ordered = [hq, ...real.filter((k) => k !== hq)];
  const chosen = Array.isArray(st.laws) ? new Set(st.laws) : null; // the laws the customer selected in setup
  const laws = [...new Set(regions.flatMap((k) => REGIONS[k]?.regs || []))].map(getRegulation).filter(Boolean).filter((r) => !r.optIn && (!chosen || chosen.has(r.id)));
  const nist = !Array.isArray(st.frameworks) || st.frameworks.includes('nist-ai-rmf');
  const abbr = (name.match(/\b[A-Za-z0-9]/g) || ['ORG']).join('').toUpperCase().slice(0, 5);
  const has = (k) => regions.includes(k);
  const anyValues = real.some((k) => rp(k).values);
  const langs = [...new Set(['English', ...ordered.flatMap((k) => rp(k).langs)])];
  const board = P.governingBody;
  const committee = 'AI Governance Committee (AIGC)';
  const lead = real.length > 1 ? 'Regional AI Lead' : 'Business AI Lead';
  const crit = S.criticalShort;

  const prohibited = new Set();
  for (const r of laws) for (const o of r.obligations) if (/prohibit|ban|must not|do not deploy/i.test(`${o.title} ${o.detail || ''}`)) prohibited.add(`${o.title} (${r.shortName})`);

  // A region's AI-specific regime is left out when the customer deselected all of its laws in setup.
  const aiOn = (k) => !chosen || !(REGIONS[k]?.regs || []).some((id) => getRegulation(id) && !getRegulation(id).optIn) || (REGIONS[k]?.regs || []).some((id) => chosen.has(id));
  const regimes = (k) => [...(aiOn(k) ? [rp(k).ai] : []), rp(k).privacy, rp(k).cyber].join(', ');
  const regionReqs = (k) => (aiOn(k) ? rp(k).reqs : rp(k).reqs.split('; ').slice(1).filter((c) => !/AI Act|\(Art\.|AI Charter|AI Basic Act|AI Bill|AI Promotion Act|Model AI Governance|AI Governance Guidelines|AI Ethics Principles/.test(c)).join('; ') || 'Follow local data protection, consumer and employment law');
  const principleSource = hq === 'sa' ? 'the seven principles of SDAIA\'s AI Ethics Principles' : hq === 'ae' ? 'seven principles consistent with the UAE Charter for the Development and Use of AI' : hq === 'eu' ? 'seven principles consistent with the EU Ethics Guidelines for Trustworthy AI' : 'seven principles consistent with the OECD AI Principles';
  const tierAlign = [
    has('sa') && 'SDAIA\'s National AI Risk Management Framework', has('eu') && 'the EU AI Act\'s risk categories', has('kr') && 'the Korea AI Basic Act\'s high-impact AI', has('br') && 'the risk levels of Brazil\'s AI Bill', has('us') && 'the Colorado AI Act\'s high-risk systems', 'the NIST AI RMF and ISO/IEC 23894',
  ].filter(Boolean);

  const watch = laws.filter((r) => ['draft', 'proposed', 'phasing-in'].includes(r.status)).map((r) => {
    const next = (r.keyDates || []).find((d) => d.date >= now.toISOString().slice(0, 10));
    return `**${r.shortName}** (${rname(Object.keys(REGIONS).find((k) => REGIONS[k].regs?.includes(r.id)) || 'global')}) is ${STATUS_WORD[r.status]}${next ? `; next milestone: ${next.label.replace(/\*$/, '')} (${next.date})` : ''}.${r.datesNote ? ` ${r.datesNote.replace(/^\*/, '')}` : ''}`;
  });

  const register = (org.systems || []).slice(0, 12).map((s, i) => {
    let tier = 'Low';
    try { tier = TIER_NAME[assessSystem(org, s).topTier] || 'Low'; } catch { /* unassessed */ }
    const approver = tier === 'High' ? 'AIGC' : tier === 'Limited' ? lead : 'AI Governance Office';
    return [`AI-${rcode(hq)}-${String(i + 1).padStart(3, '0')}`, name, s.name, s.ownerName || 'Named in gaic.now', s.vendor || 'Recorded in gaic.now', s.profile?.flags?.personalData ? 'Restricted (personal data)' : 'Internal', tier, s.review?.decidedAt ? `${approver}, ${s.review.decidedAt.slice(0, 10)}` : approver, tier === 'High' ? 'Quarterly' : 'Annually', s.review?.status === 'approved' ? 'Live' : s.review ? 'In review' : 'Registered'];
  });

  const tools = [...P.tools.map((t) => AI_TOOLS[t]).filter(Boolean), ...asList(P.otherTools).map((n) => ({ name: n, licence: 'Enterprise', classes: 'Public, Internal', uses: 'As approved by the AI Governance Office', who: 'All' }))];
  const regRows = register.length ? register : tools.map((t, i) => [`AI-GRP-${String(i + 1).padStart(3, '0')}`, name, `${t.uses} with ${t.name}`, 'AI Governance Office', t.name, t.classes, 'Low', 'AI Governance Office, on policy approval', '12 months after approval', 'Live']);

  const sections = [
    { id: 'document-control', title: 'Document control', iso: '7.5 · A.2.4', blocks: [
      { p: `This is a draft for approval by the ${board}. It was prepared from the details ${name} gave in gaic.now.` },
      { table: { head: ['Field', 'Value'], rows: [
        ['Policy ID', `${abbr}-GRP-POL-AI-001`], ['Version', 'Draft for approval'], ['Policy owner', P.owner], ['Approved by', `${board} (date recorded on approval)`],
        ['Applies to', `${name} and every entity it controls (Section 3)`], ['Effective date', P.effective],
        ['Review cycle', 'At least every 12 months, and within 90 days of a material regulatory change'], ['Classification', 'Internal'],
        ['Related policies', 'Information Security, Data Classification, Data Protection & Privacy, Third-Party Risk, Acceptable Use, Records Retention, Code of Conduct'],
      ] } },
    ] },
    { id: 'purpose', title: 'Purpose and policy statement', iso: '5.2 · A.2.2', blocks: [
      { p: `${name} will use artificial intelligence to make its ${S.ops} ${S.goal}, and only in ways that are lawful, secure, explainable and under human control.` },
      { p: `This policy sets one organisation-wide standard so that every part of ${name}:` },
      { ul: [
        'adopts AI deliberately, through a single register and risk-based approval;',
        `protects ${name}'s ${S.assets};`,
        'keeps a named human accountable for every AI system and every AI-assisted decision;',
        `complies with the AI, data protection and cybersecurity rules of each country where it operates, starting with ${listJoin(ordered.map(rthe))};`,
        'can show customers, regulators and auditors how its AI is governed.',
      ] },
      { p: 'Where a local law is stricter than this policy, the local law prevails. Where this policy is stricter, this policy prevails.' },
    ] },
    { id: 'scope', title: 'Scope', iso: '4.1 · 4.3', blocks: [
      { p: `This policy applies to ${name} and every entity it controls, including any company acquired or formed later.` },
      { table: { head: ['Entity', 'Country', 'Business', 'Main regimes in scope'], rows: [
        ...ordered.map((k, i) => [i === 0 ? `${name}${real.length > 1 ? ' (headquarters)' : ''}` : `${name}, operations in ${rthe(k)}`, rname(k), i === 0 ? `${S.word ? `${S.word[0].toUpperCase()}${S.word.slice(1)}` : 'Core business'}${real.length > 1 ? '; management and shared services' : ''}` : P.business[k] || DEFAULT_BUSINESS, regimes(k)]),
        ...entities.map((e) => [e.name, e.country, e.business, e.region ? regimes(e.region) : 'Local AI, data protection and cybersecurity law']),
      ] } },
      { p: `**People.** All directors, employees, contractors, interns, consultants and third parties who use, build, buy or manage AI on ${name}'s behalf or with ${name} data.` },
      { p: '**Technology.** Any AI system, whatever its source or cost:' },
      { ul: [
        'generative AI tools and assistants (public, enterprise or embedded in software such as office suites, ERP, CRM or design tools);',
        `machine-learning and analytics models (${S.ml});`,
        `${S.vision};`,
        `AI agents that can take actions in ${name} systems;`,
        `${S.product.replace('customers', `customers of ${name}`)}.`,
      ] },
      { p: '**Out of scope.** Conventional rule-based automation and fixed-logic control systems with no learned component. If in doubt, register it and let the AI Governance Office decide.' },
    ] },
    { id: 'definitions', title: 'Definitions', iso: '3 · 4.1', blocks: [
      { table: { head: ['Term', 'Meaning in this policy'], rows: [
        ['AI system', 'A machine-based system that, for given objectives, infers from inputs how to produce outputs such as predictions, content, recommendations or decisions.'],
        ['Generative AI', 'AI that creates text, code, images, audio, video or designs from prompts.'],
        ['AI agent', 'An AI system that can plan and execute actions in other systems (send, order, change, approve) with limited human input.'],
        ['Provider', 'The party that develops an AI system or places it on the market under its own name.'],
        ['Deployer', `The party that uses an AI system under its authority. Most ${name} uses make ${name} a deployer.`],
        ['AI Owner', 'The named business manager accountable for an AI system\'s purpose, risk and outcomes.'],
        ['Approved AI tool', 'A tool listed in the Approved AI Tools List (Annex B) for stated data classes and uses.'],
        ['Shadow AI', `Any AI tool or feature used for ${name} work that is not approved or registered.`],
        ['Human-in-the-loop', 'A qualified person reviews and approves each output before it takes effect.'],
        ['Human-on-the-loop', 'A person monitors the system and can intervene or stop it, without approving each output.'],
        ['Confidential data', `${name} data classified Confidential or above, including ${S.confidential}.`],
        [crit === 'OT' ? 'OT' : `${crit[0].toUpperCase()}${crit.slice(1)}`, S.criticalDef],
        ['AI incident', 'Any event where an AI system causes or nearly causes harm, a data leak, a safety or quality failure, a legal breach or a materially wrong decision.'],
      ] } },
    ] },
    { id: 'principles', title: 'Guiding principles', iso: '5.2 · 6.2 · A.2.2', blocks: [
      { p: `${name} adopts ${principleSource} as its principles${hq !== 'sa' && has('sa') ? ' (they match SDAIA\'s AI Ethics Principles for its Saudi operations)' : ''}, and applies them through ISO/IEC 42001 (AI management system)${nist ? ' and the NIST AI Risk Management Framework' : ''}. Each principle below has a test that every AI system must pass.` },
      { table: { head: ['Principle', `What it means at ${name}`, 'The test'], rows: [
        ['Integrity and fairness', 'AI must not discriminate against employees, candidates, suppliers or customers.', 'Has the system been checked for bias where it affects people?'],
        ['Privacy and security', 'AI is secured like any critical system and uses the minimum data needed.', 'Is data classified, minimised and protected, and is the tool approved for that class?'],
        ['Humanity', 'AI supports people\'s judgment; it does not replace accountability.', 'Can a person understand, override and stop it?'],
        ['Social and environmental benefit', `AI should improve ${S.benefit}.`, 'Is the benefit stated and measured?'],
        ['Reliability and safety', `${S.reliability[0].toUpperCase()}${S.reliability.slice(1)} must be proven before use.`, 'Has it been tested against defined acceptance criteria?'],
        ['Transparency and explainability', 'People know when AI is involved and can get an explanation of material outputs.', 'Is AI use disclosed and documented?'],
        ['Accountability and responsibility', `A named owner answers for every system. ${name}, not the tool, is responsible for outcomes.`, 'Is there an AI Owner in the register?'],
      ] } },
    ] },
    { id: 'governance', title: 'Governance and roles', iso: '5.1 · 5.3 · A.3.2', blocks: [
      { p: `The ${board} owns AI risk; an AI Governance Committee runs it; ${real.length > 1 ? 'each region' : 'each business area'} appoints an AI Lead who answers to that committee.${['xs', 'sm'].includes(st.sizeBand) ? ' In a smaller organisation one person may hold several of these roles; the duties still apply.' : ''}` },
      { diagram: 'governance', levels: [board, committee, 'AI Governance Office', `${lead}s`, 'AI Owners', 'All users'] },
      { p: `**${board}** approves this policy and ${name}'s AI risk appetite, and receives an AI risk report at least twice a year through the ${P.riskCommittee}.` },
      { p: `**${committee}** is chaired by the ${P.chair} (or a delegate) and includes the CIO/CDO (secretary), CISO, Head of Legal & Compliance, Data Protection Officer (DPO), CHRO, Head of Internal Audit (observer) and the ${lead}s. It meets at least quarterly and:` },
      { ul: ['approves High-risk AI systems and all exceptions;', 'maintains the AI risk methodology, the Approved AI Tools List and the AI Use Case Register;', 'tracks regulatory change in each country of operation;', 'reviews AI incidents and lessons learned.'] },
      { p: '**AI Governance Office** is a small team under the CIO/CDO that runs the register (kept in gaic.now), triages intake requests, coordinates assessments and reports metrics.' },
      { p: `**${lead}** (${real.length > 1 ? `one each for ${listJoin(ordered.map(rthe))}` : 'one for each business area'}) approves Low-risk use cases locally, keeps the local register entries current and leads local training.` },
      { p: '**AI Owner** is accountable for one AI system end to end: purpose, risk assessment, controls, monitoring and retirement.' },
      { p: '**All users** follow Section 9, protect company data and report incidents.' },
      { table: { head: ['Activity', board.split(' ')[0] === 'Board' ? 'Board' : board.replace(' team', ''), 'AIGC', 'AI Gov. Office', lead, 'AI Owner', 'CISO', 'DPO / Legal'], rows: [
        ['Approve policy and risk appetite', 'A', 'R', 'C', 'C', 'I', 'C', 'C'],
        ['Register a use case', '–', 'I', 'C', 'A', 'R', 'I', 'I'],
        ['Risk-classify a use case', '–', 'A', 'R', 'C', 'R', 'C', 'C'],
        ['Approve Low-risk use', '–', 'I', 'C', 'A', 'R', 'C', 'C'],
        ['Approve High-risk use', 'I', 'A', 'R', 'C', 'R', 'C', 'C'],
        ['Security assessment', '–', 'I', 'C', 'I', 'C', 'A/R', 'I'],
        ['Privacy impact assessment', '–', 'I', 'C', 'I', 'C', 'C', 'A/R'],
        ['Monitor in production', '–', 'I', 'C', 'C', 'A/R', 'C', 'C'],
        ['Handle AI incident', 'I', 'A', 'R', 'C', 'R', 'R', 'R'],
      ], note: 'R = Responsible, A = Accountable, C = Consulted, I = Informed.' } },
    ] },
    { id: 'risk-classification', title: 'AI risk classification', iso: '6.1.2 · 6.1.4 · A.5', blocks: [
      { p: `Every AI use case is placed in one of four tiers before use; the tier sets who approves it and which controls apply. The tiers align with ${listJoin(tierAlign)}.` },
      { table: { head: ['Tier', `Typical ${name} examples`, 'Approver', 'Minimum controls'], rows: [
        ['**Prohibited**', `Emotion recognition of staff; social scoring of employees; covert or manipulative techniques; untargeted scraping of facial images; any use banned by law in the country concerned${prohibited.size ? `, including: ${[...prohibited].slice(0, 6).join('; ')}` : ''}`, 'Not permitted. No exceptions.', '–'],
        ['**High**', S.high, 'AIGC', 'Full impact assessment (risk, security, privacy, bias); documented testing against acceptance criteria; human-in-the-loop; logging; explainability; annual re-approval; vendor due diligence'],
        ['**Limited**', S.limited, `${lead}, with CISO and DPO consulted`, 'Light assessment; disclosure that AI is involved; labelling of AI-generated content; human-on-the-loop; quarterly performance check'],
        ['**Low**', 'Approved enterprise assistants for drafting, summarising, translation and coding help on Internal data; meeting transcription with consent', 'Covered by the Approved AI Tools List', 'Use only approved tools and permitted data classes; user verifies outputs'],
      ] } },
      { p: `**Escalation rules.** A use case moves up one tier if it processes sensitive personal data, Confidential data at scale, or data of ${S.sensitiveCustomers}. When two tiers seem to fit, the higher one applies. Any change in purpose, model, data or vendor triggers re-classification.` },
    ] },
    { id: 'lifecycle', title: 'AI lifecycle requirements', iso: '8.1 · A.6', blocks: [
      { p: 'No AI system goes live, whether built, bought or switched on inside existing software, until it is registered, classified and approved for its tier.' },
      { ol: [
        { lead: 'Intake.', text: `The AI Owner submits the use case to the AI Governance Office (in gaic.now): purpose, expected benefit, users, data used, vendor or model, and whether it touches people, products or ${crit}.` },
        { lead: 'Classification.', text: 'The AI Governance Office assigns a tier (Section 7) within 10 working days and records it in the AI Use Case Register (Annex A).' },
        { lead: 'Assessment.', text: 'Proportionate to the tier:', ul: [
          `security review by the CISO (hosting, access, data flows, prompt-injection and data-leak risks, ${crit} segregation);`,
          'privacy impact assessment by the DPO where personal data is used;', 'bias and fairness check where outcomes affect people;', 'technical validation where outcomes affect product quality or safety.'] },
        { lead: 'Approval.', text: 'By the approver for the tier. Approval is for a stated purpose, data scope and user group only.' },
        { lead: 'Build or buy.', text: `Built systems follow ${name}'s secure development standard, with versioned data, models and prompts. Bought systems follow Section 11.` },
        { lead: 'Testing.', text: 'Against documented acceptance criteria (accuracy, false-reject and false-accept rates, robustness, security). High-risk systems run in shadow mode alongside the existing process before cut-over.' },
        { lead: 'Deployment.', text: 'With user training, disclosure where required, logging switched on and a documented fallback to the manual process.' },
        { lead: 'Monitoring.', text: 'The AI Owner tracks performance, drift, incidents and user feedback. High-risk systems are reviewed quarterly and re-approved annually; Limited-risk annually.' },
        { lead: 'Change.', text: 'Any change to purpose, model version, training data, vendor or integration goes back to step 2.' },
        { lead: 'Retirement.', text: 'Access is revoked, data and models are deleted or archived per the retention schedule, and the register entry is closed.' },
      ] },
    ] },
    { id: 'acceptable-use', title: 'Acceptable use of generative AI', iso: 'A.9.2 · A.9.3 · A.9.4', blocks: [
      { p: 'Employees may use approved AI tools for everyday work on data those tools are approved for. They must check every output, and they remain responsible for anything they send, sign or build with it.' },
      { h: 'Which tools for which data' },
      { table: { head: ['Data class', 'Public / free AI tools', 'Approved enterprise AI tools', 'Private or on-premises AI'], rows: [
        ['Public', 'Allowed', 'Allowed', 'Allowed'],
        ['Internal', 'Not allowed', 'Allowed', 'Allowed'],
        [`Confidential (${S.confidential.replace(/,? and personal data$/, '')})`, 'Not allowed', 'Only if listed for Confidential in Annex B', 'Allowed if approved'],
        [`Restricted (personal data, sensitive personal data, credentials, ${crit} configurations, data of ${S.sensitiveCustomers})`, 'Not allowed', 'Not allowed unless the AIGC approves a specific use case', 'Only with AIGC approval'],
      ] } },
      { p: '**Permitted** (with approved tools and permitted data):' },
      { ul: [`drafting, summarising, translating (including ${listJoin(langs)}) and proofreading;`, 'research and brainstorming, with sources checked;', 'coding help, with code reviewed and scanned before merge;', 'analysing non-sensitive data and preparing presentations.'] },
      { p: '**Restricted** (only through a registered, approved use case):' },
      { ul: [`${S.restrictedOutput};`, 'AI meeting recorders and transcription (all participants must be told and may object);', 'customer- or supplier-facing AI content;', `AI agents with access to email, ERP, CRM, file stores or ${crit};`, 'AI in recruitment, performance or other HR decisions.'] },
      { p: '**Prohibited:**' },
      { ul: [
        'entering Confidential or Restricted data into public or personal AI accounts;',
        `using AI to generate or alter ${S.evidence};`,
        `connecting any AI tool to ${S.critical} without AIGC approval;`,
        'presenting AI-generated work as reviewed or verified when it was not;',
        `creating deepfakes of real people, or content that is discriminatory, defamatory or violates law${anyValues ? ', local cultural and religious values (including Islamic values where the organisation operates in the Gulf)' : ''} or the Code of Conduct;`,
        'using AI to bypass security controls, or browser extensions and plugins that are not on the Approved AI Tools List;',
        'any use in the Prohibited tier of Section 7.',
      ] },
      { p: `**Verify before you rely.** AI can be confidently wrong. Check facts, figures, ${S.refs} and code before use. Where AI materially contributed to a deliverable sent outside ${name}, say so where the contract or customer requires it.` },
    ] },
    { id: 'data-protection', title: 'Data protection and cybersecurity', iso: 'A.7 · A.4.3 · 6.1.3', blocks: [
      { p: `AI is treated as part of ${name}'s attack surface and data estate: the same classification, privacy and security rules apply, plus the AI-specific controls below.` },
      { h: 'Personal data' },
      { ul: [
        `${ordered.map((k) => `${real.length > 1 ? `operations in ${rthe(k)} comply` : `${name} complies`} with ${rp(k).privacyFull}`).join('; ').replace(/^o/, 'O')}.`,
        'Personal data is used in AI only with a lawful basis, for a stated purpose, and minimised or anonymised where possible.',
        'A privacy impact assessment is required before any AI system processes personal data at scale, profiles individuals or uses sensitive data.',
        `Cross-border transfers (for example, ${real.length > 1 ? `employee data from ${rthe(ordered[0])} sent to ${rthe(ordered[1])}, or to an AI service hosted abroad` : 'employee or customer data sent to an AI service hosted abroad'}) require DPO approval and a valid transfer mechanism.`,
        'Individuals can ask whether AI was used in a decision about them and request human review.',
      ] },
      { h: 'Data sovereignty and hosting' },
      { ul: [`Confidential and Restricted data is processed only in hosting locations approved by the CISO and DPO, preferring in-country or ${name}-controlled environments.`, `Vendors may not use ${name} prompts, files or outputs to train their models. This must be switched off in settings and stated in the contract.`] },
      { h: 'Security controls' },
      { ul: [
        `${ordered.map((k) => `${real.length > 1 ? `operations in ${rthe(k)} align` : `${name} aligns`} AI controls with ${rp(k).cyberFull}`).join('; ').replace(/^o/, 'O')}.`,
        'Single sign-on, multi-factor authentication and role-based access for all approved AI tools; no shared or personal accounts.',
        'Logging of prompts, outputs and agent actions for High-risk systems, retained per the records schedule.',
        'Testing for AI-specific threats: prompt injection, data leakage, model poisoning, insecure plugins and excessive agent permissions.',
        'AI agents get least-privilege access and a human approval step before any irreversible action.',
        `No AI system may connect to ${S.critical} except through the segregated architecture approved by the CISO.`,
        'Shadow AI is detected through web filtering, CASB or DLP and blocked where it presents risk.',
      ] },
    ] },
    { id: 'third-party', title: 'Third-party and vendor AI', iso: 'A.10', blocks: [
      { p: `Buying AI does not transfer accountability: ${name} remains responsible as deployer, so every AI product, and every AI feature added to an existing product, goes through Procurement, the AI Governance Office and the CISO before purchase or activation.` },
      { p: '**Due diligence before contract** covers what the AI does and on which model; where data is hosted and processed; whether company data is used for training; security certifications (for example ISO/IEC 27001, SOC 2, ISO/IEC 42001); sub-processors; incident history; and the vendor\'s own AI governance.' },
      { p: '**Minimum contract terms:**' },
      { ul: [`no use of ${name} data, prompts or outputs to train or improve vendor models without written consent;`, 'data location, retention and deletion on exit;', 'notification of security incidents and material model changes within agreed timeframes;', 'audit and information rights;', `confidentiality and protection of ${name}'s IP;`, 'clear ownership of outputs;', `compliance with the AI, privacy and cybersecurity laws applicable to the ${name} entity.`] },
      { p: `**Existing software.** When a current supplier (${S.software}) enables new AI features, the system owner must register them and keep them switched off until approved.` },
      { p: `**${name} as a provider.** Where ${name} supplies AI inside its own products or services (for example, ${S.providerExample}), it acts as provider and must meet the documentation, transparency and conformity duties for that market.${has('eu') ? ' For products placed on the EU market, the business and Legal assess whether EU AI Act provider obligations apply.' : ''}` },
    ] },
    { id: 'entity-requirements', title: real.length > 1 ? 'Business- and region-specific requirements' : 'Business-specific requirements', iso: '4.1 · 4.2 · 6.1', blocks: [
      { p: `The same policy applies everywhere, but the main risks differ by business and by country. Each ${lead} must address the points below in the local register within 6 months of approval.` },
      { table: { head: ['Area', 'Likely AI uses', 'Key risks', 'Specific requirements'], rows: [
        [`Core business${S.word ? ` (${S.word})` : ''}`, S.uses, S.risks, S.reqs],
        ...ordered.map((k) => [`${rname(k)} (${rcode(k)})`, `AI built, bought or used in ${rthe(k)}, or affecting people there`, rp(k).risks, regionReqs(k)]),
        ['Group functions (HR, finance, procurement, IT, legal)', 'HR screening; spend analytics; contract review; IT service desk bots', 'Discrimination in hiring; incorrect financial or legal conclusions', 'HR AI is High-risk; AI in financial reporting or legal advice needs reviewer sign-off; no AI-only hiring or dismissal decisions'],
        ...entities.map((e) => [`${e.name} (${e.business})`, S.uses, S.risks, `The core business requirements above${e.region ? `, plus those for ${rthe(e.region)}` : ', plus local law'}`]),
      ] } },
      { p: `**Regulatory watch.** ${watch.length ? watch.join(' ') : 'No draft or phasing-in AI laws are tracked for these regions today.'} gaic.now tracks these changes and the policy owner updates this policy within 90 days of a material change.` },
    ] },
    { id: 'oversight', title: 'Oversight, incidents, training and compliance', iso: '7.2 · 7.3 · 9.1 · 9.2 · 10.2 · A.8', blocks: [
      { p: '**Transparency.** People are told when they are interacting with an AI system or receiving AI-generated content, unless it is obvious. Customer-facing AI identifies itself. AI-generated images, audio and video are labelled.' },
      { p: '**Human oversight.** High-risk systems use human-in-the-loop; Limited-risk systems use at least human-on-the-loop. Every AI system has a documented way to override or stop it, and a manual fallback.' },
      { p: `**AI incidents.** Anyone who suspects an AI incident (data entered into the wrong tool, a harmful or wrong output that was acted on, an agent acting unexpectedly) reports it within 24 hours through the IT service desk or the security incident channel. The CISO and AI Owner contain it; the DPO assesses whether regulator or data-subject notification is required under ${listJoin([...new Set(ordered.map((k) => rp(k).privacy))])}; the AIGC reviews root cause. Reporting in good faith is never penalised.` },
      { p: '**Training and AI literacy.**' },
      { ul: ['All staff complete AI awareness training within 3 months of approval or joining, then annually.', 'Users of Limited- and High-risk systems, AI Owners and developers complete role-specific training.', 'Board and executive members receive an annual AI risk briefing.'] },
      { p: '**Metrics reported to the AIGC each quarter:** registered use cases by tier and entity; approvals and exceptions; shadow-AI detections; incidents; training completion; overdue reviews.' },
      { p: `**Compliance and audit.** Internal Audit includes AI governance in its risk-based plan. ${name} aims to align its AI management system with ISO/IEC 42001 within ${P.isoMonths} months of approval and may seek certification.` },
      { p: '**Exceptions.** Requests go to the AI Governance Office with a business case, risk assessment and compensating controls. Only the AIGC may grant an exception, for no longer than 12 months. Prohibited uses cannot be excepted.' },
      { p: '**Breaches.** Breaches of this policy may lead to disciplinary action under each entity\'s employment rules and local law, up to termination, and to contract remedies for third parties.' },
      { p: '**Review.** The policy owner reviews this policy at least annually and after any significant incident, acquisition or regulatory change.' },
    ] },
  ];

  const annexes = [
    { id: 'annex-a', title: 'Annex A – AI Use Case Register', iso: 'A.4.2 · A.6.2', blocks: [
      ...(regRows.length ? [{ table: { head: ['ID', 'Entity', 'Use case', 'AI Owner', 'Tool / model / vendor', 'Data classes', 'Tier', 'Approver and date', 'Next review', 'Status'], rows: regRows } }] : []),
      { p: register.length ? 'Generated from the AI systems registered in gaic.now. The live register is kept in gaic.now.' : regRows.length ? `The approved enterprise AI tools are registered as Low-risk use cases. Every other AI system is added through gaic.now before use (Section 8); the live register is kept in gaic.now.` : 'No AI use cases are registered yet. Every AI system is added through gaic.now before use (Section 8); the live register is kept in gaic.now.' },
    ] },
    { id: 'annex-b', title: 'Annex B – Approved AI Tools List', iso: 'A.4.4 · A.10.3', blocks: [
      ...(tools.length ? [{ table: { head: ['Tool', 'Licence type', 'Approved data classes', 'Approved uses', 'Entities', 'Conditions'], rows: tools.map((t) => [t.name, t.licence, t.classes, t.uses, t.who, t.cond || `Training on ${name} data disabled`]) } }] : [{ p: 'No AI tools are approved yet. The AI Governance Office adds each tool here when it is approved.' }]),
      { p: 'Any tool not in Annex B is not approved.' },
    ] },
    { id: 'annex-c', title: 'Annex C – Regulatory and standards references', iso: '4.2 · A.2.3', blocks: [
      { table: { head: ['Reference', 'Applies to'], rows: [
        ...ordered.flatMap((k) => rp(k).refs.filter((_, i) => i > 0 || aiOn(k)).map(([ref]) => [ref, real.length > 1 ? `Operations in ${rthe(k)}` : name])),
        ...laws.filter((r) => !ordered.some((k) => rp(k).refs.length && REGIONS[k]?.regs?.includes(r.id))).map((r) => [`${r.name} (${STATUS_WORD[r.status] || r.status})`, 'As applicable']),
        [`ISO/IEC 42001, ISO/IEC 23894, ISO/IEC 27001${nist ? ', NIST AI RMF 1.0' : ''}`, 'Whole organisation (good practice)'],
      ] } },
    ] },
  ];

  applyEdits([...sections, ...annexes], st.policyEdits || {});
  return { title: 'AI Governance Policy', org: name, governingBody: board, regionNames: ordered.map(rname), policyId: `${abbr}-GRP-POL-AI-001`, date: now.toISOString().slice(0, 10), regions: ordered, laws: laws.map((r) => r.shortName), sections, annexes };
}

/** Short list for the card and the image: every section and annex with its ISO/IEC 42001 mapping. */
export function policySections(org) {
  const d = policyDocument(org);
  return [...d.sections.map((s, i) => ({ title: `${i + 1}. ${s.title}`, iso: s.iso })), ...d.annexes.map((a) => ({ title: a.title, iso: a.iso }))];
}

/* ───────────── HTML ───────────── */

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, '<span class="tbc">[$1]</span>');

function blockHtml(b) {
  if (b.p) return `<p>${inline(b.p)}</p>`;
  if (b.h) return `<h3>${inline(b.h)}</h3>`;
  if (b.ul) return b.ul.length ? `<ul>${b.ul.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>` : '';
  if (b.ol) return `<ol>${b.ol.map((x) => `<li><b>${inline(x.lead)}</b> ${inline(x.text)}${x.ul ? `<ul>${x.ul.map((y) => `<li>${inline(y)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>`;
  if (b.table) return `<div class="tw"><table><thead><tr>${b.table.head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${b.table.note ? `<p class="note">${inline(b.table.note)}</p>` : ''}`;
  if (b.diagram === 'governance') {
    const n = b.levels.length;
    return `<figure class="gov">${b.levels.map((l, i) => `<div class="lv" style="width:${46 + (i * 54) / (n - 1)}%;background:${['#0d1433', '#1a2a99', '#2140ff', '#4d66ff', '#7f93ff', '#b8c4ff'][i] || '#b8c4ff'};color:${i < 4 ? '#fff' : '#0d1433'}"><span>${i + 1}</span>${esc(l)}</div>${i < n - 1 ? '<div class="ar">▼</div>' : ''}`).join('')}<figcaption>AI governance structure · ${n} levels</figcaption></figure>`;
  }
  return '';
}

function policyHtmlRaw(org) {
  const d = policyDocument(org);
  const all = [...d.sections.map((s, i) => ({ ...s, label: `${i + 1}. ${s.title}` })), ...d.annexes.map((a) => ({ ...a, label: a.title }))];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI Governance Policy · ${esc(d.org)}</title>
<style>
body{font:15.5px/1.6 Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#0d1433;margin:0;background:#f5f7ff}
.page{max-width:900px;margin:0 auto;background:#fff;padding:0 0 40px;box-shadow:0 2px 24px #0d14331a}
.cover{background:#2140ff;color:#fff;padding:40px 48px 34px}
.cover .k{font:700 12px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;opacity:.8}
.cover h1{font:800 40px/1.1 Outfit,Inter,sans-serif;margin:10px 0 6px;letter-spacing:-.01em}
.cover .o{font-size:18px;font-weight:600}.cover .m{margin-top:14px;font-size:13.5px;opacity:.9}
main{padding:8px 48px}
h2{font:800 23px/1.25 Outfit,Inter,sans-serif;margin:38px 0 10px;padding-top:14px;border-top:2px solid #e3e7f6;display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
h3{font-size:16px;margin:18px 0 6px}
.iso{font:600 12px Inter,sans-serif;color:#2140ff;background:#eef1ff;border-radius:6px;padding:2px 8px;white-space:nowrap}
.toc{columns:2;gap:32px;padding:0;list-style:none;margin:18px 0 0}.toc li{break-inside:avoid;padding:3px 0}.toc a{color:#0d1433;text-decoration:none}.toc a:hover{color:#2140ff}
.tw{overflow-x:auto;margin:12px 0}
table{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.45}
th{background:#0d1433;color:#fff;text-align:left;padding:8px 10px;font-weight:600;vertical-align:bottom}
td{border-bottom:1px solid #e3e7f6;padding:8px 10px;vertical-align:top}
tbody tr:nth-child(even) td{background:#f7f8fe}
ul,ol{padding-left:22px}li{margin:4px 0}ol>li{margin:8px 0}
.note{font-size:13px;color:#4b557a}
.tbc{background:#fff4cc;border-radius:4px;padding:0 3px}
.gov{margin:18px 0 8px;display:flex;flex-direction:column;align-items:center;gap:2px}
.gov .lv{border-radius:10px;padding:10px 14px;font-weight:700;text-align:center;box-sizing:border-box;display:flex;gap:10px;justify-content:center;align-items:center}
.gov .lv span{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#ffffff33;font-size:12px}
.gov .ar{color:#9aa3c7;font-size:11px;line-height:1}
.gov figcaption{margin-top:8px;font-size:13px;color:#4b557a}
.foot{margin:40px 48px 0;border-top:1px solid #e3e7f6;padding-top:12px;font-size:12.5px;color:#4b557a}
@media print{body{background:#fff}.page{box-shadow:none}h2{break-after:avoid}table,figure{break-inside:avoid}.cover{-webkit-print-color-adjust:exact;print-color-adjust:exact}th{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
@media (max-width:640px){.cover,main{padding-left:20px;padding-right:20px}.toc{columns:1}.foot{margin:30px 20px 0}}
</style></head><body><div class="page">
<header class="cover"><div class="k">Policy ${esc(d.policyId)} · Draft for approval by the ${esc(d.governingBody)}</div><h1>AI Governance Policy</h1><div class="o">${esc(d.org)}</div>
<div class="m">Covers ${esc(d.regions.map(rname).join(', '))} · aligned to ISO/IEC 42001 (ISO 42001 5.2 and Annex A) · prepared with gaic.now on ${esc(d.date)}</div></header>
<main><h2 id="contents">Contents</h2><ol class="toc">${all.map((s) => `<li><a href="#${s.id}">${esc(s.label)}</a></li>`).join('')}</ol>
${all.map((s) => `<section id="${s.id}"><h2>${esc(s.label)}<span class="iso">ISO 42001 ${esc(s.iso)}</span></h2>${s.blocks.map(blockHtml).join('\n')}</section>`).join('\n')}
</main><div class="foot">A draft prepared with gaic.now · Get AI Compliant Now from the details ${esc(d.org)} gave. Adapt it to your organisation and have it reviewed by your legal team before approval. gaic.now is not legal advice.</div></div></body></html>`;
}

/** Same document with the gaic.now brand highlight. */
export const policyHtml = (...args) => brandHtml(policyHtmlRaw(...args));

/** The same policy as a Word document (.docx bytes). */
export const policyDocx = (org) => docxFrom(policyDocument(org));

/* ───────────── editing: every section can be changed from a form in chat ───────────── */

const plainLabel = (t, n) => { const m = String(t).match(/^\*\*(.+?)\*\*/); return m ? m[1].replace(/[.:]$/, '') : `Paragraph ${n}`; };
const isKv = (b) => b.table && b.table.head.length === 2 && b.table.head[0] === 'Field';

/** Turn one block into form questions (prefilled with its current text). */
function blockQuestions(b, i) {
  if ('p' in b) return [{ id: `b${i}`, type: 'textarea', label: `✏️ ${plainLabel(b.p, i + 1)}`, default: String(b.p).replace(/\*\*/g, '') }];
  if (b.h) return [{ id: `b${i}`, type: 'text', label: '🔤 Sub-heading', default: b.h }];
  if (b.ul) return [{ id: `b${i}`, type: 'textarea', label: '📋 List (one item per line)', default: b.ul.join('\n') }];
  if (b.ol) return b.ol.map((it, j) => ({ id: `b${i}_${j}`, type: 'textarea', label: `${j + 1}️⃣ Step ${j + 1}${it.ul ? ' (sub-points on new lines starting with -)' : ''}`, default: [`${it.lead} ${it.text}`, ...(it.ul || []).map((u) => `- ${u}`)].join('\n') }));
  if (isKv(b)) return b.table.rows.map(([k, v], j) => ({ id: `b${i}_r${j}`, type: 'text', label: `🗂️ ${k}`, default: v }));
  if (b.table) return [{ id: `b${i}`, type: 'textarea', label: `📊 Table: ${b.table.head.join(' | ')} (one row per line, columns separated by |)`, default: b.table.rows.map((r) => r.join(' | ')).join('\n') }];
  if (b.diagram) return [{ id: `b${i}`, type: 'textarea', label: '🏛️ Governance levels (one per line, top first)', default: b.levels.join('\n') }];
  return [];
}

/** Apply saved edits (answers of the section form) onto the generated blocks. */
function applyEdits(list, edits) {
  const lines = (v) => String(v ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  for (const s of list) {
    const e = edits[s.id];
    if (!e) continue;
    if (e.title && String(e.title).trim()) s.title = String(e.title).trim();
    s.blocks = s.blocks.map((b, i) => {
      const v = e[`b${i}`];
      if ('p' in b && v !== undefined) {
        // Keep the bold lead-in (for example **Board of Directors**) when the edited text still starts with it.
        const t = String(v).trim(); const lead = String(b.p).match(/^\*\*(.+?)\*\*/)?.[1];
        return { p: lead && t.startsWith(lead) && !t.startsWith('**') ? `**${lead}**${t.slice(lead.length)}` : t };
      }
      if (b.h && v !== undefined) return { h: String(v).trim() || b.h };
      if (b.ul && v !== undefined) return { ul: lines(v) };
      if (b.diagram && v !== undefined) return lines(v).length ? { ...b, levels: lines(v) } : b;
      if (b.ol) return { ol: b.ol.map((it, j) => { const raw = e[`b${i}_${j}`]; if (raw === undefined) return it; const [first = '', ...rest] = lines(raw); const m = first.match(/^(\S+?\.)\s+(.*)$/); const ul = rest.filter((l) => l.startsWith('-')).map((l) => l.replace(/^-\s*/, '')); return { lead: m ? m[1] : '', text: m ? m[2] : first, ...(ul.length ? { ul } : {}) }; }).filter((it) => it.lead || it.text) };
      if (isKv(b)) return { table: { ...b.table, rows: b.table.rows.map(([k, val], j) => [k, e[`b${i}_r${j}`] !== undefined && String(e[`b${i}_r${j}`]).trim() ? String(e[`b${i}_r${j}`]).trim() : val]) } };
      if (b.table && v !== undefined) { const n = b.table.head.length; const rows = lines(v).map((l) => { const c = l.split('|').map((x) => x.trim()); while (c.length < n) c.push(''); return c.slice(0, n - 1).concat(c.slice(n - 1).join(' | ')); }); return { table: { ...b.table, rows } }; }
      return b;
    });
  }
}

/** All sections and annexes, for the "Edit a section" picker. */
export function policyOutline(org) {
  const d = policyDocument(org);
  return [...d.sections.map((s, i) => ({ id: s.id, label: `${i + 1}. ${s.title}` })), ...d.annexes.map((a) => ({ id: a.id, label: a.title }))];
}

export function policyEditPicker(org) {
  return {
    id: 'policy-edit-pick', title: 'Edit your AI policy', submit: 'Next ➡️',
    intro: '✏️ Pick the part of your policy to change. You can edit every section, including document control, scope and governance roles.',
    questions: [{ id: 'section', type: 'select', label: '📑 Section', required: true, options: policyOutline(org).map((o) => ({ value: o.id, label: o.label })), default: 'document-control' }],
  };
}

/** The form for one section: every paragraph, list, table row and step, prefilled with the current text. */
export function policySectionForm(org, id) {
  const d = policyDocument(org);
  const all = [...d.sections.map((s, i) => ({ ...s, n: i + 1 })), ...d.annexes];
  const s = all.find((x) => x.id === id);
  if (!s) return null;
  return {
    id: 'policy-edit', title: 'Edit your AI policy', submit: 'Save and update 📜', meta: { section: id },
    intro: `✏️ **${s.n ? `${s.n}. ` : ''}${s.title}**. Change any text below; the policy is rewritten as soon as you save. Use **double asterisks** for bold.`,
    questions: [
      { id: 'title', type: 'text', label: '🔤 Section title', required: true, default: s.title },
      ...s.blocks.flatMap((b, i) => blockQuestions(b, i)),
      { id: 'reset', type: 'checkbox', label: '↩️ Restore this section to the gaic.now text', default: false },
    ],
  };
}

/** Save a section edit. A reset removes the customer's changes for that section. */
export function savePolicyEdit(org, id, answers) {
  org.settings = org.settings || {};
  const edits = { ...(org.settings.policyEdits || {}) };
  if (answers.reset === true || answers.reset === 'true') delete edits[id];
  else edits[id] = Object.fromEntries(Object.entries(answers).filter(([k]) => k === 'title' || /^b\d+/.test(k)).map(([k, v]) => [k, String(v ?? '')]));
  org.settings.policyEdits = edits;
  return edits;
}
