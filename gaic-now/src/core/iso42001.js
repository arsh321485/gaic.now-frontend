import { brandHtml } from './brand.js';
import { CONTROLS } from './controls.js';
import { REGULATIONS } from './regulations/index.js';
import { STATUS_SCORE, controlStatus, rag } from './engine.js';

/**
 * ISO/IEC 42001:2023 backbone. Every gaic.now control maps to the clauses (4–10) and
 * Annex A controls it provides evidence for. Because every law's obligations already map
 * to these controls, the same evidence counts towards each law AND towards certification.
 * Clause and control titles are paraphrased; check them against the purchased standard.
 */
export const ISO_CLAUSES = [
  { ref: '4', title: 'Context of the organisation', items: [['4.1', 'Organisation and its context'], ['4.2', 'Needs of interested parties'], ['4.3', 'Scope of the AI management system'], ['4.4', 'AI management system']] },
  { ref: '5', title: 'Leadership', items: [['5.1', 'Leadership and commitment'], ['5.2', 'AI policy'], ['5.3', 'Roles, responsibilities and authorities']] },
  { ref: '6', title: 'Planning', items: [['6.1.2', 'AI risk assessment'], ['6.1.3', 'AI risk treatment'], ['6.1.4', 'AI system impact assessment'], ['6.2', 'AI objectives'], ['6.3', 'Planning of changes']] },
  { ref: '7', title: 'Support', items: [['7.1', 'Resources'], ['7.2', 'Competence'], ['7.3', 'Awareness'], ['7.4', 'Communication'], ['7.5', 'Documented information']] },
  { ref: '8', title: 'Operation', items: [['8.1', 'Operational planning and control'], ['8.2', 'AI risk assessment (operation)'], ['8.3', 'AI risk treatment (operation)'], ['8.4', 'AI system impact assessment (operation)']] },
  { ref: '9', title: 'Performance evaluation', items: [['9.1', 'Monitoring, measurement, analysis'], ['9.2', 'Internal audit'], ['9.3', 'Management review']] },
  { ref: '10', title: 'Improvement', items: [['10.1', 'Continual improvement'], ['10.2', 'Nonconformity and corrective action']] },
];

export const ISO_ANNEX_A = [
  { ref: 'A.2', title: 'Policies related to AI', items: [['A.2.2', 'AI policy'], ['A.2.3', 'Alignment with other policies'], ['A.2.4', 'Review of the AI policy']] },
  { ref: 'A.3', title: 'Internal organisation', items: [['A.3.2', 'AI roles and responsibilities'], ['A.3.3', 'Reporting of concerns']] },
  { ref: 'A.4', title: 'Resources for AI systems', items: [['A.4.2', 'Resource documentation'], ['A.4.3', 'Data resources'], ['A.4.4', 'Tooling resources'], ['A.4.5', 'System and computing resources'], ['A.4.6', 'Human resources']] },
  { ref: 'A.5', title: 'Assessing impacts of AI systems', items: [['A.5.2', 'Impact assessment process'], ['A.5.3', 'Documentation of impact assessments'], ['A.5.4', 'Impact on individuals and groups'], ['A.5.5', 'Societal impacts']] },
  { ref: 'A.6', title: 'AI system life cycle', items: [['A.6.1.2', 'Objectives for responsible development'], ['A.6.1.3', 'Responsible design and development processes'], ['A.6.2.2', 'Requirements and specification'], ['A.6.2.3', 'Design and development documentation'], ['A.6.2.4', 'Verification and validation'], ['A.6.2.5', 'Deployment'], ['A.6.2.6', 'Operation and monitoring'], ['A.6.2.7', 'Technical documentation'], ['A.6.2.8', 'Event logs']] },
  { ref: 'A.7', title: 'Data for AI systems', items: [['A.7.2', 'Data for development and enhancement'], ['A.7.3', 'Acquisition of data'], ['A.7.4', 'Quality of data'], ['A.7.5', 'Data provenance'], ['A.7.6', 'Data preparation']] },
  { ref: 'A.8', title: 'Information for interested parties', items: [['A.8.2', 'Documentation and information for users'], ['A.8.3', 'External reporting'], ['A.8.4', 'Communication of incidents'], ['A.8.5', 'Information for interested parties']] },
  { ref: 'A.9', title: 'Use of AI systems', items: [['A.9.2', 'Processes for responsible use'], ['A.9.3', 'Objectives for responsible use'], ['A.9.4', 'Intended use']] },
  { ref: 'A.10', title: 'Third-party and customer relationships', items: [['A.10.2', 'Allocating responsibilities'], ['A.10.3', 'Suppliers'], ['A.10.4', 'Customers']] },
];

