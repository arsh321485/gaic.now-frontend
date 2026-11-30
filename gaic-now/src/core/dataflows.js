/**
 * Data flow diagrams, one per product flow. Each is a small spec (nodes on a 5×4 grid,
 * numbered edges with the data they carry) plus notes on what is stored and what never is.
 * `dataflowSvg(flow)` renders a spec to a standalone SVG string (used by the prototype,
 * the card gallery and the data-flow page).
 */
export const FLOWS = [
  {
    id: 'signup', title: 'Sign-up and install', summary: 'From the website to an installed app, with only the choices the visitor makes.',
    nodes: [
      ['visitor', 'actor', 0, 1, 'Visitor'], ['cdn', 'ext', 1, 0, 'CDN geo header'], ['landing', 'proc', 1, 1, 'Website + sign-up sheet'],
      ['signup', 'proc', 2, 1, 'Sign-up hand-off'], ['cookie', 'store', 2, 2, 'Signed cookie (15 min)'], ['consent', 'ext', 3, 1, 'Slack / Teams / Google consent'],
      ['install', 'proc', 4, 1, 'Install handler'], ['tokens', 'store', 4, 0, 'Installation tokens'], ['org', 'store', 4, 2, 'Org record'], ['dm', 'out', 3, 3, 'Setup card (DM)'],
    ],
    edges: [
      ['cdn', 'landing', 'Country code only (picks the country page)'], ['visitor', 'landing', 'Platform, plan, regions, optional work email, terms'],
      ['landing', 'signup', 'Choices'], ['signup', 'cookie', 'Regions, plan, email'], ['signup', 'consent', 'Redirect with OAuth state'],
      ['consent', 'install', 'Auth code, workspace or tenant id, installer id'], ['install', 'tokens', 'Bot token'], ['cookie', 'install', 'Regions, plan'],
      ['install', 'org', 'Org name, regions, plan; installer becomes admin'], ['install', 'dm', 'Setup card'],
    ],
    stored: ['Workspace, tenant or Google domain id and name', 'Installer user id', 'Regions, plan, optional contact email', 'Bot token'],
    never: ['Passwords', 'Message history', 'IP address beyond the country lookup'],
  },
  {
    id: 'setup', title: 'Admin setup wizard', summary: 'Four short forms in chat create the channels (spaces in Google Chat), roles and welcome messages.',
    nodes: [
      ['admin', 'actor', 0, 1, 'Admin'], ['dir', 'ext', 1, 0, 'People directory'], ['chat', 'ext', 1, 1, 'Chat app forms (Slack / Teams / Google)'],
      ['wizard', 'proc', 2, 1, 'Setup wizard'], ['org', 'store', 3, 0, 'Org record'], ['audit', 'store', 3, 2, 'Audit log'],
      ['api', 'ext', 4, 1, 'Slack API / Graph / Chat API'], ['channels', 'out', 4, 0, 'Governance channels'], ['dms', 'out', 4, 2, 'Welcome cards (DMs)'],
    ],
    edges: [
      ['admin', 'chat', 'Org, sector, size, regions, frameworks, people, alert settings'], ['dir', 'chat', 'People picker returns user ids'],
      ['chat', 'wizard', 'Form submissions'], ['wizard', 'org', 'Settings, roles, region leads'], ['wizard', 'audit', 'setup.step, setup.finish'],
      ['wizard', 'api', 'Create channels, invite user ids, send DMs'], ['api', 'channels', 'Channels + region briefing'], ['api', 'dms', 'Role welcome cards'],
    ],
    stored: ['Org profile and regions', 'User ids with roles', 'Alert and channel settings', 'Who changed what (audit log)'],
    never: ['Names or emails from the directory (ids only)', 'Channel messages'],
  },
  {
    id: 'register', title: 'Register an AI system', summary: 'One form maps a system to every law in its regions and to ISO/IEC 42001.',
    nodes: [
      ['owner', 'actor', 0, 1, 'AI system owner'], ['chat', 'ext', 1, 1, 'Intake form'], ['lib', 'store', 2, 0, 'Regulation library + ISO map'],
      ['engine', 'proc', 2, 1, 'Classification engine'], ['systems', 'store', 3, 1, 'Systems & evidence'], ['audit', 'store', 3, 2, 'Audit log'],
      ['review', 'out', 4, 0, 'Review request (compliance)'], ['result', 'out', 4, 2, 'Assessment card'],
    ],
    edges: [
      ['owner', 'chat', 'Name, purpose, owner, role, regions, decision areas, characteristics'], ['chat', 'engine', 'System profile'],
      ['lib', 'engine', 'Laws, tiers, obligations, ISO refs'], ['engine', 'systems', 'System, profile, tier'], ['engine', 'audit', 'system.register'],
      ['engine', 'review', 'High-risk or prohibited only'], ['engine', 'result', 'Tier per law, score, top gaps'],
    ],
    stored: ['System name, purpose and owner id', 'Profile answers (regions, domains, flags)'],
    never: ['Training data or model files', 'Personal data about the people the system affects'],
  },
  {
    id: 'evidence', title: 'Record evidence', summary: 'A status and a link count towards every law and ISO 42001 at once.',
    nodes: [
      ['owner', 'actor', 0, 1, 'Owner / compliance'], ['docs', 'ext', 1, 0, 'Your document store'], ['chat', 'ext', 1, 1, 'My tasks / evidence form'],
      ['engine', 'proc', 2, 1, 'Scoring engine'], ['ev', 'store', 3, 1, 'Systems & evidence'], ['audit', 'store', 3, 2, 'Audit log'],
      ['iso', 'out', 4, 0, 'ISO 42001 readiness'], ['out', 'out', 4, 2, 'New score + next task'],
    ],
    edges: [
      ['owner', 'chat', 'Control, status, note'], ['docs', 'chat', 'Link to the proof (file stays with you)'], ['chat', 'engine', 'Evidence'],
      ['engine', 'ev', 'Evidence record'], ['engine', 'audit', 'evidence.record'], ['engine', 'iso', 'Same evidence counts for certification'], ['engine', 'out', 'Updated scores'],
    ],
    stored: ['Control id, status, note, link, who and when'],
    never: ['The evidence files themselves (links only)'],
  },
  {
    id: 'review', title: 'Review a high-risk system', summary: 'Compliance or the region lead approves or returns a system with one press.',
    nodes: [
      ['engine', 'proc', 0, 1, 'Registration'], ['card', 'out', 1, 0, 'Review request card'], ['comp', 'actor', 2, 0, 'Compliance / region lead'],
      ['chat', 'ext', 2, 1, 'Approve / Request changes'], ['rev', 'proc', 3, 1, 'Review service'], ['sys', 'store', 3, 2, 'Systems & evidence'],
      ['audit', 'store', 4, 2, 'Audit log'], ['owner', 'out', 4, 1, 'Outcome card to owner'],
    ],
    edges: [
      ['engine', 'card', 'System, tier per law, gaps'], ['card', 'comp', 'Direct message'], ['comp', 'chat', 'Decision + note'], ['chat', 'rev', 'Decision'],
      ['rev', 'sys', 'Review status, note, reviewer id'], ['rev', 'audit', 'review.approved / review.changes'], ['rev', 'owner', 'Outcome'],
    ],
    stored: ['Review status, note, reviewer id, time'],
    never: ['Anything beyond the note the reviewer types'],
  },
  {
    id: 'report', title: 'Compliance report', summary: 'Anyone with access gets the score by law, region and system, with a 30-day link.',
    nodes: [
      ['user', 'actor', 0, 1, 'Anyone with access'], ['chat', 'ext', 1, 1, 'Compliance report button'], ['sys', 'store', 2, 0, 'Systems & evidence'],
      ['engine', 'proc', 2, 1, 'Report engine'], ['lib', 'store', 2, 2, 'Library + ISO map'], ['rstore', 'store', 3, 2, 'Report store'],
      ['reports', 'out', 4, 0, '#gaic-reports + file'], ['card', 'out', 4, 1, 'Report card'], ['link', 'out', 4, 2, 'Expiring link'],
    ],
    edges: [
      ['user', 'chat', 'Press (whole org or one region)'], ['chat', 'engine', 'Role check'], ['sys', 'engine', 'Systems, evidence'], ['lib', 'engine', 'Obligations, ISO refs'],
      ['engine', 'rstore', 'HTML report'], ['engine', 'card', 'Score by law, region, domain'], ['engine', 'reports', 'Copy for compliance'], ['rstore', 'link', 'Random token, 30 days'],
    ],
    stored: ['Report HTML for 30 days', 'Who generated it (audit log)'],
    never: ['Reports after the link expires'],
  },
  {
    id: 'alerts', title: 'Alerts and weekly digest', summary: 'Deadlines reach the right region\'s channel; the digest lands in governance.',
    nodes: [
      ['lib', 'store', 0, 0, 'Library key dates'], ['org', 'store', 0, 2, 'Org settings'], ['sched', 'proc', 1, 1, 'Scheduler (every 6 h)'],
      ['sent', 'store', 2, 2, 'Sent-alert keys'], ['api', 'ext', 3, 1, 'Slack / Graph / Chat API'], ['ch', 'out', 4, 0, 'Alerts channel (per region)'], ['dig', 'out', 4, 2, 'Weekly digest'],
    ],
    edges: [
      ['lib', 'sched', 'Dates per law'], ['org', 'sched', 'Regions, reminder days, digest day'], ['sched', 'sent', 'De-duplication keys'],
      ['sched', 'api', 'Alert and digest cards'], ['api', 'ch', 'Deadline alerts'], ['api', 'dig', 'Score change, deadlines, reviews'],
    ],
    stored: ['Keys of alerts already sent', 'Last digest score'],
    never: ['Any message content from your channels'],
  },
  {
    id: 'policy', title: 'Free AI policy', summary: 'Two forms produce a responsible-AI policy for your regions, aligned to ISO 42001.',
    nodes: [
      ['admin', 'actor', 0, 1, 'Admin'], ['chat', 'ext', 1, 1, 'Setup (2 forms)'], ['org', 'store', 2, 0, 'Org: name, sector, regions'],
      ['gen', 'proc', 2, 1, 'Policy generator'], ['lib', 'store', 2, 2, 'Library + ISO map'], ['rstore', 'store', 3, 2, 'Report store'],
      ['doc', 'out', 4, 0, 'Policy document'], ['card', 'out', 4, 1, 'Policy card'],
    ],
    edges: [
      ['admin', 'chat', 'Org name, sector, size, regions'], ['chat', 'org', 'Settings'], ['org', 'gen', 'Org profile'], ['lib', 'gen', 'Laws, prohibited uses, ISO clauses'],
      ['gen', 'rstore', 'Policy HTML'], ['rstore', 'doc', 'Link'], ['gen', 'card', 'Sections'],
    ],
    stored: ['Org profile', 'Generated policy for 30 days'],
    never: ['AI system details (not needed on the free plan)'],
  },
  {
    id: 'iso', title: 'ISO/IEC 42001 readiness', summary: 'Evidence for every law is rolled up against clauses 4–10 and Annex A.',
    nodes: [
      ['user', 'actor', 0, 1, 'Admin / compliance'], ['chat', 'ext', 1, 1, 'ISO 42001 button'], ['ev', 'store', 2, 0, 'Evidence (all laws)'],
      ['engine', 'proc', 2, 1, 'Readiness engine'], ['map', 'store', 2, 2, 'Control → ISO map'], ['rstore', 'store', 3, 2, 'Report store'],
      ['soa', 'out', 4, 0, 'Statement of Applicability'], ['card', 'out', 4, 1, 'Readiness card'],
    ],
    edges: [
      ['user', 'chat', 'Press'], ['chat', 'engine', 'Role check'], ['ev', 'engine', 'Control statuses'], ['map', 'engine', 'Clause and Annex A mapping'],
      ['engine', 'rstore', 'SoA HTML'], ['rstore', 'soa', 'Link for auditors'], ['engine', 'card', 'Score by clause, next steps'],
    ],
    stored: ['Nothing new: computed from your evidence'],
    never: ['Certification decisions (made by an accredited body)'],
  },
  {
    id: 'people', title: 'People, roles and access', summary: 'Access requests reach admins as a card; granting is one press.',
    nodes: [
      ['req', 'actor', 0, 1, 'Team member'], ['chat', 'ext', 1, 1, 'Request access'], ['admin', 'actor', 2, 0, 'Admin (DM)'],
      ['svc', 'proc', 2, 1, 'Roles service'], ['org', 'store', 3, 1, 'Members & roles'], ['audit', 'store', 3, 2, 'Audit log'],
      ['api', 'ext', 4, 1, 'Slack / Graph / Chat API'], ['out', 'out', 4, 0, 'Welcome + channel invite'],
    ],
    edges: [
      ['req', 'chat', 'Role needed'], ['chat', 'svc', 'Request'], ['svc', 'admin', 'Access request card'], ['admin', 'svc', 'Grant (one press)'],
      ['svc', 'org', 'User id → role'], ['svc', 'audit', 'role.set'], ['svc', 'api', 'Invite to role channels'], ['api', 'out', 'Welcome card'],
    ],
    stored: ['User id and role'],
    never: ['Profile details beyond the user id'],
  },
];

