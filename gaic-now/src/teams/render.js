import { INTAKE_QUESTIONS, EVIDENCE_QUESTIONS } from '../core/assessment.js';
import { present } from '../core/visuals.js';

/** Neutral <@id> mentions -> names (Teams ids are AAD object ids, not renderable mentions). */
const withNames = (s, names = {}) => String(s ?? '').replace(/<@([^>|]+)(?:\|[^>]*)?>/g, (_, id) => `**${names[id] || 'a teammate'}**`);

/** Convert the neutral response into an Adaptive Card (schema 1.5). Each actions block becomes an ActionSet. */
export function toAdaptiveCard(res, { names, org } = {}) {
  const body = [];
  const blocks = (present(res, { names, org }).blocks || []).map((b) => ({ ...b, ...(b.text ? { text: withNames(b.text, names) } : {}), ...(b.fields ? { fields: b.fields.map((f) => withNames(f, names)) } : {}) }));
  for (const b of blocks) {
    const actions = [];
    switch (b.type) {
      case 'image':
        // Read-only information arrives as a designed image; buttons stay below it.
        body.push({ type: 'Image', url: b.url, altText: String(b.alt || res.text || 'gaic.now').slice(0, 1000), size: 'Stretch' });
        break;
      case 'header':
        body.push({ type: 'TextBlock', text: b.text, size: 'Large', weight: 'Bolder', wrap: true, color: 'Accent' });
        break;
      case 'section':
        body.push({ type: 'TextBlock', text: b.text, wrap: true, spacing: 'Medium' });
        if (b.fields) {
          body.push({
            type: 'ColumnSet',
            columns: b.fields.map((f) => ({ type: 'Column', width: 'stretch', items: [{ type: 'TextBlock', text: f, wrap: true, horizontalAlignment: 'Center' }] })),
          });
        }
        break;
      case 'facts':
        body.push({ type: 'FactSet', facts: b.items.map(([title, value]) => ({ title, value: String(value) })) });
        break;
      case 'divider':
        body.push({ type: 'TextBlock', text: ' ', separator: true, spacing: 'Medium' });
        break;
      case 'context':
        body.push({ type: 'TextBlock', text: b.text, isSubtle: true, size: 'Small', wrap: true });
        break;
      case 'actions':
        for (const btn of b.buttons) {
          actions.push(btn.url
            ? { type: 'Action.OpenUrl', title: btn.label, url: btn.url, ...(btn.style === 'primary' ? { style: 'positive' } : {}) }
            : { type: 'Action.Submit', title: btn.label, data: { gaicCmd: btn.command }, ...(btn.style === 'primary' ? { style: 'positive' } : {}) });
        }
        body.push({ type: 'ActionSet', actions: actions.slice(0, 6), spacing: 'Small' });
        break;
      default:
    }
  }
  return {
    type: 'AdaptiveCard',
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
    version: '1.5',
    msteams: { width: 'Full' },
    body,
  };
}

/** Adaptive Card intake form generated from the shared questionnaire. */
export const intakeCard = (defaults) => formCard({ id: 'intake', title: '🤖 Register an AI system', submit: 'Assess 🚀', questions: INTAKE_QUESTIONS.map((q) => (defaults?.[q.id] !== undefined ? { ...q, default: defaults[q.id] } : q)) }, { gaicIntake: true });

/** Adaptive Card for recording evidence; `scope` is a system id or 'org'. */
export const evidenceCard = (scope) => formCard({ id: 'evidence', title: '🧾 Record evidence', submit: 'Save ✅', questions: EVIDENCE_QUESTIONS }, { gaicEvidence: true, scope });

const joined = (v) => (Array.isArray(v) ? v.join(',') : v == null ? undefined : String(v));

/**
 * Any neutral form spec as an Adaptive Card. People pickers use the Teams people search
 * (Data.Query over graph.microsoft.com/users), which returns AAD object ids.
 */
export function formCard(spec, data) {
  const body = [{ type: 'TextBlock', text: spec.title, size: 'Large', weight: 'Bolder', color: 'Accent', wrap: true }];
  if (spec.intro) body.push({ type: 'TextBlock', text: spec.intro, wrap: true });
  for (const q of spec.questions) {
    const label = q.label;
    const choices = (q.options || []).map((o) => ({ title: o.label, value: String(o.value) }));
    const value = joined(q.default);
    const v = value ? { value } : {};
    switch (q.type) {
      case 'text':
        body.push({ type: 'Input.Text', id: q.id, label, placeholder: q.placeholder, isRequired: !!q.required, errorMessage: 'Required', ...v });
        break;
      case 'textarea':
        body.push({ type: 'Input.Text', id: q.id, label, isMultiline: true, isRequired: !!q.required, errorMessage: 'Required', ...v });
        break;
      case 'select':
        body.push({ type: 'Input.ChoiceSet', id: q.id, label, choices, style: 'compact', isRequired: !!q.required, errorMessage: 'Required', ...v });
        break;
      case 'multiselect':
        body.push({ type: 'Input.ChoiceSet', id: q.id, label, choices, isMultiSelect: true, style: choices.length > 8 ? 'compact' : 'expanded', isRequired: !!q.required, errorMessage: 'Pick at least one', ...v });
        break;
      case 'checkbox':
        body.push({ type: 'Input.Toggle', id: q.id, title: label, valueOn: 'true', valueOff: 'false', value: q.default === true || q.default === 'true' ? 'true' : 'false' });
        break;
      case 'user':
      case 'users':
        body.push({ type: 'Input.ChoiceSet', id: q.id, label, choices: [], 'choices.data': { type: 'Data.Query', dataset: 'graph.microsoft.com/users' }, isMultiSelect: q.type === 'users', isRequired: !!q.required, errorMessage: 'Pick someone', ...v });
        break;
      default:
    }
  }
  return {
    type: 'AdaptiveCard',
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
    version: '1.5',
    msteams: { width: 'Full' },
    body,
    actions: [{ type: 'Action.Submit', title: spec.submit || 'Save', style: 'positive', data: data || { gaicForm: spec.id, meta: spec.meta || null } }],
  };
}

const MULTI = new Set(['regions', 'decisionDomains', 'flags', 'frameworks', 'alertDays', 'compliance', 'owners', 'viewers', 'users']);

/** Adaptive Card submits multiselect values as "a,b,c"; split the known multi fields. */
export function answersFromCard(value) {
  const { gaicIntake, gaicEvidence, gaicForm, meta, gaicCmd, ...rest } = value || {};
  for (const k of Object.keys(rest)) if (MULTI.has(k) && typeof rest[k] === 'string') rest[k] = rest[k].split(',').map((x) => x.trim()).filter(Boolean);
  return rest;
}