/** gaic.now control -> ISO/IEC 42001 clauses and Annex A controls. */
export const CONTROL_TO_ISO = {
  'GOV-01': ['5.1', '5.3', '7.1', 'A.3.2', 'A.3.3', 'A.4.6'],
  'GOV-02': ['5.2', 'A.2.2', 'A.2.3', 'A.2.4', 'A.9.2', 'A.9.3'],
  'GOV-03': ['7.2', '7.3', 'A.4.6'],
  'INV-01': ['4.3', 'A.4.2', 'A.4.4', 'A.4.5', 'A.9.4'],
  'RSK-01': ['6.1.2', '8.2'],
  'RSK-02': ['6.1.2', 'A.9.4'],
  'RSK-03': ['6.1.3', '8.1', '8.3', 'A.6.1.2'],
  'IMP-01': ['6.1.4', '8.4', 'A.5.2', 'A.5.3', 'A.5.4', 'A.5.5'],
  'DAT-01': ['A.4.3', 'A.7.2', 'A.7.3', 'A.7.4', 'A.7.5', 'A.7.6'],
  'DAT-02': ['A.7.3', 'A.7.5'],
  'FAIR-01': ['A.5.4', 'A.6.2.4', 'A.7.4'],
  'TST-01': ['A.6.2.4', 'A.6.2.5'],
  'TST-02': ['A.6.2.4', 'A.6.1.3'],
  'DOC-01': ['7.5', 'A.6.2.2', 'A.6.2.3', 'A.6.2.7'],
  'DOC-02': ['A.6.2.8'],
  'TRN-01': ['7.4', 'A.8.2', 'A.8.5'],
  'TRN-02': ['A.8.2'],
  'TRN-03': ['A.8.3', 'A.8.5'],
  'HUM-01': ['A.6.2.6', 'A.9.2'],
  'HUM-02': ['A.3.3', 'A.8.5'],
  'MON-01': ['9.1', 'A.6.2.6'],
  'INC-01': ['10.2', 'A.8.4'],
  'REG-01': ['4.2'],
  'REG-02': ['9.2'],
  'VEN-01': ['A.10.2', 'A.10.3', 'A.10.4'],
  'MS-01': ['4.1', '4.2', '4.3', '4.4'],
  'MS-02': ['6.2', '6.3'],
  'MS-03': ['9.2'],
  'MS-04': ['9.3', '10.1', '10.2'],
};

const ALL_ITEMS = [...ISO_CLAUSES, ...ISO_ANNEX_A].flatMap((g) => g.items.map(([ref, title]) => ({ ref, title, group: g.ref, groupTitle: g.title })));
export const ISO_ITEMS = ALL_ITEMS;

/** ISO refs -> controls that provide evidence for them. */
export const ISO_TO_CONTROLS = Object.fromEntries(ALL_ITEMS.map((i) => [i.ref, Object.keys(CONTROL_TO_ISO).filter((c) => CONTROL_TO_ISO[c].includes(i.ref))]));

/** ISO refs a law obligation counts towards (via its controls). */
export const isoRefsFor = (controls = []) => [...new Set(controls.flatMap((c) => CONTROL_TO_ISO[c] || []))];

/** Which laws also require each control (for the Statement of Applicability). */
function lawsByControl() {
  const out = {};
  for (const r of REGULATIONS) {
    if (r.id === 'iso-42001') continue;
    for (const o of r.obligations) for (const c of o.controls) (out[c] ||= new Set()).add(r.shortName);
  }
  return out;
}