export const getFlow = (id) => FLOWS.find((f) => f.id === id);

/** Which flow a command (button) belongs to. */
export function flowForCommand(cmd = '') {
  const c = String(cmd).trim().split(/\s+/)[0].toLowerCase();
  if (['setup', 'settings'].includes(c)) return 'setup';
  if (['register', 'new', 'intake', 'system', 'assess', 'systems'].includes(c)) return 'register';
  if (['evidence', 'evidence-form', 'tasks', 'checklist', 'gaps'].includes(c)) return 'evidence';
  if (['review', 'review-changes'].includes(c)) return 'review';
  if (['report', 'regions', 'digest'].includes(c)) return 'report';
  if (['deadlines', 'alert'].includes(c)) return 'alerts';
  if (['policy', 'policy-form', 'policy-details', 'policy-edit', 'policy-edit-pick', 'upgrade'].includes(c)) return 'policy';
  if (['iso', 'soa'].includes(c)) return 'iso';
  if (['people', 'people-form', 'people-roles', 'role', 'request-access'].includes(c)) return 'people';
  if (/^setup-/.test(c)) return 'setup';
  return null;
}

const KIND = {
  actor: { fill: '#ffc531', ink: '#1b1500', label: 'Person' },
  ext: { fill: '#7048e8', ink: '#ffffff', label: 'External system' },
  proc: { fill: '#2140ff', ink: '#ffffff', label: 'gaic.now process' },
  store: { fill: '#12b886', ink: '#ffffff', label: 'Data store' },
  out: { fill: '#ff4f6e', ink: '#ffffff', label: 'Output' },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Wrap a label into lines of at most n characters. */
function wrap(text, n = 18) {
  const words = String(text).split(' ');
  const lines = [''];
  for (const w of words) {
    if ((lines.at(-1) + ' ' + w).trim().length > n && lines.at(-1)) lines.push(w);
    else lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim();
  }
  return lines.slice(0, 3);
}

/** Render a flow spec to an SVG string (diagram + numbered legend underneath). */
export function dataflowSvg(flow, { legend = true } = {}) {
  const W = 960, CW = 190, RH = 104, X0 = 20, Y0 = 20, BW = 160, BH = 58;
  const rows = Math.max(...flow.nodes.map((n) => n[3])) + 1;
  const pos = {};
  for (const [id, kind, col, row, label] of flow.nodes) pos[id] = { id, kind, label, x: X0 + col * CW + (CW - BW) / 2, y: Y0 + row * RH, cx: X0 + col * CW + CW / 2, cy: Y0 + row * RH + BH / 2 };
  const diagH = Y0 + rows * RH;
  const legendH = legend ? 30 + Math.ceil(flow.edges.length / 2) * 22 : 0;
  const H = diagH + legendH;
  // Edge endpoints on box borders
  const border = (a, b) => {
    const dx = b.cx - a.cx, dy = b.cy - a.cy;
    const sx = dx === 0 ? Infinity : (BW / 2) / Math.abs(dx), sy = dy === 0 ? Infinity : (BH / 2) / Math.abs(dy);
    const s = Math.min(sx, sy);
    return [a.cx + dx * s, a.cy + dy * s];
  };
  const pairCount = {};
  const edges = flow.edges.map(([f, t, label], i) => {
    const a = pos[f], b = pos[t];
    const key = [f, t].sort().join('|');
    const k = (pairCount[key] = (pairCount[key] || 0) + 1);
    let [x1, y1] = border(a, b), [x2, y2] = border(b, a);
    if (k > 1 || flow.edges.some(([f2, t2]) => f2 === t && t2 === f)) {
      const len = Math.hypot(x2 - x1, y2 - y1) || 1, off = f < t ? 7 : -7;
      const ox = (-(y2 - y1) / len) * off, oy = ((x2 - x1) / len) * off;
      x1 += ox; y1 += oy; x2 += ox; y2 += oy;
    }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return `<g><line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#4b557a" stroke-width="1.5" marker-end="url(#dfa-${flow.id})"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="10" fill="#0d1433"/><text x="${mx.toFixed(1)}" y="${(my + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${i + 1}</text><title>${esc(`${i + 1}. ${label}`)}</title></g>`;
  }).join('');
  const nodes = Object.values(pos).map((n) => {
    const k = KIND[n.kind];
    const lines = wrap(n.label);
    const shape = n.kind === 'store'
      ? `<path d="M${n.x} ${n.y}h${BW}M${n.x} ${n.y + BH}h${BW}" stroke="${k.fill}" stroke-width="3"/><rect x="${n.x}" y="${n.y}" width="${BW}" height="${BH}" fill="${k.fill}" fill-opacity=".14"/>`
      : n.kind === 'actor'
        ? `<rect x="${n.x}" y="${n.y}" width="${BW}" height="${BH}" rx="29" fill="${k.fill}"/>`
        : n.kind === 'ext'
          ? `<rect x="${n.x}" y="${n.y}" width="${BW}" height="${BH}" rx="4" fill="${k.fill}" stroke="#0d1433" stroke-dasharray="4 3"/>`
          : `<rect x="${n.x}" y="${n.y}" width="${BW}" height="${BH}" rx="12" fill="${k.fill}"/>`;
    const ink = n.kind === 'store' ? '#0b6b4e' : k.ink;
    const t0 = n.cy - (lines.length - 1) * 8 + 4;
    return `<g>${shape}${lines.map((l, i) => `<text x="${n.cx}" y="${t0 + i * 16}" text-anchor="middle" font-size="13" font-weight="600" fill="${ink}">${esc(l)}</text>`).join('')}</g>`;
  }).join('');
  const leg = legend ? flow.edges.map(([, , label], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 24 + col * 468, y = diagH + 24 + row * 22;
    return `<circle cx="${x + 9}" cy="${y - 4}" r="9" fill="#0d1433"/><text x="${x + 9}" y="${y}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${i + 1}</text><text x="${x + 26}" y="${y}" font-size="12.5" fill="#0d1433">${esc(label.length > 62 ? `${label.slice(0, 60)}…` : label)}</text>`;
  }).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(flow.title)} data flow" font-family="Inter, system-ui, sans-serif"><defs><marker id="dfa-${flow.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4b557a"/></marker></defs><rect width="${W}" height="${H}" fill="#fff"/>${edges}${nodes}${legend ? `<line x1="20" x2="${W - 20}" y1="${diagH}" y2="${diagH}" stroke="#dfe3f5"/>` : ''}${leg}</svg>`;
}

export const FLOW_KINDS = KIND;
