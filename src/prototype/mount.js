import './gaicsim.js'

export function mountPrototype(root, search = '') {
  const cleanups = []
  const on = (target, type, fn, opt) => {
    target.addEventListener(type, fn, opt)
    cleanups.push(() => target.removeEventListener(type, fn, opt))
  }

const MARK='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20role%3D%22img%22%20aria-label%3D%22iso42001ready.com%22%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2228%22%20fill%3D%22%232d5be0%22%2F%3E%3Crect%20x%3D%2218%22%20y%3D%2224%22%20width%3D%2278%22%20height%3D%2280%22%20rx%3D%2217%22%20fill%3D%22none%22%20stroke%3D%22%23f6f3ec%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M30%2088L43%2042H53L66%2088H57L54.2%2078H41.8L39%2088ZM44%2070H52L48%2055Z%22%20fill%3D%22%23f6f3ec%22%2F%3E%3Crect%20x%3D%2272%22%20y%3D%2258%22%20width%3D%229.5%22%20height%3D%2230%22%20rx%3D%221.5%22%20fill%3D%22%23f6f3ec%22%2F%3E%3Ccircle%20cx%3D%2276.75%22%20cy%3D%2247%22%20r%3D%225.8%22%20fill%3D%22%239ebaff%22%2F%3E%3Cpath%20d%3D%22M93%208C94.71%2020.16%2099.84%2025.29%20112%2027C99.84%2028.71%2094.71%2033.84%2093%2046C91.29%2033.84%2086.16%2028.71%2074%2027C86.16%2025.29%2091.29%2020.16%2093%208Z%22%20fill%3D%22%239ebaff%22%20stroke%3D%22%232d5be0%22%20stroke-width%3D%227%22%20paint-order%3D%22stroke%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E';
const G = window.GAICSIM;
const $ = (id) => root.querySelector("#" + id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = G.PEOPLE;
const ROLE_LABEL = { admin: '🔑 Admin', compliance: '🛡️ Compliance', contributor: '🧑‍💻 Contributor', viewer: '👀 Viewer' };

// Sign-up choices (mirror the website's sign-up sheet)
const PN = { slack: 'Slack', teams: 'Microsoft Teams', gchat: 'Google Chat' };
const S = { platform: 'slack', plan: 'free', regions: [], orgName: 'Northwind Group', terms: false };
const q = new URLSearchParams(search);
if (PN[q.get('platform')]) S.platform = q.get('platform');
if (q.get('plan') === 'pro') S.plan = 'pro';
const qr = (q.get('regions') || q.get('region') || '').split(',').filter((k) => G.REGIONS[k]);
S.regions = qr.length ? qr : ['eu', 'uk'];

let sim = null, me = 'UADMIN', cur = null, flowView = null, lastSeen = 0, mobTab = 'main';

function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 3200); }

