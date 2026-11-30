import { brandHtml } from './brand.js';
import { TIER_LABEL, REGION_LABELS } from './regulations/helpers.js';
import { STATUS_ICON } from './engine.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUS_LABEL = { draft: '📝 Draft', 'in-force': '✅ In force', 'phasing-in': '⏳ Phasing in', voluntary: '🤝 Voluntary', proposed: '💡 Proposed' };
const colorOf = (rag) => ({ green: '#16a34a', amber: '#f59e0b', red: '#e11d48', grey: '#94a3b8' }[rag.color]);

/** Markdown version (also used for email / wiki export). */
export function reportMarkdown(r) {
  const L = [];
  L.push(`# 🛡️ gaic.now Compliance Report – ${r.org.name}`);
  L.push(`Generated ${r.generatedAt.slice(0, 16).replace('T', ' ')} UTC`);
  L.push('');
  L.push(`## ${r.rag.icon} Overall compliance level: ${r.score ?? '–'}% (${r.rag.label})`);
  L.push(`- 🤖 AI systems: ${r.counts.systems} (🔴 high-risk: ${r.counts.high}, ⛔ prohibited: ${r.counts.prohibited})`);
  L.push(`- 📚 Regulations in scope: ${r.counts.regulations}`);
  L.push(`- 🧩 Open gaps: ${r.counts.openGaps}`);
  L.push('');
  L.push('## 🌍 By regulation');
  L.push('| Regulation | Status | Score | Systems |');
  L.push('|---|---|---|---|');
  for (const g of r.regulations) {
    L.push(`| ${g.regulation.shortName} | ${STATUS_LABEL[g.regulation.status]} | ${g.rag.icon} ${g.score}% | ${g.systems.map((s) => `${s.name} (${s.tier})`).join(', ')} |`);
  }
  L.push('');
  L.push('## 🧭 By control domain');
  for (const d of r.domains) L.push(`- ${d.rag.icon} ${d.domain}: ${d.score}%`);
  L.push('');
  L.push('## 🤖 By AI system');
  for (const a of r.assessments) {
    L.push(`### ${a.rag.icon} ${a.system.name} – ${a.score ?? '–'}% · ${TIER_LABEL[a.topTier]}`);
    for (const reg of a.regulations) L.push(`- ${reg.rag.icon} ${reg.regulation.shortName}: ${reg.score}% (${TIER_LABEL[reg.tier]})`);
  }
  L.push('');
  L.push('## 🎯 Top 10 next actions');
  r.gaps.slice(0, 10).forEach((g, i) => {
    L.push(`${i + 1}. ${g.control.icon} **${g.control.name}** (${g.controlId}) – ${g.systemName}. Closes ${g.obligations.length} obligation(s) across ${g.regulations.join(', ')}.`);
  });
  L.push('');
  L.push('_gaic.now maps public regulatory texts to controls to support compliance work. It is not legal advice; confirm interpretations with counsel._');
  return L.join('\n');
}

