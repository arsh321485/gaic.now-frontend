/**
 * gaic.now contextual images: HTML templates for every visual spec from src/core/visuals.js.
 * Pure string functions with no dependencies, so the same code runs on the server (rendered to
 * PNG by src/visuals/service.js) and in the browser (card gallery and prototype).
 *
 * Canvas: 1000 CSS px wide, rendered at 2x. Fonts: Outfit (headings, numbers), Inter (text).
 * Colours follow docs/brand-guidelines.md: cobalt, ink, mint (brand mark only), sun, coral.
 */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const VISUAL_WIDTH = 1000;

const RAG = { green: '#12b886', amber: '#f5a300', red: '#ff4f6e', grey: '#9aa3c7' };
const TIER = { prohibited: ['Prohibited', '#7a0019', '#ffe3e8'], high: ['High risk', '#c4183c', '#ffe6eb'], limited: ['Limited risk', '#8a5a00', '#fff1cc'], minimal: ['Minimal risk', '#0b7a55', '#dcf7ec'], framework: ['Framework', '#1a33cc', '#e6eaff'] };
const STATUS = { 'In force': ['#0b7a55', '#dcf7ec'], 'Phasing in': ['#1a33cc', '#e6eaff'], Draft: ['#8a5a00', '#fff1cc'], Proposed: ['#6b3fd1', '#efe8ff'], Voluntary: ['#4b557a', '#eceffa'] };
const STATUS_RAW = { 'in-force': 'In force', 'phasing-in': 'Phasing in', draft: 'Draft', proposed: 'Proposed', voluntary: 'Voluntary' };