/* ───────── stage 1: sign-up ───────── */
function signup() {
  $('ctl').hidden = true; $('back').hidden = false;
  root.className = 'page-prototype';
  const regionChips = Object.entries(G.REGIONS).filter(([k]) => k !== 'global').map(([k, r]) => `<button type="button" data-r="${k}" aria-pressed="${S.regions.includes(k)}">${G.REGION_FLAG[k]} ${esc(r.name)}</button>`).join('');
  $('stage').innerHTML = `<div class="center"><div class="sheet">
    <header><h1>Try iso42001ready.com as your team would</h1><p>This prototype runs the real iso42001ready.com engine in your browser. Sign up, then press buttons in a simulated ${PN[S.platform]} workspace. Nothing is sent anywhere.</p></header>
    <div class="body">
      <div class="q"><h2><b>1</b>Where does your team chat?</h2><div class="opts">
        <button type="button" class="opt" data-plat="slack" aria-pressed="${S.platform === 'slack'}"><b># Slack</b><small>Channels, a direct message and pop-up forms</small></button>
        <button type="button" class="opt" data-plat="teams" aria-pressed="${S.platform === 'teams'}"><b>👥 Microsoft Teams</b><small>A personal chat, team channels and cards with forms</small></button>
        <button type="button" class="opt" data-plat="gchat" aria-pressed="${S.platform === 'gchat'}"><b>💬 Google Chat</b><small>Google Workspace: a direct message, spaces and cards with forms</small></button></div></div>
      <div class="q"><h2><b>2</b>Pick a plan</h2><div class="opts">
        <button type="button" class="opt" data-plan="free" aria-pressed="${S.plan === 'free'}"><span class="price">Free</span><b>Your AI policy</b><small>Two short forms, then a complete AI governance policy for your regions, aligned to ISO/IEC 42001.</small></button>
        <button type="button" class="opt" data-plan="pro" aria-pressed="${S.plan === 'pro'}"><span class="price">Pro · 14-day trial</span><b>Everything</b><small>AI system register, every law in every region, evidence, reviews, alerts, reports and ISO 42001 readiness.</small></button></div></div>
      <div class="q"><h2><b>3</b>Where do you build, sell or use AI?</h2><div class="chips" id="rchips">${regionChips}</div><p class="hint" style="margin:8px 0 0">Pick more than one to see multi-region operation: a lead per region, a report per region and an alerts channel per region.</p></div>
      <div class="q"><h2><b>4</b>Organisation name</h2><input class="inp" id="orgName" value="${esc(S.orgName)}" maxlength="60" aria-label="Organisation name"></div>
      <label class="check"><input type="checkbox" id="terms" ${S.terms ? 'checked' : ''}><span>I agree to the terms and privacy notice. iso42001ready.com stores only your choices, user ids and the answers you give it. It never reads your messages.</span></label>
      <div><button type="button" class="go" id="go"></button></div>
    </div></div></div>`;
  const sync = () => {
    $('go').textContent = `Add to ${PN[S.platform]} →`;
    $('go').disabled = !S.terms || !S.regions.length || !S.orgName.trim();
  };
  $('stage').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.plat) { S.platform = b.dataset.plat; signup(); }
    else if (b.dataset.plan) { S.plan = b.dataset.plan; signup(); }
    else if (b.dataset.r) { const k = b.dataset.r; S.regions = S.regions.includes(k) ? S.regions.filter((x) => x !== k) : [...S.regions, k]; b.setAttribute('aria-pressed', S.regions.includes(k)); sync(); }
    else if (b.id === 'go') consent();
  };
  $('orgName').oninput = (e) => { S.orgName = e.target.value; sync(); };
  $('terms').onchange = (e) => { S.terms = e.target.checked; sync(); };
  sync();
}

/* ───────── stage 2: consent (simulated) ───────── */
function consent() {
  const teams = S.platform === 'teams';
  root.className = `page-prototype p-${S.platform}`;
  const gchat = S.platform === 'gchat';
  const perms = gchat
    ? ['Send you messages and cards in Google Chat', 'Create spaces and add the people you pick (your Workspace admin approves this once)', 'See the names of people you pick in forms', 'See your organisation\'s basic profile']
    : teams
    ? ['Send you messages and notifications as a bot', 'Create channels in the team you add it to', 'Read the names of people you pick in forms', 'Read the basic profile of the team']
    : ['Send messages as iso42001ready.com and open forms', 'Create and manage channels it makes', 'Invite the people you pick to those channels', 'Read the names of people in your workspace', 'Receive messages you send to iso42001ready.com directly'];
  $('stage').innerHTML = `<div class="center"><div class="consent">
    <span class="sim">Simulated ${gchat ? 'Google Workspace Marketplace' : PN[S.platform]} permission screen</span>
    <h1>iso42001ready.com is asking to join ${esc(S.orgName)}</h1>
    <div>It will be able to:</div><ul>${perms.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    <div class="hint">It will not be able to read your ${gchat ? 'spaces' : 'channels'} or messages.</div>
    <div class="row"><button type="button" class="btn2" id="cancel">Cancel</button><button type="button" class="btn2 pri" id="allow">${teams ? 'Accept' : gchat ? 'Continue' : 'Allow'}</button></div>
  </div></div>`;
  $('cancel').onclick = signup;
  $('allow').onclick = () => start();
}