/** Status of one control across the org (org-level evidence, or the average across systems). */
function orgControlScore(org, controlId) {
  const ev = [...(org.evidence || [])].reverse().find((e) => e.scope === 'org' && e.controlId === controlId);
  if (ev) return ev.status === 'na' ? null : STATUS_SCORE[ev.status];
  if (!org.systems.length) return 0;
  const vals = org.systems.map((s) => controlStatus(org, s.id, controlId).status).filter((st) => st !== 'na').map((st) => STATUS_SCORE[st]);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

const statusFor = (score) => (score == null ? 'na' : score >= 1 ? 'implemented' : score >= 0.5 ? 'partial' : score > 0 ? 'planned' : 'missing');

/**
 * Certification readiness: every clause and Annex A control with its status,
 * the controls behind it and the laws that also require them.
 */
export function isoReadiness(org) {
  const laws = lawsByControl();
  const ctl = Object.fromEntries(Object.keys(CONTROL_TO_ISO).map((c) => [c, orgControlScore(org, c)]));
  const items = ALL_ITEMS.map((i) => {
    const controls = ISO_TO_CONTROLS[i.ref];
    const scores = controls.map((c) => ctl[c]).filter((v) => v != null);
    const score = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    return { ...i, controls, score, status: statusFor(score), laws: [...new Set(controls.flatMap((c) => [...(laws[c] || [])]))] };
  });
  const groups = [...ISO_CLAUSES, ...ISO_ANNEX_A].map((g) => {
    const its = items.filter((i) => i.group === g.ref && i.score != null);
    const score = its.length ? Math.round((its.reduce((a, b) => a + b.score, 0) / its.length) * 100) : null;
    return { ref: g.ref, title: g.title, annex: g.ref.startsWith('A.'), score, rag: rag(score) };
  });
  const counted = items.filter((i) => i.score != null);
  const score = counted.length ? Math.round((counted.reduce((a, b) => a + b.score, 0) / counted.length) * 100) : null;
  const clauseScore = Math.round(groups.filter((g) => !g.annex && g.score != null).reduce((a, g, _, arr) => a + g.score / arr.length, 0));
  const nextControls = Object.entries(ctl).filter(([, v]) => v != null && v < 1).map(([c, v]) => ({ controlId: c, control: CONTROLS[c], score: v, isoRefs: CONTROL_TO_ISO[c], laws: [...(laws[c] || [])] }))
    .sort((a, b) => (b.isoRefs.length + b.laws.length) * (1 - b.score) - (a.isoRefs.length + a.laws.length) * (1 - a.score));
  const stage = score == null ? 'Not started' : score >= 90 ? 'Ready for stage 2 audit' : score >= 70 ? 'Ready for stage 1 audit' : score >= 40 ? 'Building the management system' : 'Getting started';
  return { score, rag: rag(score), clauseScore, groups, items, nextControls, stage };
}

/** Statement of Applicability (Annex A) as HTML, for auditors. */
function soaHtmlRaw(org, now = new Date()) {
  const r = isoReadiness(org);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = { implemented: '✅', partial: '🟨', planned: '🗓️', missing: '❌', na: '➖' };
  const rows = (filter) => r.items.filter(filter).map((i) => `<tr><td><b>${esc(i.ref)}</b></td><td>${esc(i.title)}</td><td>${i.status === 'na' ? 'Excluded (justify)' : 'Applicable'}</td><td>${icon[i.status]} ${esc(i.status)}</td><td>${esc(i.controls.join(', '))}</td><td>${esc(i.laws.slice(0, 6).join(', '))}${i.laws.length > 6 ? '…' : ''}</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ISO/IEC 42001 readiness · ${esc(org.name)}</title>
<style>body{font:15px/1.5 Inter,system-ui,sans-serif;color:#0d1433;max-width:1100px;margin:0 auto;padding:24px}h1{font-size:28px;margin:0 0 4px}h2{margin:28px 0 8px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{border-bottom:1px solid #dfe3f5;padding:7px 8px;text-align:left;vertical-align:top}th{background:#eef1ff}.k{display:inline-block;background:#2140ff;color:#fff;border-radius:10px;padding:10px 16px;margin:6px 8px 0 0}.k b{font-size:24px;display:block}small{color:#4b557a}</style></head><body>
<h1>ISO/IEC 42001 certification readiness</h1><small>${esc(org.name)} · generated by gaic.now on ${now.toISOString().slice(0, 10)} · not legal or certification advice</small>
<div><span class="k"><b>${r.score ?? '–'}%</b>Overall readiness</span><span class="k"><b>${r.clauseScore}%</b>Clauses 4–10</span><span class="k"><b>${esc(r.stage)}</b>Stage</span></div>
<h2>Management system clauses (4–10)</h2><table><tr><th>Clause</th><th>Requirement</th><th>Applicability</th><th>Status</th><th>gaic.now controls</th><th>Also required by</th></tr>${rows((i) => !i.ref.startsWith('A.'))}</table>
<h2>Statement of Applicability (Annex A)</h2><table><tr><th>Control</th><th>Title</th><th>Applicability</th><th>Status</th><th>gaic.now controls</th><th>Also required by</th></tr>${rows((i) => i.ref.startsWith('A.'))}</table>
<p><small>Titles are paraphrased. Justify any exclusions and confirm against the published standard before your certification audit.</small></p></body></html>`;
}

/** Same document with the gaic.now brand highlight. */
export const soaHtml = (...args) => brandHtml(soaHtmlRaw(...args));