/** Standalone, print-ready HTML report. */
function reportHtmlRaw(r) {
  const gauge = (score, size = 140) => {
    const pct = score ?? 0;
    const c = colorOf(r.rag);
    return `<div class="gauge" style="--p:${pct};--c:${c};width:${size}px;height:${size}px"><span>${score ?? '–'}%</span></div>`;
  };
  const bar = (s, ragv) => `<div class="bar"><i style="width:${s}%;background:${colorOf(ragv)}"></i></div>`;

  const regRows = r.regulations.map((g) => `
    <tr><td><b>${esc(g.regulation.shortName)}</b><br><small>${esc(g.regulation.regulator)}</small></td>
    <td>${STATUS_LABEL[g.regulation.status]}</td>
    <td>${bar(g.score, g.rag)} ${g.rag.icon} ${g.score}%</td>
    <td>${g.systems.map((s) => `${esc(s.name)} <small>(${esc(s.tier)})</small>`).join('<br>')}</td></tr>`).join('');

  const systems = r.assessments.map((a) => `
    <div class="card">
      <h3>${a.rag.icon} ${esc(a.system.name)} <span class="pill">${TIER_LABEL[a.topTier]}</span></h3>
      <p class="muted">${esc(a.system.description || '')}</p>
      <p class="muted">🌍 ${a.system.profile.regions.map((x) => esc(REGION_LABELS[x] || x)).join(' · ')}</p>
      <table><tr><th>Regulation</th><th>Tier</th><th>Score</th></tr>
      ${a.regulations.map((reg) => `<tr><td>${esc(reg.regulation.shortName)}</td><td>${TIER_LABEL[reg.tier]}</td><td>${bar(reg.score, reg.rag)} ${reg.score}%</td></tr>`).join('')}
      </table>
      <details><summary>Obligation detail</summary>
      ${a.regulations.map((reg) => `<h4>${esc(reg.regulation.shortName)}</h4><ul>${reg.obligationScores.map((o) => `<li>${o.controls.map((c) => STATUS_ICON[c.status]).join('')} <b>${esc(o.obligation.ref)}</b> ${esc(o.obligation.title)}</li>`).join('')}</ul>
        ${reg.upcoming.length ? `<p class="muted">⏳ Upcoming: ${reg.upcoming.map((u) => `${esc(u.title)} (from ${u.when.effective})`).join('; ')}</p>` : ''}`).join('')}
      </details>
    </div>`).join('');

  const gaps = r.gaps.slice(0, 10).map((g, i) => `
    <li><span class="ico">${g.control.icon}</span><div><b>${i + 1}. ${esc(g.control.name)}</b> <small>${g.controlId} · ${esc(g.systemName)}</small><br>
    <small>Closes ${g.obligations.length} obligation(s): ${g.regulations.map(esc).join(', ')}. Evidence: ${g.control.evidence.map(esc).join(', ')}</small></div></li>`).join('');

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>gaic.now Compliance Report – ${esc(r.org.name)}</title>
<style>
:root{--ink:#0f172a;--muted:#64748b;--bg:#f8fafc;--brand:#7c3aed;--brand2:#06b6d4}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--ink);background:var(--bg)}
header{background:linear-gradient(120deg,var(--brand),#db2777 55%,var(--brand2));color:#fff;padding:32px 40px;display:flex;gap:32px;align-items:center;flex-wrap:wrap}
header h1{margin:0;font-size:28px}header p{margin:4px 0 0;opacity:.9}
.gauge{border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),#ffffff33 0);display:grid;place-items:center;flex:none}
.gauge span{background:#fff;color:var(--ink);border-radius:50%;width:72%;height:72%;display:grid;place-items:center;font-size:30px;font-weight:800}
main{max-width:1100px;margin:0 auto;padding:24px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;margin:-48px 0 24px}
.kpi{background:#fff;border-radius:16px;padding:16px 20px;box-shadow:0 6px 24px #0f172a14}.kpi b{font-size:26px;display:block}
.card{background:#fff;border-radius:16px;padding:20px 24px;box-shadow:0 2px 12px #0f172a0d;margin-bottom:16px}
h2{margin:32px 0 12px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:8px;border-bottom:1px solid #e2e8f0;vertical-align:top}
.bar{display:inline-block;width:90px;height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;vertical-align:middle;margin-right:6px}.bar i{display:block;height:100%}
.pill{font-size:12px;background:#f1f5f9;border-radius:99px;padding:2px 10px;font-weight:600}
.muted,small{color:var(--muted)}ul.gaps{list-style:none;padding:0}ul.gaps li{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #e2e8f0}
.ico{font-size:24px}.domains{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
footer{color:var(--muted);font-size:12px;text-align:center;padding:24px}
@media print{header{-webkit-print-color-adjust:exact;print-color-adjust:exact}details{display:block}details>*{display:block}}
</style></head><body>
<header>${gauge(r.score)}<div><h1>🛡️ gaic.now Compliance Report</h1><p><b>${esc(r.org.name)}</b> · ${r.rag.icon} ${r.rag.label}</p>
<p>Generated ${esc(r.generatedAt.slice(0, 16).replace('T', ' '))} UTC · ${r.org.platform === 'teams' ? '🟪 Microsoft Teams' : '🟩 Slack'}</p></div></header>
<main>
<div class="kpis">
 <div class="kpi">🤖<b>${r.counts.systems}</b>AI systems</div>
 <div class="kpi">🔴<b>${r.counts.high}</b>High-risk systems</div>
 <div class="kpi">⛔<b>${r.counts.prohibited}</b>Prohibited-use flags</div>
 <div class="kpi">📚<b>${r.counts.regulations}</b>Regulations in scope</div>
 <div class="kpi">🧩<b>${r.counts.openGaps}</b>Open gaps</div>
</div>
<h2>🌍 Compliance by regulation</h2><div class="card"><table><tr><th>Regulation</th><th>Status</th><th>Score</th><th>Systems</th></tr>${regRows}</table></div>
<h2>🧭 Compliance by control domain</h2><div class="domains">${r.domains.map((d) => `<div class="card"><b>${d.rag.icon} ${esc(d.domain)}</b><br>${bar(d.score, d.rag)} ${d.score}%</div>`).join('')}</div>
<h2>🎯 Top 10 next actions</h2><div class="card"><ul class="gaps">${gaps || '<li>🎉 No open gaps</li>'}</ul></div>
<h2>🤖 AI systems</h2>${systems || '<p>No AI systems registered yet. Use <code>/gaic register</code>.</p>'}
</main>
<footer>gaic.now – Get AI Compliant Now. Maps public regulatory texts to controls to support compliance work; not legal advice. Draft and proposed regimes are marked and should be confirmed against final texts.</footer>
</body></html>`;
}

/** Same document with the gaic.now brand highlight. */
export const reportHtml = (...args) => brandHtml(reportHtmlRaw(...args));