/* ───────── stage 3: workspace ───────── */
function start() {
  sim = new G.Sim({ platform: S.platform, plan: S.plan, regions: S.regions, orgName: S.orgName.trim() });
  sim.install();
  me = 'UADMIN'; cur = sim.dmId(me); flowView = null; lastSeen = 0;
  workspace();
  toast(`Installed. Dana, who installed it, got the setup card by direct message.`);
}

function workspace() {
  $('ctl').hidden = false; $('back').hidden = true;
  root.className = `page-prototype p-${sim.platform}`;
  $('stage').innerHTML = `<div class="wsw"><div class="mobtabs" id="mobtabs"><button type="button" data-t="side">Chats</button><button type="button" data-t="main">Conversation</button><button type="button" data-t="flow">Data flow</button></div><div class="ws" id="ws" data-tab="${mobTab}">
    <nav class="side" id="side" aria-label="Conversations"></nav>
    <section class="main" aria-label="Conversation"><div class="chead" id="chead"></div><div class="feed" id="feed" aria-live="polite"></div><div class="compose" id="compose"></div></section>
    <aside class="flow" id="flow" aria-label="Data flow"></aside></div></div>`;
  $('mobtabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; mobTab = b.dataset.t; $('ws').dataset.tab = mobTab; drawMobTabs(); };
  render();
}
function drawMobTabs() { const t = $('mobtabs'); if (t) t.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === mobTab)); }

function render() {
  drawTop(); drawSide(); drawConv(); drawFlow(); drawMobTabs(); fitImages();
}

function drawTop() {
  root.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === sim.platform));
  const snap = sim.snapshot();
  $('persona').innerHTML = Object.entries(P).map(([id, p]) => {
    const r = snap.role(id);
    return `<option value="${id}" ${id === me ? 'selected' : ''}>${esc(p.short)} · ${esc(p.title)}${r ? ` (${r})` : ' (not added yet)'}</option>`;
  }).join('');
  $('plan').innerHTML = snap.plan === 'pro' ? `⭐ Pro trial<span class="long">${snap.trialEnds ? ` to ${esc(snap.trialEnds)}` : ''}</span>` : '🆓 Free<span class="long"> plan</span>';
  $('plan').className = `plan ${snap.plan}`;
  $('seed').hidden = snap.systems > 0;
}

function drawSide() {
  const teams = sim.platform === 'teams', gchat = sim.platform === 'gchat';
  const convs = sim.visibleConvs(me);
  const item = (c) => {
    const n = c.unread[me] || 0;
    const icon = c.kind === 'dm' ? `<img class="ava avm" src="${MARK}" alt="">` : gchat ? `<span class="spc">${esc((c.name || '?').replace(/^gaic(\.now)?[\s-]*/i, '')[0].toUpperCase())}</span>` : teams ? '<span style="width:20px;text-align:center">💬</span>' : `<span style="width:20px;text-align:center">${c.private ? '🔒' : '#'}</span>`;
    return `<button type="button" data-c="${esc(c.id)}" aria-current="${c.id === cur}" class="${n && c.id !== cur ? 'unread' : ''}">${icon}<span>${esc(c.kind === 'dm' ? 'iso42001ready.com' : c.name)}</span>${n && c.id !== cur ? `<span class="n">${n}</span>` : ''}</button>`;
  };
  const ch = convs.filter((c) => c.kind === 'channel');
  const dm = convs.filter((c) => c.kind === 'dm');
  const role = sim.snapshot().role(me);
  $('side').innerHTML = `<div class="wsname"><span>${esc(sim.org.name)}</span></div>
    ${gchat ? `<h3>Direct messages</h3>${dm.map(item).join('')}<h3>Spaces</h3>${ch.map(item).join('')}` : teams ? `<h3>Chat</h3>${dm.map(item).join('')}<h3>Teams · ${esc(sim.org.name)}</h3>${ch.map(item).join('')}` : `<h3>Channels</h3>${ch.map(item).join('')}<h3>Apps</h3>${dm.map(item).join('')}`}
    <div class="roleinfo"><b>${esc(P[me].name)}</b><br>${esc(P[me].title)}<br>${role ? ROLE_LABEL[role] : 'No iso42001ready.com role yet'}${ch.length <= 1 && sim.org.channels.governance ? '<br><small>Not in the governance channels.</small>' : ''}</div>`;
  $('side').onclick = (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; go(b.dataset.c); };
}

