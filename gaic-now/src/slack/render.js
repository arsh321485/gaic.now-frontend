import { INTAKE_QUESTIONS, EVIDENCE_QUESTIONS } from '../core/assessment.js';
import { present } from '../core/visuals.js';

/** Neutral markdown (**bold**) -> Slack mrkdwn (*bold*). */
export const mrkdwn = (s) => String(s ?? '').replace(/\*\*(.+?)\*\*/g, '*$1*');
const trunc = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Convert the neutral response blocks to Slack Block Kit. */
export function toSlackBlocks(res, ctx = {}) {
  const out = [];
  for (const b of present(res, ctx).blocks || []) {
    switch (b.type) {
      case 'image':
        // Read-only information arrives as a designed image; buttons stay below it.
        out.push({ type: 'image', image_url: b.url, alt_text: trunc(b.alt || res.text || 'gaic.now', 2000) });
        break;
      case 'header':
        out.push({ type: 'header', text: { type: 'plain_text', text: trunc(b.text, 150), emoji: true } });
        break;
      case 'section': {
        const blk = { type: 'section', text: { type: 'mrkdwn', text: trunc(mrkdwn(b.text), 3000) } };
        if (b.fields) blk.fields = b.fields.slice(0, 10).map((f) => ({ type: 'mrkdwn', text: trunc(mrkdwn(f), 2000) }));
        out.push(blk);
        break;
      }
      case 'facts':
        out.push({ type: 'section', fields: b.items.slice(0, 10).map(([k, v]) => ({ type: 'mrkdwn', text: trunc(`*${k}*\n${mrkdwn(v)}`, 2000) })) });
        break;
      case 'divider':
        out.push({ type: 'divider' });
        break;
      case 'context':
        out.push({ type: 'context', elements: [{ type: 'mrkdwn', text: trunc(mrkdwn(b.text), 3000) }] });
        break;
      case 'actions':
        out.push({
          type: 'actions',
          elements: b.buttons.slice(0, 5).map((btn, i) => ({
            type: 'button',
            action_id: btn.url ? `gaic_link_${i}` : `gaic_cmd_${i}`,
            text: { type: 'plain_text', text: btn.label, emoji: true },
            ...(btn.url ? { url: btn.url } : { value: btn.command }),
            ...(btn.style === 'primary' ? { style: 'primary' } : {}),
          })),
        });
        break;
      default:
    }
  }
  return out.slice(0, 50);
}

/** Slack modal generated from the shared intake questionnaire. */
export const intakeModal = (privateMetadata = '') => formModal({ id: 'intake', questions: INTAKE_QUESTIONS, title: 'gaic.now · New AI system', submit: 'Assess 🚀' }, { callbackId: 'gaic_intake', privateMetadata });

/** Slack modal for recording evidence against a control. */
export const evidenceModal = (privateMetadata = '') => formModal({ id: 'evidence', questions: EVIDENCE_QUESTIONS, title: 'gaic.now · Evidence', submit: 'Save ✅' }, { callbackId: 'gaic_evidence', privateMetadata });

const pt = (text) => ({ type: 'plain_text', text: trunc(String(text), 75), emoji: true });
const asList = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split(','));

/**
 * Any neutral form spec ({id, title, submit, intro, questions[{id,type,label,required,options,default}]})
 * as a Slack modal. Types: text, textarea, select, multiselect, checkbox, user, users.
 */
export function formModal(spec, { callbackId = 'gaic_form', privateMetadata = '' } = {}) {
  const blocks = [];
  if (spec.intro) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: trunc(mrkdwn(spec.intro), 3000) } });
  for (const q of spec.questions) {
    const base = { type: 'input', block_id: q.id, optional: !q.required, label: { type: 'plain_text', text: trunc(q.label, 2000), emoji: true } };
    const opts = (q.options || []).map((o) => ({ text: pt(o.label), value: String(o.value) }));
    const pick = (vals) => opts.filter((o) => asList(vals).map(String).includes(o.value));
    const d = q.default;
    let element;
    switch (q.type) {
      case 'text':
        element = { type: 'plain_text_input', action_id: 'v', ...(q.placeholder ? { placeholder: pt(q.placeholder) } : {}), ...(d ? { initial_value: String(d) } : {}) };
        break;
      case 'textarea':
        element = { type: 'plain_text_input', action_id: 'v', multiline: true, ...(d ? { initial_value: String(d) } : {}) };
        break;
      case 'select': {
        const [init] = pick(d);
        element = { type: 'static_select', action_id: 'v', options: opts, ...(init ? { initial_option: init } : {}) };
        break;
      }
      case 'multiselect': {
        const init = pick(d);
        element = { type: 'multi_static_select', action_id: 'v', options: opts.slice(0, 100), ...(init.length ? { initial_options: init } : {}) };
        break;
      }
      case 'checkbox': {
        const yes = { text: pt('Yes'), value: 'true' };
        base.optional = true;
        element = { type: 'checkboxes', action_id: 'v', options: [yes], ...(d === true || d === 'true' ? { initial_options: [yes] } : {}) };
        break;
      }
      case 'user':
        element = { type: 'users_select', action_id: 'v', ...(d && /^[UW][A-Z0-9]+$/.test(d) ? { initial_user: d } : {}) };
        break;
      case 'users': {
        const init = asList(d).filter((x) => /^[UW][A-Z0-9]+$/.test(x));
        element = { type: 'multi_users_select', action_id: 'v', ...(init.length ? { initial_users: init } : {}) };
        break;
      }
      default:
    }
    if (element) blocks.push({ ...base, element });
  }
  return {
    type: 'modal',
    callback_id: callbackId,
    private_metadata: privateMetadata,
    title: { type: 'plain_text', text: trunc(spec.title || 'gaic.now', 24) },
    submit: { type: 'plain_text', text: trunc(spec.submit || 'Save', 24) },
    close: { type: 'plain_text', text: 'Cancel' },
    blocks,
  };
}

/** Read modal state back into answers. */
export function answersFromView(view) {
  const a = {};
  for (const [blockId, actions] of Object.entries(view.state.values)) {
    const v = actions.v;
    if (!v) continue;
    if (v.type === 'plain_text_input') a[blockId] = v.value || '';
    else if (v.type === 'static_select') a[blockId] = v.selected_option?.value;
    else if (v.type === 'multi_static_select') a[blockId] = (v.selected_options || []).map((o) => o.value);
    else if (v.type === 'checkboxes') a[blockId] = (v.selected_options || []).length > 0;
    else if (v.type === 'users_select') a[blockId] = v.selected_user || '';
    else if (v.type === 'multi_users_select') a[blockId] = v.selected_users || [];
  }
  return a;
}