export const VISUAL_CSS = `
.gv{--cob:#2140ff;--ink:#0d1433;--mute:#56608a;--line:#e3e7f6;--sky:#eef1ff;--mint:#3dffc0;--mintink:#04261b;--sun:#ffc531;--cor:#ff4f6e;
  width:1000px;box-sizing:border-box;background:#fff;color:var(--ink);font:500 26px/1.4 Inter,system-ui,"Noto Color Emoji",sans-serif;overflow:hidden;border-radius:0;-webkit-font-smoothing:antialiased}
.gv *{box-sizing:border-box}
.gv b,.gv strong{font-weight:700}
.gv .vh{background:var(--cob);color:#fff;padding:26px 44px 24px;display:flex;align-items:center;gap:24px;position:relative;overflow:hidden}
.gv .vh::after{content:"";position:absolute;right:-60px;top:-90px;width:300px;height:300px;border-radius:50%;background:#ffffff12}
.gv .vlogo{font:800 40px/1 Outfit,sans-serif;display:flex;align-items:center;letter-spacing:-.5px;flex:none}
.gv .vlogo .bx{position:relative;padding:3px 9px 7px;margin-right:3px}
.gv .vlogo .bx::before{content:"";position:absolute;inset:0;border:4px solid var(--mint);border-radius:12px;-webkit-mask:linear-gradient(#000 0 0) top/100% 100% no-repeat,radial-gradient(circle at 100% 0,transparent 15px,#000 16px);-webkit-mask-composite:source-in;mask-composite:intersect}
.gv .vlogo .bx i{font-style:normal;color:var(--mint)}
.gv .vlogo svg{position:absolute;right:-9px;top:-11px;width:20px;height:20px;color:var(--mint)}
.gv .vhk{margin-left:auto;text-align:right;position:relative;z-index:1}
.gv .vhk .k{font:700 17px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#c9d2ff}
.gv .vhk .o{font:600 23px/1.2 Inter,sans-serif;margin-top:8px;color:#fff;max-width:520px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gv .vb{padding:36px 44px 34px}
.gv .vf{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:16px 44px;background:var(--sky);color:var(--mute);font:500 18px/1.3 Inter,sans-serif}
.gv .vf .gn{background:var(--mintink);color:#fff;border-radius:7px;padding:1px 8px 3px;font-weight:700}
.gv .vf .gn i{font-style:normal;color:var(--mint)}
.gv h1{font:800 46px/1.08 Outfit,sans-serif;margin:0;letter-spacing:-.5px}
.gv h2{font:700 30px/1.15 Outfit,sans-serif;margin:0}
.gv h3{font:700 19px/1.2 Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);margin:0 0 14px}
.gv .sub{color:var(--mute);font-size:24px;margin-top:8px}
.gv .row{display:flex;gap:28px;align-items:center}
.gv .grid2{display:grid;grid-template-columns:1fr 1fr;gap:26px 34px}
.gv .sp{height:30px}
.gv .hr{height:2px;background:var(--line);margin:28px 0}
.gv .ring{flex:none;position:relative;width:210px;height:210px}
.gv .ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.gv .ring .v{position:absolute;inset:0;display:grid;place-items:center;text-align:center;font:800 60px/1 Outfit,sans-serif}
.gv .ring .v small{display:block;font:600 18px/1 Inter,sans-serif;color:var(--mute);margin-top:6px;letter-spacing:.06em;text-transform:uppercase}
.gv .ring.sm{width:120px;height:120px}.gv .ring.sm .v{font-size:36px}
.gv .pill{display:inline-flex;align-items:center;gap:8px;border-radius:99px;padding:5px 15px 6px;font:700 20px/1.1 Inter,sans-serif;white-space:nowrap}
.gv .dot{width:16px;height:16px;border-radius:50%;flex:none;display:inline-block}
.gv .tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.gv .tiles.t3{grid-template-columns:repeat(3,minmax(0,1fr))}
.gv .tile{background:var(--sky);border-radius:20px;padding:18px 20px 16px;min-width:0}
.gv .tile .n{font:800 44px/1 Outfit,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gv .tile .n.sm{font-size:30px;line-height:44px}
.gv .tile .l{font:700 18px/1.2 Inter,sans-serif;color:var(--mute);text-transform:uppercase;letter-spacing:.06em;margin-top:8px}
.gv .tile .s{font-size:19px;color:var(--mute);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gv .bars{display:grid;gap:14px}
.gv .bar{display:grid;grid-template-columns:minmax(0,300px) 1fr 76px;gap:18px;align-items:center;font-size:24px}
.gv .bar .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.gv .bar .tr{height:18px;border-radius:99px;background:#e9ecf7;overflow:hidden}
.gv .bar .tr i{display:block;height:100%;border-radius:99px}
.gv .bar .pc{font:800 26px/1 Outfit,sans-serif;text-align:right}
.gv .list{display:grid;gap:14px;margin:0;padding:0;list-style:none}
.gv .li{display:flex;gap:16px;align-items:flex-start;font-size:24px;line-height:1.35}
.gv .num{flex:none;width:40px;height:40px;border-radius:12px;background:var(--cob);color:#fff;display:grid;place-items:center;font:800 22px/1 Outfit,sans-serif;margin-top:-2px}
.gv .ic{flex:none;width:40px;height:40px;border-radius:12px;background:var(--sky);display:grid;place-items:center;font-size:22px;margin-top:-2px}
.gv .chk{flex:none;width:30px;height:30px;border-radius:9px;border:3px solid #c3c9e4;margin-top:2px;display:grid;place-items:center;color:#fff;font:800 18px/1 Inter,sans-serif}
.gv .chk.on{background:var(--rg,#12b886);border-color:var(--rg,#12b886)}
.gv .chk.half{background:linear-gradient(135deg,#f5a300 50%,#fff 50%);border-color:#f5a300}
.gv .chk.plan{border-color:#9aa3c7;border-style:dashed}
.gv .chk.na{background:#e9ecf7;border-color:#e9ecf7;color:#9aa3c7}
.gv .chk.no{border-color:#ff4f6e}
.gv .mute{color:var(--mute)}
.gv .small{font-size:20px}
.gv .code{font:600 21px/1 ui-monospace,Menlo,monospace;background:var(--sky);color:#1a33cc;border-radius:8px;padding:3px 8px}
.gv .rc{display:inline-grid;place-items:center;min-width:56px;height:34px;padding:0 8px;border-radius:9px;background:var(--ink);color:#fff;font:800 17px/1 Outfit,sans-serif;letter-spacing:.04em;vertical-align:2px}
.gv .q{border-left:5px solid var(--line);padding-left:16px;color:var(--mute);font-style:italic}
.gv .panel{border:2px solid var(--line);border-radius:22px;padding:22px 24px}
.gv .panel+.panel{margin-top:18px}
.gv .callout{display:flex;gap:16px;align-items:flex-start;background:#fff5d6;border-radius:18px;padding:18px 22px;font-size:23px}
.gv .callout.red{background:#ffe6eb}
.gv .callout.cob{background:var(--sky)}
.gv .sec+.sec{margin-top:24px}
.gv .sec p{margin:0}
.gv .panel p{font-size:22px;color:var(--mute)}
.gv .sec p+p,.gv .sec p+.list,.gv .sec .list+p{margin-top:12px}
.gv .facts{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:12px 26px;font-size:23px}
.gv .facts dt{font-weight:700;color:var(--mute)}
.gv .facts dd{margin:0}
.gv .ctx{color:var(--mute);font-size:20px;margin-top:22px}
.gv .count{font:800 120px/0.9 Outfit,sans-serif;letter-spacing:-3px}
.gv .tl{display:grid;gap:0}
.gv .tl .e{display:grid;grid-template-columns:150px 30px 1fr;gap:14px;align-items:start;min-height:66px}
.gv .tl .d{font:800 24px/1.2 Outfit,sans-serif;text-align:right}
.gv .tl .d small{display:block;font:600 17px/1.2 Inter,sans-serif;color:var(--mute)}
.gv .tl .p{position:relative;height:100%}
.gv .tl .p::before{content:"";position:absolute;left:13px;top:8px;bottom:-8px;width:4px;background:var(--line)}
.gv .tl .e:last-child .p::before{display:none}
.gv .tl .p::after{content:"";position:absolute;left:5px;top:6px;width:20px;height:20px;border-radius:50%;background:var(--cob);border:4px solid #dfe5ff}
.gv .tl .p.hot::after{background:var(--cor);border-color:#ffd9e0}
.gv .tl .t{font-size:23px;line-height:1.3;padding-bottom:16px}
.gv .reg{border:2px solid var(--line);border-radius:22px;overflow:hidden}
.gv .reg+.reg{margin-top:18px}
.gv .reg .rh{display:flex;align-items:center;gap:14px;padding:16px 22px;background:var(--sky);font:700 26px/1.2 Outfit,sans-serif}
.gv .reg .rb{padding:18px 22px;display:grid;grid-template-columns:1.25fr 1fr;gap:24px}
.gv .law{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:22px;padding:6px 0;border-bottom:1px dashed var(--line)}
.gv .law:last-child{border-bottom:0}
.gv .law .nm{font-weight:700}
.gv .law .nx{font-size:18px;color:var(--mute)}
.gv .badge{display:inline-block;background:var(--mintink);color:var(--mint);border-radius:10px;padding:4px 12px;font:800 18px/1.1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;margin-bottom:12px}
.gv .two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.gv .sys{display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line);font-size:23px}
.gv .sys:last-child{border-bottom:0}
`;