function go(convId) {
  cur = convId; sim.markRead(cur, me);
  if (mobTab === 'side') { mobTab = 'main'; $('ws').dataset.tab = mobTab; }
  render();
  const f = $('feed'); f.scrollTop = f.scrollHeight;
}

function md(t) {
  let h = esc(t);
  h = h.replace(/&lt;@([^&|]+)(?:\|[^&]*)?&gt;/g, (_, id) => `<span class="mn">@${esc(P[id]?.name || 'teammate')}</span>`);
  h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<i>$2</i>');
  return h.split('\n').map((l) => (l.startsWith('&gt; ') ? `<blockquote>${l.slice(5)}</blockquote>` : l)).join('<br>').replace(/<br><blockquote>/g, '<blockquote>').replace(/<\/blockquote><br>/g, '</blockquote>');
}
/* image-first: read-only information is shown as the contextual image the bot would send */
const view = (m) => m.view || (m.view = m.from === 'bot' && m.res ? GAICSIM.imageFirst(m.res) : m.res);
function fitImages() { root.querySelectorAll('.gimg').forEach((f) => { const w = f.clientWidth; if (w) f.firstElementChild.style.zoom = String(w / 1000); }); }
on(window, 'resize', fitImages);
function blocks(res, mid) {
  return (res.blocks || []).map((b, bi) => {
    switch (b.type) {
      case 'header': return `<div class="h">${md(b.text)}</div>`;
      case 'section': return `<div class="sec">${md(b.text)}</div>${b.fields ? `<div class="flds">${b.fields.map((f) => `<div>${md(f)}</div>`).join('')}</div>` : ''}`;
      case 'facts': return `<dl class="facts">${b.items.map(([k, v]) => `<dt>${md(k)}</dt><dd>${md(v)}</dd>`).join('')}</dl>`;
      case 'image': return `<figure class="gimg" title="${esc(b.alt)}"><div class="gvz">${GAICSIM.visualMarkup(b.visual, { names: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.name])) })}</div><figcaption>Image</figcaption></figure>`;
      case 'divider': return '<hr>';
      case 'context': return `<div class="ctx">${md(b.text)}</div>`;
      case 'actions': return `<div class="acts">${b.buttons.map((x, i) => `<button type="button" class="bt${x.style === 'primary' ? ' pri' : ''}" data-m="${mid}" data-b="${bi}.${i}">${esc(x.label)}</button>`).join('')}</div>`;
      default: return '';
    }
  }).join('');
}

