/**
 * Google Chat rendering: neutral responses -> Chat cards (cardsV2), neutral forms -> inline
 * cards with inputs (like Teams). Buttons call the `gaic_cmd` action with the command as a
 * parameter; form submits call `gaic_form` and read `common.formInputs`.
 * Card text supports a small HTML subset (<b>, <i>, <font color>, <a>, <br>).
 */

import { present } from '../core/visuals.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Neutral markdown (**bold**, `code`, <@id> mentions) -> Chat card HTML. Mentions become names. */
export function toChatHtml(s, names = {}) {
  const withNames = String(s ?? '').replace(/<@([^>|]+)(?:\|[^>]*)?>/g, (_, id) => `\u0000${names[id] || 'a teammate'}\u0001`);
  return esc(withNames)
    .replace(/\u0000([^\u0001]*)\u0001/g, '<b>$1</b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<font color="#0b57d0">$1</font>')
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<i>$2</i>')
    .replace(/\n/g, '<br>');
}

/** Plain text for notifications and the message preview (no markup). */
export const plain = (s) => String(s ?? '').replace(/<@([^>|]+)(?:\|[^>]*)?>/g, 'a teammate').replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');

const button = (b) => ({
  text: b.label.slice(0, 40),
  ...(b.style === 'primary' ? { color: { red: 0.043, green: 0.341, blue: 0.816, alpha: 1 } } : {}),
  onClick: b.url ? { openLink: { url: b.url } } : { action: { function: 'gaic_cmd', parameters: [{ key: 'cmd', value: b.command }] } },
});

/** Convert the neutral response into a Chat message with one card. */
export function toChatMessage(res, { names, org, cardId = 'gaic' } = {}) {
  const blocks = present(res, { names, org }).blocks || [];
  const header = blocks.find((b) => b.type === 'header');
  const sections = [];
  let cur = { widgets: [] };
  const flush = () => { if (cur.widgets.length) sections.push(cur); cur = { widgets: [] }; };
  for (const b of blocks) {
    switch (b.type) {
      case 'image':
        // Read-only information arrives as a designed image; buttons stay below it.
        cur.widgets.push({ image: { imageUrl: b.url, altText: String(b.alt || res.text || 'gaic.now').slice(0, 1000) } });
        break;
      case 'header':
        if (b !== header) cur.widgets.push({ textParagraph: { text: `<b>${toChatHtml(b.text, names)}</b>` } });
        break;
      case 'section':
        cur.widgets.push({ textParagraph: { text: toChatHtml(b.text, names) } });
        if (b.fields) cur.widgets.push({ columns: { columnItems: chunk(b.fields, Math.ceil(b.fields.length / 2)).map((col) => ({ widgets: col.map((f) => ({ textParagraph: { text: toChatHtml(f, names) } })) })) } });
        break;
      case 'facts':
        for (const [k, v] of b.items) cur.widgets.push({ decoratedText: { topLabel: plain(k), text: toChatHtml(v, names), wrapText: true } });
        break;
      case 'divider':
        flush();
        break;
      case 'context':
        cur.widgets.push({ textParagraph: { text: `<font color="#5f6368">${toChatHtml(b.text, names)}</font>` } });
        break;
      case 'actions':
        cur.widgets.push({ buttonList: { buttons: b.buttons.map(button) } });
        break;
      default:
    }
  }
  flush();
  const card = { sections: sections.length ? sections : [{ widgets: [{ textParagraph: { text: toChatHtml(res.text, names) } }] }] };
  if (header) card.header = { title: plain(header.text).slice(0, 200), subtitle: 'gaic.now', imageType: 'SQUARE' };
  return { text: plain(res.text).slice(0, 400), cardsV2: [{ cardId, card }] };
}

const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n || 1) out.push(a.slice(i, i + (n || 1))); return out; };

/** A neutral form spec as an inline Chat card with inputs and a submit button. */
export function formMessage(spec, { names = {}, people = [] } = {}) {
  const widgets = [];
  if (spec.intro) widgets.push({ textParagraph: { text: toChatHtml(spec.intro, names) } });
  for (const q of spec.questions) {
    const label = q.label;
    const list = Array.isArray(q.default) ? q.default.map(String) : q.default == null || q.default === '' ? [] : String(q.default).split(',');
    switch (q.type) {
      case 'text':
      case 'textarea':
        widgets.push({ textInput: { name: q.id, label, type: q.type === 'textarea' ? 'MULTIPLE_LINE' : 'SINGLE_LINE', ...(q.default ? { value: String(q.default) } : {}), ...(q.placeholder ? { hintText: q.placeholder } : {}) } });
        break;
      case 'select':
        widgets.push({ selectionInput: { name: q.id, label, type: 'DROPDOWN', items: q.options.map((o) => ({ text: o.label, value: String(o.value), selected: String(o.value) === String(q.default) })) } });
        break;
      case 'multiselect':
        widgets.push({ selectionInput: { name: q.id, label, type: q.options.length > 8 ? 'MULTI_SELECT' : 'CHECK_BOX', items: q.options.map((o) => ({ text: o.label, value: String(o.value), selected: list.includes(String(o.value)) })) } });
        break;
      case 'checkbox':
        widgets.push({ selectionInput: { name: q.id, type: 'SWITCH', items: [{ text: q.label, value: 'true', selected: q.default === true || q.default === 'true' }] } });
        break;
      case 'user':
      case 'users':
        // People picker: Chat's user data source searches the organisation's directory.
        widgets.push({ selectionInput: { name: q.id, label, type: 'MULTI_SELECT', multiSelectMaxSelectedItems: q.type === 'user' ? 1 : 20, multiSelectMinQueryLength: 1, platformDataSource: { commonDataSource: 'USER' }, items: list.map((id) => ({ text: names[id] || id, value: id, selected: true })) } });
        break;
      default:
    }
  }
  widgets.push({ buttonList: { buttons: [{ text: spec.submit || 'Submit', color: { red: 0.043, green: 0.341, blue: 0.816, alpha: 1 }, onClick: { action: { function: 'gaic_form', parameters: [{ key: 'formId', value: spec.id }, { key: 'meta', value: JSON.stringify(spec.meta || {}) }] } } }] } });
  return { text: spec.title, cardsV2: [{ cardId: `form-${spec.id}`, card: { header: { title: spec.title.replace(/^gaic(\.now)? · /i, ''), subtitle: 'gaic.now' }, sections: [{ widgets }] } }] };
}

/** Read Chat `common.formInputs` into neutral answers (arrays for multi fields, booleans for switches). */
export function answersFromInputs(formInputs = {}, spec) {
  const out = {};
  const types = Object.fromEntries((spec?.questions || []).map((q) => [q.id, q.type]));
  for (const [k, v] of Object.entries(formInputs)) {
    const vals = v?.stringInputs?.value || [];
    const t = types[k];
    if (t === 'checkbox') out[k] = vals.includes('true');
    else if (['multiselect', 'users'].includes(t)) out[k] = vals;
    else out[k] = vals[0] ?? '';
  }
  for (const [k, t] of Object.entries(types)) if (t === 'checkbox' && !(k in out)) out[k] = false;
  return out;
}