/* ───────────── shared pieces ───────────── */

const SPARK = '<svg viewBox="-1.05 -1.05 2.1 2.1"><path d="M0 -1C0.09 -0.36 0.36 -0.09 1 0C0.36 0.09 0.09 0.36 0 1C-0.09 0.36 -0.36 0.09 -1 0C-0.36 -0.09 -0.09 -0.36 0 -1Z" fill="currentColor"/></svg>';
const logo = () => `<span class="vlogo"><span class="bx">g<i>ai</i>c${SPARK}</span>.now</span>`;
const brand = () => '<span class="gn">g<i>ai</i>c.now</span>';

function frame(v, body, foot) {
  const right = [v.org, v.date && fmtDate(v.date)].filter(Boolean).join(' · ');
  return `<div class="gv" data-kind="${esc(v.kind)}"><header class="vh">${logo()}<div class="vhk"><div class="k">${esc(v.title || '')}</div>${right ? `<div class="o">${esc(right)}</div>` : ''}</div></header>
<div class="vb">${body}</div>
<footer class="vf"><span>${brand()} · Get AI Compliant Now</span><span>${esc(foot || 'Not legal advice')}</span></footer></div>`;
}

const ragColor = (r) => RAG[r?.key] || RAG.grey;
function ring(score, r, { size = '', label = '' } = {}) {
  const c = 2 * Math.PI * 42;
  const v = score == null ? 0 : Math.max(0, Math.min(100, score));
  return `<div class="ring ${size}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#e9ecf7" stroke-width="12"/><circle cx="50" cy="50" r="42" fill="none" stroke="${ragColor(r)}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(c * v) / 100} ${c}"/></svg><div class="v"><div>${score == null ? '–' : `${score}%`}${label ? `<small>${esc(label)}</small>` : ''}</div></div></div>`;
}
const ragPill = (r) => `<span class="pill" style="background:${ragColor(r)}22;color:${r?.key === 'amber' ? '#8a5a00' : ragColor(r)}"><span class="dot" style="background:${ragColor(r)}"></span>${esc(r?.label || '')}</span>`;
const tierPill = (t, label) => { const [l, fg, bg] = TIER[t] || [label || t, '#4b557a', '#eceffa']; return `<span class="pill" style="background:${bg};color:${fg}">${esc(label || l)}</span>`; };
const statusPill = (s) => { const w = STATUS_RAW[s] || s; const [fg, bg] = STATUS[w] || ['#4b557a', '#eceffa']; return `<span class="pill" style="background:${bg};color:${fg};font-size:17px;padding:3px 11px 4px">${esc(w)}</span>`; };
const rc = (code) => `<span class="rc">${esc(code)}</span>`;
function bar(name, score, r, extra = '') {
  const v = score == null ? 0 : score;
  return `<div class="bar"><span class="nm">${esc(name)}${extra}</span><span class="tr"><i style="width:${v}%;background:${ragColor(r)}"></i></span><span class="pc">${score == null ? '–' : `${score}%`}</span></div>`;
}
const ragOf = (score) => ({ key: score == null ? 'grey' : score >= 80 ? 'green' : score >= 50 ? 'amber' : 'red' });
const tile = (n, l, s, sm) => `<div class="tile"><div class="n${sm ? ' sm' : ''}">${esc(n)}</div><div class="l">${esc(l)}</div>${s ? `<div class="s">${esc(s)}</div>` : ''}</div>`;
const fmtDate = (d) => { if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return esc(d || 'TBC'); const dt = new Date(`${d.slice(0, 10)}T00:00:00Z`); return `${dt.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dt.getUTCMonth()]} ${dt.getUTCFullYear()}`; };
const actionList = (items) => `<ol class="list">${items.map((a, i) => `<li class="li"><span class="num">${i + 1}</span><span><b>${esc(a.name)}</b>${a.system ? `<span class="mute"> · ${esc(a.system)}</span>` : ''}${a.closes ? `<div class="small mute">Closes ${a.closes} legal obligation${a.closes === 1 ? '' : 's'}</div>` : ''}</span></li>`).join('')}</ol>`;

/* ───────────── text helpers for the generic layout ───────────── */