/* forms: one renderer, used for the Slack modal and the Teams inline card */
function formHtml(f, { errors = {}, inline = false, mid = '' } = {}) {
  errors = errors || {};
  const teams = sim.platform !== 'slack'; // Teams and Google Chat show forms inline, in the card
  const title = teams ? f.title.replace(/^gaic(\.now)? · /i, '') : f.title;
  const people = Object.entries(P);
  const field = (qq) => {
    const d = qq.default; const list = Array.isArray(d) ? d.map(String) : d == null || d === '' ? [] : String(d).split(',');
    const opt = '';
    const err = errors[qq.id] ? `<div class="err">${esc(errors[qq.id])}</div>` : '';
    const id = `f_${qq.id}`;
    switch (qq.type) {
      case 'text': return `<div class="fl"><label for="${id}">${esc(qq.label)}${opt}</label><input type="text" id="${id}" data-q="${qq.id}" value="${esc(d || '')}" placeholder="${esc(qq.placeholder || '')}">${err}</div>`;
      case 'textarea': return `<div class="fl"><label for="${id}">${esc(qq.label)}${opt}</label><textarea id="${id}" data-q="${qq.id}" placeholder="${esc(qq.placeholder || '')}">${esc(d || '')}</textarea>${err}</div>`;
      case 'select': return `<div class="fl"><label for="${id}">${esc(qq.label)}${opt}</label><select id="${id}" data-q="${qq.id}">${d ? '' : '<option value="">Choose an option</option>'}${qq.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(d) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>${err}</div>`;
      case 'multiselect': return `<div class="fl" role="group" aria-label="${esc(qq.label)}"><span class="lb">${esc(qq.label)}${opt}</span><div class="ms" data-q="${qq.id}" data-multi="1">${qq.options.map((o) => `<button type="button" data-v="${esc(o.value)}" aria-pressed="${list.includes(String(o.value))}">${esc(o.label)}</button>`).join('')}</div>${err}</div>`;
      case 'user': case 'users': return `<div class="fl" role="group" aria-label="${esc(qq.label)}"><span class="lb">${esc(qq.label)}${opt}</span><div class="ms" data-q="${qq.id}" data-multi="${qq.type === 'users' ? 1 : 0}">${people.map(([pid, p]) => `<button type="button" data-v="${pid}" aria-pressed="${list.includes(pid)}">@${esc(p.short)} <small>${esc(p.title)}</small></button>`).join('')}</div>${err}</div>`;
      case 'checkbox': return `<label class="chk2"><input type="checkbox" data-q="${qq.id}" ${d === true || d === 'true' ? 'checked' : ''}>${esc(qq.label)}</label>`;
      default: return '';
    }
  };
  return `<div class="form" data-form="${esc(f.id)}" ${mid ? `data-fm="${mid}"` : ''}><div class="ft"><span>${esc(title)}</span>${!teams && !inline ? '<button type="button" class="x" data-close aria-label="Close">✕</button>' : ''}</div>
    <div class="fi">${f.intro ? `<div class="intro">${md(f.intro)}</div>` : ''}${f.questions.map(field).join('')}</div>
    <div class="fa">${!teams && !inline ? '<button type="button" class="bt" data-close>Cancel</button>' : ''}<button type="button" class="bt pri" data-submit>${esc(f.submit)}</button></div></div>`;
}
function readForm(root, f) {
  const a = {};
  for (const qq of f.questions) {
    const el = root.querySelector(`[data-q="${qq.id}"]`);
    if (!el) continue;
    if (qq.type === 'checkbox') a[qq.id] = el.checked;
    else if (el.classList.contains('ms')) { const v = [...el.querySelectorAll('[aria-pressed=true]')].map((b) => b.dataset.v); a[qq.id] = el.dataset.multi === '1' ? v : v[0] || ''; }
    else a[qq.id] = el.value;
  }
  return a;
}
/** Keep what the person typed when a form comes back with errors. */
const keep = (f, answers) => ({ ...f, questions: f.questions.map((qq) => (qq.id in answers ? { ...qq, default: answers[qq.id] } : qq)) });
function wireForm(root) {
  root.querySelectorAll('.ms').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (g.dataset.multi !== '1') g.querySelectorAll('button').forEach((x) => x !== b && x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  }));
}

