import { REGION_LABELS } from './regulations/helpers.js';
import { CONTROLS } from './controls.js';

/**
 * The AI-system intake questionnaire. Both the Slack modal and the Teams Adaptive Card
 * are generated from this one definition, so the two platforms always ask the same questions.
 */
export const INTAKE_QUESTIONS = [
  { id: 'name', type: 'text', label: '🤖 System name', required: true, placeholder: 'e.g. CV screening assistant' },
  { id: 'description', type: 'textarea', label: '📝 What does it do?', placeholder: 'Purpose, users, vendor/model' },
  { id: 'owner', type: 'user', label: '👤 Business owner' },
  {
    id: 'role', type: 'select', label: '🏗️ Your role for this system', required: true,
    options: [
      { value: 'deployer', label: 'We use / deploy it (bought or licensed)' },
      { value: 'provider', label: 'We build it / put it on the market' },
      { value: 'both', label: 'Both' },
    ],
  },
  {
    id: 'regions', type: 'multiselect', label: '🌍 Where is it used, or whose people does it affect?', required: true,
    options: Object.entries(REGION_LABELS).map(([value, label]) => ({ value, label })),
  },
  {
    id: 'decisionDomains', type: 'multiselect', label: '⚖️ Does it make or influence decisions about…',
    options: [
      { value: 'employment', label: '💼 Hiring, promotion, workers' },
      { value: 'credit', label: '💳 Credit / lending' },
      { value: 'insurance', label: '☂️ Insurance' },
      { value: 'housing', label: '🏠 Housing' },
      { value: 'education', label: '🎓 Education / exams' },
      { value: 'healthcare', label: '🩺 Healthcare' },
      { value: 'legal', label: '⚖️ Legal services / justice' },
      { value: 'essentialServices', label: '🏛️ Public benefits / essential services' },
      { value: 'lawEnforcement', label: '🚓 Law enforcement' },
      { value: 'migration', label: '🛂 Migration / border' },
      { value: 'criticalInfrastructure', label: '⚡ Critical infrastructure' },
      { value: 'biometrics', label: '🧬 Biometric identification / categorisation' },
    ],
  },
  {
    id: 'flags', type: 'multiselect', label: '🔎 Characteristics',
    options: [
      { value: 'personalData', label: '🔒 Processes personal data' },
      { value: 'interactsWithPublic', label: '💬 Chats or interacts directly with people' },
      { value: 'generatesContent', label: '🎨 Generates text, images, audio or video' },
      { value: 'deepfake', label: '🎭 Creates realistic likenesses (deepfakes)' },
      { value: 'biometricId', label: '🪪 Remote biometric identification' },
      { value: 'emotionRecognition', label: '😶 Emotion recognition' },
      { value: 'gpai', label: '🧠 General-purpose AI model (we provide it)' },
      { value: 'frontierModel', label: '🚀 Frontier-scale model (≥10^25–10^26 FLOP)' },
      { value: 'companionChatbot', label: '🫂 Companion / emotional-support chatbot' },
      { value: 'minors', label: '🧒 Used by or about children' },
      { value: 'publicOpinion', label: '📣 Public-opinion / social-mobilisation capability' },
      { value: 'largePlatform', label: '🌐 >1m monthly users' },
      { value: 'safetyComponent', label: '⚙️ Safety component of a regulated product' },
      { value: 'socialScoring', label: '⛔ Social scoring of people' },
      { value: 'manipulative', label: '⛔ Subliminal / manipulative techniques' },
      { value: 'untargetedFaceScraping', label: '⛔ Untargeted face-image scraping' },
      { value: 'predictivePolicing', label: '⛔ Predicting crime from profiling' },
    ],
  },
  {
    id: 'orgSize', type: 'select', label: '🏢 Organisation size',
    options: [
      { value: 'small', label: 'Under 50 staff' },
      { value: 'medium', label: '50–999 staff' },
      { value: 'large', label: '1,000+ staff' },
    ],
  },
  { id: 'publicSector', type: 'checkbox', label: '🏛️ We are a public-sector body' },
];

const asArray = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);

/** Normalise answers from a modal / card / text command into a system profile. */
export function profileFromAnswers(a) {
  const flags = {};
  for (const f of asArray(a.flags)) flags[f] = true;
  return {
    regions: asArray(a.regions),
    role: a.role || 'deployer',
    orgSize: a.orgSize || 'medium',
    publicSector: a.publicSector === true || a.publicSector === 'true',
    decisionDomains: asArray(a.decisionDomains),
    flags,
  };
}

export function validateAnswers(a) {
  const errors = {};
  for (const q of INTAKE_QUESTIONS) {
    if (!q.required) continue;
    const v = a[q.id];
    if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) errors[q.id] = 'Required';
  }
  const unknown = asArray(a.regions).filter((r) => !REGION_LABELS[r]);
  if (unknown.length) errors.regions = `Unknown region(s): ${unknown.join(', ')}`;
  return errors;
}

/**
 * Parse the text form: `system add "CV screener" regions=EU,US-CO role=deployer domains=employment flags=personalData`
 */
export function parseKeyValueArgs(argText) {
  const out = {};
  const nameMatch = argText.match(/^\s*"([^"]+)"|^\s*'([^']+)'/);
  let rest = argText;
  if (nameMatch) {
    out.name = nameMatch[1] || nameMatch[2];
    rest = argText.slice(nameMatch[0].length);
  }
  const tokens = rest.match(/(\w+)=("[^"]*"|\S+)/g) || [];
  for (const t of tokens) {
    const i = t.indexOf('=');
    const k = t.slice(0, i);
    const v = t.slice(i + 1).replace(/^"|"$/g, '');
    const key = { domains: 'decisionDomains', size: 'orgSize', public: 'publicSector' }[k] || k;
    out[key] = v;
  }
  if (!out.name) {
    const plain = rest.replace(/(\w+)=("[^"]*"|\S+)/g, '').trim();
    if (plain) out.name = plain;
  }
  return out;
}

/** Evidence form, shared by the Slack modal and the Teams card. */
export const EVIDENCE_QUESTIONS = [
  { id: 'controlId', type: 'select', label: '🧩 Which control?', required: true, options: Object.entries(CONTROLS).map(([value, c]) => ({ value, label: `${c.icon} ${c.name}` })) },
  { id: 'status', type: 'select', label: '📍 Status', required: true, options: [
    { value: 'implemented', label: '✅ Implemented' }, { value: 'partial', label: '🟨 Partly in place' },
    { value: 'planned', label: '🗓️ Planned' }, { value: 'na', label: '➖ Not applicable' }] },
  { id: 'link', type: 'text', label: '🔗 Link to the proof', placeholder: 'https://…' },
  { id: 'note', type: 'textarea', label: '📝 Note' },
];