const FLAG_CODE = { GB: 'UK', SA: 'KSA', AE: 'UAE', US: 'US', CA: 'CAN' };
function flagsToChips(s) {
  return s.replace(/([\u{1F1E6}-\u{1F1FF}])([\u{1F1E6}-\u{1F1FF}])/gu, (_, a, b) => {
    const code = String.fromCharCode(a.codePointAt(0) - 0x1f1e6 + 65, b.codePointAt(0) - 0x1f1e6 + 65);
    return `\u0002${FLAG_CODE[code] || code}\u0003`;
  }).replace(/🌐/g, '\u0002GLOBAL\u0003');
}

/** Inline markdown -> HTML (bold, code, italics, mentions, flags as region chips). */
function md(s, names = {}) {
  const t = flagsToChips(String(s ?? '').replace(/<@([^>|]+)(?:\|[^>]*)?>/g, (_, id) => `\u0004@${names[id] || 'teammate'}\u0005`));
  return esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<span class="code">$1</span>')
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<i>$2</i>')
    .replace(/\u0002([^\u0003]+)\u0003/g, '<span class="rc">$1</span>')
    .replace(/\u0004([^\u0005]+)\u0005/g, '<b style="color:#1a33cc">$1</b>');
}

const LEAD_RAG = { '🟢': 'green', '🟠': 'amber', '🟡': 'amber', '🔴': 'red', '⚪': 'grey' };
const LEAD_CHK = { '✅': 'on', '⬜': '', '❌': 'no', '🟨': 'half', '🗓️': 'plan', '🗓': 'plan', '➖': 'na' };
const EMOJI_LEAD = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s*/u;

function lineHtml(line, names) {
  const l = line.trim();
  if (!l) return '';
  let m;
  if ((m = l.match(/^(\d+)\.\s+(.*)$/))) return `<li class="li"><span class="num">${m[1]}</span><span>${md(m[2], names)}</span></li>`;
  if ((m = l.match(/^[•\-]\s+(.*)$/))) return `<li class="li"><span class="dot" style="background:#2140ff;margin-top:12px;width:12px;height:12px"></span><span>${md(m[1], names)}</span></li>`;
  if ((m = l.match(/^>\s?(.*)$/))) return `<p class="q">${md(m[1], names)}</p>`;
  for (const [e, k] of Object.entries(LEAD_RAG)) if (l.startsWith(e)) return `<li class="li"><span class="dot" style="background:${RAG[k]};margin-top:9px;width:18px;height:18px"></span><span>${md(l.slice(e.length).trim(), names)}</span></li>`;
  for (const [e, k] of Object.entries(LEAD_CHK)) if (l.startsWith(e)) {
    let rest = l.slice(e.length).replace(/^️/, '').trim();
    // several status marks in a row (one per control) become small marks
    const extra = [];
    while (Object.keys(LEAD_CHK).some((x) => rest.startsWith(x))) { const x = Object.keys(LEAD_CHK).find((y) => rest.startsWith(y)); extra.push(LEAD_CHK[x]); rest = rest.slice(x.length).replace(/^️/, '').trim(); }
    return `<li class="li"><span class="chk ${k}">${k === 'on' ? '✓' : k === 'no' ? '' : ''}</span><span>${md(rest, names)}</span></li>`;
  }
  if ((m = l.match(EMOJI_LEAD)) && l.length > m[0].length) return `<li class="li"><span class="ic">${m[1]}</span><span>${md(l.slice(m[0].length), names)}</span></li>`;
  return `<p>${md(l, names)}</p>`;
}

/** A section's text: an optional bold title line, then paragraphs and list rows. */
function sectionHtml(text, names) {
  const lines = String(text ?? '').split('\n');
  let title = '';
  const tm = lines[0]?.trim().match(/^(?:(\p{Extended_Pictographic}️?)\s*)?\*\*([^*]+)\*\*(.*)$/u);
  if (tm && lines.length > 1 && !tm[3].trim()) { title = `${tm[1] ? `${tm[1]} ` : ''}${tm[2]}`; lines.shift(); }
  let html = '';
  let inList = false;
  const MAX = 8;
  const rows = lines.filter((x) => x.trim());
  let shown = lines;
  if (rows.length > MAX + 1) { shown = rows.slice(0, MAX).concat(`_and ${rows.length - MAX} more_`); }
  for (const ln of shown) {
    const h = lineHtml(ln, names);
    if (!h) continue;
    const isLi = h.startsWith('<li');
    if (isLi && !inList) { html += '<ul class="list">'; inList = true; }
    if (!isLi && inList) { html += '</ul>'; inList = false; }
    html += h;
  }
  if (inList) html += '</ul>';
  return `${title ? `<h3>${md(title, names)}</h3>` : ''}${html}`;
}

function fieldTile(f, names) {
  const [head, ...rest] = String(f).split('\n');
  const label = head.replace(/\*\*/g, '').replace(EMOJI_LEAD, '').trim();
  const value = rest.join(' ').trim();
  const sm = value.length > 7;
  return `<div class="tile"><div class="n${sm ? ' sm' : ''}">${md(value, names)}</div><div class="l">${esc(label)}</div></div>`;
}

/* ───────────── layouts ───────────── */