function openForm(f, convId) {
  if (sim.platform !== 'slack') {
    // Teams and Google Chat: the form arrives as a card in the conversation and is updated in place
    sim.push(convId, { from: 'bot', form: f, formFor: me });
    go(convId);
    return;
  }
  const m = $('modal');
  const show = (form, errors) => {
    m.innerHTML = formHtml(form, { errors });
    m.hidden = false;
    wireForm(m);
    m.querySelector('input,select,textarea,.ms button')?.focus();
    m.onclick = async (e) => {
      if (e.target === m || e.target.closest('[data-close]')) { m.hidden = true; return; }
      if (e.target.closest('[data-submit]')) {
        const answers = readForm(m, form);
        const r = await sim.submit(me, convId, form, answers);
        if (r.errors) return show(keep(form, answers), r.errors);
        if (r.next) return show(r.next);
        m.hidden = true;
        go(r.target || convId);
      }
    };
  };
  show(f);
}
on(document, 'keydown', (e) => { if (e.key === 'Escape') { if (!$('doc').hidden) $('doc').hidden = true; else $('modal').hidden = true; } });

function drawConv() {
  const c = sim.conv(cur);
  const teams = sim.platform === 'teams', gchat = sim.platform === 'gchat';
  $('chead').innerHTML = c.kind === 'dm'
    ? `<img class="av avm" style="width:28px;height:28px" src="${MARK}" alt=""><b>iso42001ready.com</b><small>${teams ? 'Personal chat' : gchat ? 'App · Direct message' : 'App'} · ${esc(P[me].short)}'s direct messages</small>`
    : `<b>${teams || gchat ? '' : c.private ? '🔒 ' : '# '}${esc(c.name)}</b><small>${esc(c.purpose || '')}${c.members ? ` · ${c.members.size} member${c.members.size === 1 ? '' : 's'}` : ''}</small>`;
  const msgs = c.messages.filter((m) => !m.formFor || m.formFor === me);
  const html = msgs.map((m) => {
    if (m.from === 'system') return `<div class="sysmsg">${esc(m.text)}</div>`;
    const isNew = Number(m.id.slice(1)) > lastSeen;
    if (m.from !== 'bot') {
      const p = P[m.from];
      return `<div class="m"><span class="av u" style="background:${p.color}">${esc(p.short[0])}</span><div class="mb"><div class="mh">${esc(p.name)}<small>${esc(m.ts)}</small></div><div>${esc(m.text)}</div></div></div>`;
    }
    const inner = m.form ? (m.done ? `<div class="done">✅ ${esc(m.done)}</div>` : formHtml(m.form, { inline: true, errors: m.errors, mid: m.id })) : blocks(view(m), m.id);
    return `<div class="m"><img class="av avm" src="${MARK}" alt=""><div class="mb"><div class="mh">iso42001ready.com${teams ? '' : `<span class="app">${gchat ? 'App' : 'APP'}</span>`}<small>${esc(m.ts)}</small></div><div class="cw${isNew ? ' new' : ''}">${inner}</div></div></div>`;
  }).join('');
  $('feed').innerHTML = html || '<div class="sysmsg">Nothing here yet.</div>';
  lastSeen = sim.seq;
  $('feed').querySelectorAll('.form[data-fm]').forEach(wireForm);
  $('feed').scrollTop = $('feed').scrollHeight;
  $('compose').innerHTML = `${tip() || '<span class="hint">No commands to type. Everything is a button or a short form.</span>'}<button type="button" class="bt pri" id="homeBtn"><svg class="i" style="width:15px;height:15px;vertical-align:-2px"><use href="#i-home"/></svg> iso42001ready.com Home</button>`;
  $('homeBtn').onclick = () => act('home', 'Home', sim.dmId(me));
}

