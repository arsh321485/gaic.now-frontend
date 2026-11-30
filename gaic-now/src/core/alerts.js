import { allKeyDates, REGULATIONS } from './regulations/index.js';
import { applicability } from './engine.js';
import { REGIONS } from './regions.js';

const DAY = 86400000;

/**
 * Regulations that touch at least one of the org's systems. Before any system is registered:
 * the laws for the org's operating regions, or every regulation if no region is known.
 */
export function relevantRegulationIds(org) {
  if (!org.systems.length) {
    const fromRegions = (org.settings?.regions || []).flatMap((k) => REGIONS[k]?.regs || []);
    return new Set(fromRegions.length ? fromRegions : REGULATIONS.map((r) => r.id));
  }
  const ids = new Set();
  for (const s of org.systems) for (const a of applicability(s.profile, { frameworks: org.settings?.frameworks })) ids.add(a.regulation.id);
  return ids;
}

/** Upcoming milestones within `days`, limited to regulations relevant to the org. */
export function upcomingDeadlines(org, { days = 365, now = new Date() } = {}) {
  const relevant = relevantRegulationIds(org);
  const today = now.toISOString().slice(0, 10);
  const until = new Date(now.getTime() + days * DAY).toISOString().slice(0, 10);
  return allKeyDates()
    .filter((d) => relevant.has(d.regulation) && d.date >= today && d.date <= until)
    .map((d) => ({ ...d, daysAway: Math.round((Date.parse(d.date) - Date.parse(today)) / DAY) }));
}

/**
 * Work out which alerts should be posted to the org's #gaic-alerts channel now.
 * Returns new alerts and records their keys so each one is only sent once.
 */
export function dueAlerts(org, { now = new Date() } = {}) {
  const sent = new Set(org.sentAlerts || []);
  const out = [];
  const thresholds = org.settings?.alertDays || [30, 7, 1];
  for (const d of upcomingDeadlines(org, { days: Math.max(...thresholds), now })) {
    const t = thresholds.filter((x) => d.daysAway <= x).sort((a, b) => a - b)[0];
    if (t == null) continue;
    const key = `deadline:${d.regulation}:${d.date}:${t}`;
    if (sent.has(key)) continue;
    out.push({ key, kind: 'deadline', icon: d.daysAway <= 7 ? '⏰' : '📅', text: `${d.shortName}: ${d.label} in ${d.daysAway} day(s) (${d.date})`, regulation: d.regulation });
  }
  for (const r of REGULATIONS) {
    const key = `library:${r.id}:${r.lastReviewed}`;
    if (sent.has(key) || !relevantRegulationIds(org).has(r.id)) continue;
    if (org.libraryBaseline && org.libraryBaseline[r.id] && org.libraryBaseline[r.id] !== r.lastReviewed) {
      out.push({ key, kind: 'library', icon: '📰', text: `Regulatory update: ${r.shortName} was updated in the gaic.now library (${r.lastReviewed}). Press Compliance report to see the impact.`, regulation: r.id });
    }
  }
  return out;
}

export function markSent(org, alerts) {
  org.sentAlerts = [...(org.sentAlerts || []), ...alerts.map((a) => a.key)];
  org.libraryBaseline = Object.fromEntries(REGULATIONS.map((r) => [r.id, r.lastReviewed]));
}