/** Generic layout for any card: header, sections, stat tiles, facts and notes. */
function cardLayout(v, names) {
  const blocks = v.blocks || [];
  const head = blocks.find((b) => b.type === 'header');
  let body = '';
  if (head) {
    const hm = String(head.text).match(EMOJI_LEAD);
    body += `<div class="row" style="gap:20px;align-items:flex-start;margin-bottom:26px">${hm ? `<span class="ic" style="width:68px;height:68px;border-radius:20px;font-size:38px">${hm[1]}</span>` : ''}<h1 style="flex:1">${md(hm ? head.text.slice(hm[0].length) : head.text, names)}</h1></div>`;
  }
  let ctx = '';
  for (const b of blocks) {
    if (b === head) continue;
    if (b.type === 'header') body += `<h2 style="margin:24px 0 10px">${md(b.text, names)}</h2>`;
    if (b.type === 'divider') body += '<div class="hr"></div>';
    if (b.type === 'context') ctx += `<div class="ctx">${md(b.text, names)}</div>`;
    if (b.type === 'facts') body += `<dl class="facts sec">${b.items.map(([k, val]) => `<dt>${md(k, names)}</dt><dd>${md(val, names)}</dd>`).join('')}</dl>`;
    if (b.type === 'section') {
      const num = b.item ? `<span class="num" style="width:46px;height:46px;font-size:24px">${b.item}</span>` : '';
      const inner = sectionHtml(b.text, names);
      body += num ? `<div class="sec panel row" style="align-items:flex-start;gap:18px">${num}<div style="flex:1;min-width:0">${inner}</div></div>` : `<div class="sec">${inner}</div>`;
      if (b.fields?.length) body += `<div class="tiles sec${b.fields.length === 3 ? ' t3' : ''}" style="${b.fields.length === 2 ? 'grid-template-columns:1fr 1fr' : ''}">${b.fields.map((f) => fieldTile(f, names)).join('')}</div>`;
    }
  }
  return frame({ ...v, title: v.title || '' }, body + ctx);
}

function reportLayout(v) {
  const scope = v.scope ? `<div class="sub">${esc(v.scope)}</div>` : '';
  let body = `<div class="row" style="gap:40px">${ring(v.score, v.rag, { label: 'compliant' })}<div style="flex:1;min-width:0"><h1>Compliance level</h1>${scope}<div style="margin:16px 0 22px">${ragPill(v.rag)}</div>
  <div class="tiles">${tile(v.counts.systems, 'AI systems')}${tile(v.counts.high, 'High risk')}${tile(v.counts.regulations, 'Laws')}${tile(v.counts.gaps, 'Open gaps')}</div></div></div>`;
  body += `<div class="hr"></div><h3>By law</h3><div class="bars">${v.laws.map((l) => bar(l.name, l.score, l.rag, ['draft', 'proposed'].includes(l.status) ? ' <span class="mute small">(draft)</span>' : '')).join('') || '<p class="mute">No laws apply yet.</p>'}</div>`;
  body += '<div class="hr"></div><div class="grid2">';
  body += `<div><h3>Top actions</h3>${v.actions.length ? actionList(v.actions) : '<p>🎉 Nothing outstanding</p>'}</div>`;
  body += `<div><h3>Weakest areas</h3><div class="bars">${v.domains.map((d) => `<div class="bar" style="grid-template-columns:1fr 70px"><span class="nm">${esc(d.name)}</span><span class="pc" style="color:${ragColor(d.rag)}">${d.score ?? '–'}%</span></div>`).join('')}</div>${v.iso ? `<div class="callout cob" style="margin-top:22px"><span class="ic" style="background:#fff">🏅</span><span><b>ISO/IEC 42001 ${v.iso.score ?? '–'}%</b><div class="small mute">${esc(v.iso.stage)}</div></span></div>` : ''}</div></div>`;
  if (v.regions?.length) body += `<div class="hr"></div><h3>By region</h3><div class="two">${v.regions.map((r) => `<div class="row" style="gap:14px">${rc(r.code)}<span style="flex:1;font-weight:600">${esc(r.name)}</span><b style="font:800 28px Outfit;color:${ragColor(r.rag)}">${r.score ?? '–'}%</b></div>`).join('')}</div>`;
  return frame(v, body, 'Full report attached · Not legal advice');
}