function tip() {
  const o = sim.org, snap = sim.snapshot(), role = snap.role(me);
  let t = '';
  if (o.setup?.status !== 'done' && me === 'UADMIN') t = `<b>Start here:</b> press <b>🚀 Start</b> on the setup card. Every answer is pre-filled.`;
  else if (o.setup?.status !== 'done') t = `<b>${esc(P[me].short)} has nothing yet.</b> Switch to Dana (top bar) to finish setup.`;
  else if (snap.plan === 'free' && !o.policy) t = `<b>Next:</b> press <b>📜 Get my AI policy</b>. That is everything the free plan includes.`;
  else if (snap.plan === 'free') t = `<b>Free plan:</b> any other button shows what Pro adds. Press <b>⭐ Start Pro trial</b> to unlock everything, or <b>Load a sample team</b> above.`;
  else if (!role) t = `<b>${esc(P[me].short)} has no role yet.</b> Press a button: iso42001ready.com offers <b>Request access</b>, which asks the admins.`;
  else if (!snap.systems && role !== 'viewer') t = `<b>Next:</b> press <b>➕ Register AI system</b>, or switch to Lee (AI owner). High-risk systems go to Sam for review.`;
  else if (snap.regions.length > 1 && cur === sim.dmId(me)) t = `<b>Multi-region:</b> press <b>🌍 Region reports</b> on Home, or switch people to see what each role gets.`;
  return t ? `<div class="tip">💡<span>${t}</span></div>` : '';
}

async function act(command, label, convId = cur) {
  const r = await sim.press(me, convId, command, { label });
  if (r.form) openForm(r.form, convId);
  else go(convId);
  flowView = null;
  drawFlow();
}

