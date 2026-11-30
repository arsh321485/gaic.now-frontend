/**
 * The governance channels gaic.now creates in every workspace / team on install.
 * Platform adapters create them; this file keeps the names and purposes identical on both.
 */
export const GOVERNANCE_CHANNELS = [
  {
    key: 'governance',
    name: 'gaic-governance',
    displayName: 'GAIC Governance',
    purpose: '🛡️ AI compliance hub – register AI systems, run assessments and track controls.',
    welcome: [
      '👋 **Welcome to your AI compliance hub!**',
      '1️⃣ Press **➕ Register AI system** and answer a few questions',
      '2️⃣ gaic.now maps it to every applicable AI law and risk tier',
      '3️⃣ Press **🧾 Record evidence** to attach proof',
      '4️⃣ Anyone with access presses **📊 Compliance report** for the latest picture',
    ].join('\n'),
    buttons: [{ label: '➕ Register AI system', command: 'register', style: 'primary' }, { label: '📊 Compliance report', command: 'report' }, { label: '📚 Regulation library', command: 'regs' }],
  },
  {
    key: 'alerts',
    name: 'gaic-alerts',
    displayName: 'GAIC Alerts',
    purpose: '🚨 Regulatory deadlines, law changes and new gaps affecting your AI systems.',
    welcome: '🔔 Regulatory deadline reminders and library updates will appear here.',
    buttons: [{ label: '⏰ Upcoming deadlines', command: 'deadlines' }],
  },
  {
    key: 'reports',
    name: 'gaic-reports',
    displayName: 'GAIC Reports',
    purpose: '📊 Compliance-level reports for compliance, risk, audit and leadership.',
    welcome: '📊 Compliance reports land here. Press **📊 Compliance report** on any gaic.now message for an up-to-date one.',
    buttons: [{ label: '📊 Compliance report', command: 'report', style: 'primary' }],
  },
];

/** Neutral response for a channel's welcome post (rendered by each platform adapter). */
export const welcomeResponse = (ch) => ({
  text: ch.welcome.split('\n')[0].replace(/\*\*/g, ''),
  blocks: [{ type: 'section', text: ch.welcome }, ...(ch.buttons ? [{ type: 'actions', buttons: ch.buttons }] : [])],
});

const CODE = { sa: 'KSA', ae: 'UAE', eu: 'EU', uk: 'UK', us: 'US', ca: 'CAN', br: 'BR', cn: 'CN', sg: 'SG', in: 'IN', jp: 'JP', kr: 'KR' };
const NAME = { sa: 'Saudi Arabia', ae: 'UAE', eu: 'EU', uk: 'UK', us: 'US', ca: 'Canada', br: 'Brazil', cn: 'China', sg: 'Singapore', in: 'India', jp: 'Japan', kr: 'South Korea' };

/** All channels for an org: the three governance channels, plus one alerts channel per region if chosen. */
export function channelsFor(org) {
  const regions = (org.settings?.regions || []).filter((k) => CODE[k]);
  const regional = org.settings?.regionChannels && regions.length > 1 ? regions.map((k) => ({
    key: `alerts-${k}`,
    name: `gaic-alerts-${k}`,
    displayName: `GAIC Alerts ${CODE[k]}`,
    purpose: `🚨 ${NAME[k]}: AI law deadlines and changes.`,
    welcome: `🔔 Deadlines and law changes for **${NAME[k]}** will appear here.`,
    buttons: [{ label: '⏰ Upcoming deadlines', command: 'deadlines' }, { label: `📊 ${CODE[k]} report`, command: `report region ${k}` }],
  })) : [];
  return [...GOVERNANCE_CHANNELS, ...regional];
}