function assessmentLayout(v) {
  let body = `${v.badge ? `<span class="badge">✓ ${esc(v.badge)}</span>` : ''}<div class="row" style="gap:36px">${ring(v.score, v.rag, { label: 'compliant' })}<div style="flex:1;min-width:0"><h1>${esc(v.name)}</h1><div class="row" style="gap:12px;margin-top:16px;flex-wrap:wrap">${tierPill(v.tier, `Highest tier: ${v.tierLabel}`)}${ragPill(v.rag)}</div><div class="sub">Assessed against ${v.laws.length + v.moreLaws} law${v.laws.length + v.moreLaws === 1 ? '' : 's'} in its regions</div></div></div>`;
  if (v.prohibited) body += '<div class="callout red" style="margin-top:24px"><span class="ic" style="background:#fff">⛔</span><span><b>At least one law treats this use as prohibited.</b> Escalate to legal before further use.</span></div>';
  body += '<div class="hr"></div>';
  body += v.laws.map((l) => `<div class="panel"><div class="row" style="gap:14px;flex-wrap:wrap"><h2 style="flex:1;min-width:300px">${esc(l.name)}</h2>${tierPill(l.tier, l.tierLabel)}<b style="font:800 32px Outfit;color:${ragColor(l.rag)};min-width:90px;text-align:right">${l.score ?? '–'}%</b></div>
    ${l.open.length ? `<ul class="list" style="margin-top:14px">${l.open.map((o) => `<li class="li small"><span class="chk ${o.status === 'missing' ? 'no' : 'half'}" style="width:26px;height:26px"></span><span><b>${esc(o.ref)}</b> ${esc(o.title)}</span></li>`).join('')}${l.more ? `<li class="li small mute" style="padding-left:42px">and ${l.more} more</li>` : ''}</ul>` : '<p class="small" style="margin-top:10px;color:#0b7a55"><b>✓ Every obligation has evidence</b></p>'}
    ${l.upcoming ? `<p class="small mute" style="margin-top:10px">⏳ ${esc(l.upcoming.title)} from ${fmtDate(l.upcoming.date)}</p>` : ''}</div>`).join('') || '<p class="mute">No regulation in the library applies to this profile yet.</p>';
  if (v.moreLaws) body += `<p class="mute small" style="margin-top:14px">and ${v.moreLaws} more law${v.moreLaws === 1 ? '' : 's'} in the full report</p>`;
  return frame(v, body);
}

function isoLayout(v) {
  let body = `<div class="row" style="gap:40px">${ring(v.score, v.rag, { label: 'ready' })}<div style="flex:1"><h1>ISO/IEC 42001<br>certification readiness</h1><div style="margin-top:16px" class="row">${ragPill({ key: v.rag.key, label: v.stage })}</div><div class="sub">Every law you track maps to ISO/IEC 42001, so evidence for regulators counts towards certification too.</div></div></div>`;
  body += `<div class="hr"></div><div class="grid2"><div><h3>Management system · clauses 4–10</h3><div class="bars">${v.clauses.map((c) => bar(`${c.ref}. ${c.title}`, c.score, ragOf(c.score))).join('')}</div></div>
  <div><h3>Annex A controls</h3><div class="bars">${v.annex.map((c) => bar(`${c.ref} ${c.title}`, c.score, ragOf(c.score))).join('')}</div></div></div>`;
  body += `<div class="hr"></div><h3>Do next for certification</h3>${v.next.length ? `<ol class="list">${v.next.map((c, i) => `<li class="li"><span class="num">${i + 1}</span><span><b>${esc(c.name)}</b><div class="small mute">ISO ${esc(c.iso.join(', '))}${c.laws ? ` · also closes duties in ${c.laws} law${c.laws === 1 ? '' : 's'}` : ''}</div></span></li>`).join('')}</ol>` : '<p>🎉 Nothing outstanding</p>'}`;
  return frame(v, body.replace(/class="bar"/g, 'class="bar" style="grid-template-columns:minmax(0,1fr) 120px 64px;font-size:20px"'), 'Estimate from your evidence · Certification is granted by an accredited body');
}

function digestLayout(v) {
  const delta = v.delta == null ? '' : v.delta > 0 ? `<span class="pill" style="background:#dcf7ec;color:#0b7a55">▲ ${v.delta} since last week</span>` : v.delta < 0 ? `<span class="pill" style="background:#ffe6eb;color:#c4183c">▼ ${-v.delta} since last week</span>` : '<span class="pill" style="background:#eceffa;color:#4b557a">No change since last week</span>';
  let body = `<div class="row" style="gap:40px">${ring(v.score, v.rag, { label: 'compliant' })}<div style="flex:1"><h1>Your week in<br>AI governance</h1><div class="row" style="gap:12px;margin-top:16px;flex-wrap:wrap">${ragPill(v.rag)}${delta}</div></div></div>`;
  body += `<div class="sp"></div><div class="tiles">${tile(v.counts.gaps, 'Open gaps')}${tile(v.counts.reviews, 'To review')}${tile(v.counts.deadlines, 'Due in 30 days')}${tile(v.counts.systems, 'AI systems')}</div>`;
  body += '<div class="hr"></div><div class="grid2">';
  body += `<div><h3>Coming up</h3>${v.coming.length ? `<div class="tl">${v.coming.map((d) => `<div class="e" style="grid-template-columns:120px 30px 1fr"><div class="d">${fmtDate(d.date).replace(/ \d{4}$/, '')}<small>in ${d.days} day${d.days === 1 ? '' : 's'}</small></div><div class="p${d.days <= 7 ? ' hot' : ''}"></div><div class="t small"><b>${esc(d.law)}</b><br>${esc(d.label)}</div></div>`).join('')}</div>` : '<p class="mute">No deadlines in the next 30 days.</p>'}</div>`;
  body += `<div><h3>Top actions this week</h3>${v.actions.length ? actionList(v.actions) : '<p>🎉 Nothing outstanding</p>'}</div></div>`;
  return frame(v, body);
}