if (!document.getElementById('gaic-visual-css')) { const st = document.createElement('style'); st.id = 'gaic-visual-css'; st.textContent = G.VISUAL_CSS; document.head.appendChild(st); }
on(document, 'click', async (e) => {
  const b = e.target.closest('[data-b]');
  if (b && sim) {
    const m = sim.conv(cur).messages.find((x) => x.id === b.dataset.m);
    const [bi, i] = b.dataset.b.split('.').map(Number);
    const btn = m && view(m).blocks?.[bi]?.buttons?.[i];
    if (!btn) return;
    if (btn.url) {
      const file = sim.fileFromUrl(btn.url);
      if (file) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([file.bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
        a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
        return;
      }
      const rep = sim.reportFromUrl(btn.url);
      if (rep) openDoc(rep.name.replace(/\.html$/, '').replace(/-proto_\w+$/, '').replace(/-\d{4}-\d\d-\d\d$/, '').replace(/-/g, ' ').replace('ISO42001', 'ISO 42001'), rep.html);
      else window.open(btn.url, '_blank', 'noopener');
      return;
    }
    await act(btn.command, btn.label);
    return;
  }
  // Teams inline form submit
  const sbm = e.target.closest('.form[data-fm] [data-submit]');
  if (sbm && sim) {
    const root = sbm.closest('.form');
    const msg = sim.conv(cur).messages.find((x) => x.id === root.dataset.fm);
    const answers = readForm(root, msg.form);
    const r = await sim.submit(me, cur, msg.form, answers);
    if (r.errors) { msg.errors = r.errors; msg.form = keep(msg.form, answers); drawConv(); return; }
    msg.errors = null;
    if (r.next) { msg.form = r.next; msg.id = `m${++sim.seq}`; drawConv(); drawFlow(); return; }
    msg.done = `${msg.form.title.replace(/^gaic(\.now)? · /i, '')}: submitted`;
    go(r.target || cur);
    flowView = null; drawFlow();
  }
});

/* ───────── data-flow panel ───────── */
function drawFlow() {
  const last = [...sim.trail].reverse().find((t) => t.flow) || sim.trail.at(-1);
  const id = flowView || last?.flow || 'signup';
  const f = G.getFlow(id);
  const showingLast = !flowView && last && last.flow === id;
  $('flow').innerHTML = `<div class="fh"><small>Data flow${showingLast ? ' · your last action' : ''}</small><h2>${esc(f.title)}</h2><p>${esc(f.summary)}</p></div>
    <div class="fb">
      ${showingLast ? `<div class="happened"><h4>What just happened: ${esc(last.label)}</h4><ul>${last.effects.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div id="svgwrap" title="Open larger">${G.dataflowSvg(f, { legend: false })}</div>
      <div><h4>Data moving in each step</h4><ol class="steps">${f.edges.map((e) => `<li>${esc(e[2])}</li>`).join('')}</ol></div>
      <div class="legend">${Object.values(G.FLOW_KINDS).map((k) => `<span><i style="background:${k.fill}"></i>${esc(k.label)}</span>`).join('')}</div>
      <div class="cols"><div><h4>Stored</h4><ul>${f.stored.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>Never stored</h4><ul>${f.never.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <div><h4>All data flows</h4><div class="flowlist">${G.FLOWS.map((x) => `<button type="button" data-f="${x.id}" aria-pressed="${x.id === id}">${esc(x.title)}</button>`).join('')}</div></div>
    </div>`;
  $('flow').querySelector('.flowlist').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; flowView = b.dataset.f; drawFlow(); };
  $('svgwrap').onclick = () => openDoc(`Data flow: ${f.title}`, null, G.dataflowSvg(f));
}

function openDoc(title, html, svg) {
  $('docTitle').textContent = title;
  const body = $('docBody');
  body.innerHTML = '';
  if (html) { const fr = document.createElement('iframe'); fr.title = title; fr.setAttribute('sandbox', ''); fr.srcdoc = html; body.appendChild(fr); }
  else { const z = document.createElement('div'); z.className = 'zoom'; z.innerHTML = svg; body.appendChild(z); }
  $('doc').hidden = false;
  $('docClose').focus();
}
$('docClose').onclick = () => ($('doc').hidden = true);

/* ───────── top bar ───────── */
root.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
  if (!sim || sim.platform === b.dataset.p) return;
  // Same organisation, other platform: the engine and data are shared, only the rendering changes.
  sim.platform = b.dataset.p; sim.org.platform = b.dataset.p;
  for (const c of sim.convs.values()) if (c.kind === 'channel') {
    const key = Object.entries(sim.org.channels).find(([, v]) => v === c.id)?.[0];
    const ch = key && sim.channelDef(key);
    c.name = c.builtIn ? (b.dataset.p === 'slack' ? 'general' : 'General') : ch ? (b.dataset.p === 'slack' ? ch.name : ch.displayName) : c.name;
  }
  S.platform = b.dataset.p;
  render();
}));
$('persona').onchange = (e) => {
  me = e.target.value;
  if (!sim.visibleConvs(me).some((c) => c.id === cur)) cur = sim.dmId(me);
  sim.markRead(cur, me);
  render();
  toast(`Now viewing as ${P[me].name}`);
};
$('seed').onclick = async () => {
  $('seed').disabled = true;
  await sim.seed();
  $('seed').disabled = false;
  me = 'UADMIN'; cur = sim.org.channels.governance || sim.dmId(me);
  flowView = null; render();
  toast('Sample team loaded: Pro trial, 4 people, 2 AI systems, evidence recorded.');
};
$('alertBtn').onclick = () => { const r = sim.simulateAlert(); if (r.error) return toast(r.error); if (!sim.conv(r.target).members.has(me)) me = 'UADMIN'; flowView = null; go(r.target); };
$('digestBtn').onclick = () => { const r = sim.simulateDigest(); if (r.error) return toast(r.error); if (!sim.conv(r.target).members.has(me)) me = 'UADMIN'; flowView = null; go(r.target); };
$('reset').onclick = () => { sim = null; $('modal').hidden = true; signup(); };

  signup();
  return () => cleanups.forEach((fn) => fn());
}
