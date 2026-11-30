/**
 * Neutral card building blocks, rendered by src/slack/render.js (Block Kit)
 * and src/teams/render.js (Adaptive Cards).
 */
export const H = (text) => ({ type: 'header', text });
export const S = (text, fields) => ({ type: 'section', text, ...(fields ? { fields } : {}) });
export const C = (text) => ({ type: 'context', text });
export const D = { type: 'divider' };
export const A = (...buttons) => ({ type: 'actions', buttons: buttons.filter(Boolean) });
export const F = (items) => ({ type: 'facts', items });
export const btn = (label, command, style) => ({ label, command, ...(style ? { style } : {}) });
export const reply = (text, blocks) => ({ text, blocks: blocks || [S(text)] });

export const ROLE_RANK = { viewer: 1, contributor: 2, compliance: 3, admin: 4 };
export const ROLE_LABEL = { admin: '🔑 Admin', compliance: '🛡️ Compliance', contributor: '🧑‍💻 Contributor', viewer: '👀 Viewer' };
export const roleOf = (org, userId) => org.members?.[userId] || org.settings?.defaultRole || 'contributor';
export const can = (org, userId, need) => ROLE_RANK[roleOf(org, userId)] >= ROLE_RANK[need];

/** Platform-neutral user mention; adapters turn <@id> into a real mention. */
export const mention = (id) => `<@${id}>`;