function alertLayout(v) {
  const hot = v.days != null && v.days <= 7;
  const lead = v.alertKind === 'library'
    ? `<div class="ic" style="width:150px;height:150px;border-radius:36px;font-size:80px;background:#e6eaff">📰</div>`
    : `<div style="text-align:center;flex:none;width:200px"><div class="count" style="color:${hot ? '#ff4f6e' : '#2140ff'}">${v.days ?? '–'}</div><div class="l" style="font:700 20px Inter;letter-spacing:.1em;text-transform:uppercase;color:#56608a;margin-top:6px">day${v.days === 1 ? '' : 's'} to go</div></div>`;
  let body = `<div class="row" style="gap:40px;align-items:center">${lead}<div style="flex:1;min-width:0">${v.region || v.law ? `<div class="row" style="gap:12px;margin-bottom:14px">${v.region ? rc(v.region.code) : ''}${v.law ? statusPill(v.law.status) : ''}</div>` : ''}<h1 style="font-size:40px">${esc(v.law ? v.law.name : v.title)}</h1><div class="sub" style="color:#0d1433;font-size:25px">${esc(v.text.replace(/^[^:]+:\s*/, ''))}</div></div></div>`;
  body += `<div class="hr"></div><div class="grid2"><div><h3>${v.alertKind === 'library' ? 'Updated' : 'Date'}</h3><div style="font:800 34px Outfit">${fmtDate(v.date)}</div>${v.law?.regulator ? `<div class="small mute" style="margin-top:6px">${esc(v.law.regulator)}</div>` : ''}</div>`;
  body += `<div><h3>Affected AI systems</h3>${v.affected.length ? `<ul class="list">${v.affected.map((n) => `<li class="li small"><span class="ic" style="width:32px;height:32px;font-size:17px">🤖</span><span><b>${esc(n)}</b></span></li>`).join('')}${v.moreAffected ? `<li class="li small mute">and ${v.moreAffected} more</li>` : ''}</ul>` : '<p class="mute small">None of your registered systems yet.</p>'}</div></div>`;
  return frame(v, body);
}

function regionsLayout(v) {
  const body = `<h1>Compliance by region</h1><div class="sub">Each region is scored only against its own laws.</div><div class="sp"></div>
  <div class="two" style="gap:18px">${v.regions.map((r) => `<div class="panel row" style="gap:20px;margin:0">${ring(r.score, r.rag, { size: 'sm' })}<div style="min-width:0"><div class="row" style="gap:10px">${rc(r.code)}</div><h2 style="margin-top:10px">${esc(r.name)}</h2><div class="small mute">${r.systems} AI system${r.systems === 1 ? '' : 's'} · ${esc(r.rag.label)}</div></div></div>`).join('')}</div>`;
  return frame(v, body);
}

function briefingLayout(v) {
  let body = `<h1>What applies where you operate</h1><div class="sub">gaic.now tracks ${v.lawCount} law${v.lawCount === 1 ? '' : 's'} across ${v.regions.length} region${v.regions.length === 1 ? '' : 's'}, and what to do first.</div><div class="sp"></div>`;
  body += v.regions.map((r) => `<div class="reg"><div class="rh">${rc(r.code)}${esc(r.name)}<span class="mute small" style="margin-left:auto;font:600 18px Inter">${r.laws.length} law${r.laws.length === 1 ? '' : 's'}</span></div><div class="rb">
    <div>${r.laws.map((l) => `<div class="law"><span><span class="nm">${esc(l.name)}</span>${l.next ? `<div class="nx">Next: ${fmtDate(l.next.date)} · ${esc(l.next.label)}</div>` : ''}</span>${statusPill(l.status)}</div>`).join('')}</div>
    <div><h3 style="margin-bottom:10px">First steps</h3><ul class="list" style="gap:10px">${r.steps.map((s) => `<li class="li small"><span class="chk${s.done ? ' on' : ''}" style="width:26px;height:26px">${s.done ? '✓' : ''}</span><span>${esc(s.text)}</span></li>`).join('') || '<li class="li small mute">Covered by your checklist</li>'}</ul></div></div>
    ${r.note ? `<div class="small mute" style="padding:0 22px 16px">ℹ️ ${esc(r.note)}</div>` : ''}</div>`).join('');
  return frame(v, body);
}

function policyLayout(v) {
  const half = Math.ceil(v.sections.length / 2);
  const label = (x, n) => { const m = String(x.title).match(/^(\d+)\.\s+(.*)$|^Annex ([A-Z])\s*[–-]\s*(.*)$/); return m ? (m[1] ? [m[1], m[2]] : [m[3], `Annex ${m[3]}: ${m[4]}`]) : [String(n), x.title]; };
  const col = (list, start) => `<ol class="list" style="gap:12px">${list.map((x, i) => { const [n, t] = label(x, start + i + 1); return `<li class="li small"><span class="num" style="width:34px;height:34px;font-size:18px">${esc(n)}</span><span style="flex:1"><b>${esc(t)}</b><br><span class="code" style="font-size:15px">ISO 42001 ${esc(Array.isArray(x.iso) ? x.iso.join(' · ') : x.iso)}</span></span></li>`; }).join('')}</ol>`;
  const body = `<span class="badge">✓ Ready</span><h1>Your AI governance policy</h1><div class="sub">${v.sections.filter((x) => !/^Annex/.test(x.title)).length} sections and ${v.sections.filter((x) => /^Annex/.test(x.title)).length} annexes tailored to ${esc(v.org)}, each mapped to ISO/IEC 42001.</div>
  <div class="row" style="gap:10px;margin-top:16px;flex-wrap:wrap">${v.regions.map((r) => `<span class="row" style="gap:8px;font-size:21px;font-weight:600">${rc(r.code)}${esc(r.name)}</span>`).join('<span class="mute">·</span>')}</div>
  <div class="hr"></div><div class="grid2">${col(v.sections.slice(0, half), 0)}${col(v.sections.slice(half), half)}</div>`;
  return frame(v, body, 'Draft for approval · Not legal advice');
}

function panelLayout(v) {
  let body = `<div class="row" style="gap:40px">${ring(v.score, v.rag, { label: 'compliant' })}<div style="flex:1;min-width:0"><h1>${esc(v.title === 'Control panel' ? 'Your AI compliance hub' : 'Welcome back')}</h1>
  <div class="row" style="gap:12px;margin-top:14px;flex-wrap:wrap">${ragPill(v.rag)}<span class="pill" style="background:#fff5d6;color:#8a5a00">${esc(v.plan)}</span>${v.iso ? `<span class="pill" style="background:#e6eaff;color:#1a33cc">🏅 ISO 42001 ${v.iso.score ?? '–'}%</span>` : ''}</div>
  <div class="row" style="gap:10px;margin-top:16px;flex-wrap:wrap;font-size:21px">${v.regions.map((r) => rc(r.code)).join('')}<span class="mute">${v.laws} law${v.laws === 1 ? '' : 's'} tracked</span></div></div></div>`;
  body += `<div class="sp"></div><div class="tiles${v.stats.length === 3 ? ' t3' : ''}">${v.stats.map(([l, n, s]) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(n) ? fmtDate(n) : n; return tile(d, l, s, String(d).length > 6); }).join('')}</div>`;
  if (v.byRegion?.length) body += `<div class="hr"></div><h3>By region</h3><div class="two">${v.byRegion.map((r) => `<div class="row" style="gap:14px">${rc(r.code)}<span style="flex:1;font-weight:600">${esc(r.name)}</span><span class="small mute">${r.systems} sys</span><b style="font:800 28px Outfit;color:${ragColor(r.rag)}">${r.score ?? '–'}%</b></div>`).join('')}</div>`;
  if (v.mine) body += `<div class="hr"></div><h3>Your AI systems</h3>${v.mine.length ? v.mine.map((m) => `<div class="sys"><span class="dot" style="background:${ragColor(m.rag)};width:20px;height:20px"></span><span><b>${esc(m.name)}</b>${m.review ? ` <span class="small mute">· ${{ pending: 'in review', approved: 'approved', changes: 'changes requested' }[m.review] || ''}</span>` : ''}</span><span class="row" style="gap:12px">${tierPill(m.tier)}<b style="font:800 28px Outfit;min-width:80px;text-align:right">${m.score ?? '–'}%</b></span></div>`).join('') : '<p class="mute">No AI systems yet. Register the first one in about two minutes.</p>'}`;
  if (v.checklist || v.reviews?.length) {
    body += '<div class="hr"></div><div class="grid2">';
    if (v.checklist) body += `<div><h3>Starter checklist · ${v.checklist.done} of ${v.checklist.total}</h3><ul class="list" style="gap:10px">${v.checklist.items.map((c) => `<li class="li small"><span class="chk${c.done ? ' on' : ''}" style="width:26px;height:26px">${c.done ? '✓' : ''}</span><span>${esc(c.text)}</span></li>`).join('')}</ul></div>`;
    body += `<div><h3>Waiting for review</h3>${v.reviews?.length ? `<ul class="list" style="gap:12px">${v.reviews.map((r) => `<li class="li small" style="align-items:center"><span style="flex:1"><b>${esc(r.name)}</b></span>${tierPill(r.tier)}</li>`).join('')}</ul>` : '<p class="small mute">Nothing waiting. 🎉</p>'}</div></div>`;
  }
  return frame(v, body, v.note || 'Not legal advice');
}

const LAYOUTS = { card: cardLayout, report: reportLayout, assessment: assessmentLayout, iso: isoLayout, digest: digestLayout, alert: alertLayout, regions: regionsLayout, briefing: briefingLayout, policy: policyLayout, panel: panelLayout };

/** The image's markup (a single `.gv` element). */
export function visualMarkup(visual, { names = {}, org } = {}) {
  const v = { ...visual, org: visual.org || org };
  return (LAYOUTS[v.kind] || cardLayout)(v, names);
}

/** A complete HTML document for rendering the image on its own. `fontCss` embeds the fonts. */
export function visualHtml(visual, { names, org, fontCss = '' } = {}) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontCss}html,body{margin:0;padding:0;background:#fff}${VISUAL_CSS}</style></head><body>${visualMarkup(visual, { names, org })}</body></html>`;
}
