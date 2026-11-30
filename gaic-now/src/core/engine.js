import { REGULATIONS } from './regulations/index.js';
import { CONTROLS } from './controls.js';
import { isProvider, isDeployer, inDomain } from './regulations/helpers.js';

export const STATUS_SCORE = { implemented: 1, partial: 0.5, planned: 0.15, missing: 0 };
export const STATUS_ICON = { implemented: '✅', partial: '🟨', planned: '🗓️', missing: '❌', na: '➖' };
const TIER_WEIGHT = { prohibited: 4, high: 3, limited: 2, minimal: 1, framework: 1 };

/** Organisation-wide controls: evidence recorded once at org level covers every system. */
export const ORG_LEVEL_CONTROLS = new Set(['GOV-01', 'GOV-02', 'GOV-03', 'INV-01', 'INC-01', 'VEN-01', 'MS-01', 'MS-02', 'MS-03', 'MS-04']);

export function rag(score) {
  if (score == null) return { color: 'grey', icon: '⚪', label: 'Not assessed' };
  if (score >= 80) return { color: 'green', icon: '🟢', label: 'On track' };
  if (score >= 50) return { color: 'amber', icon: '🟠', label: 'Needs attention' };
  return { color: 'red', icon: '🔴', label: 'At risk' };
}

function obligationApplies(ob, system, tier, now) {
  const w = ob.when || {};
  if (w.tiers && !w.tiers.includes(tier)) return false;
  if (w.roles) {
    const ok = w.roles.some((r) => (r === 'provider' ? isProvider(system) : isDeployer(system)));
    if (!ok) return false;
  }
  if (w.flags && !w.flags.some((f) => system.flags?.[f])) return false;
  if (w.domains && !inDomain(system, w.domains)) return false;
  if (w.publicSector && !system.publicSector) return false;
  if (w.domainsOrPublic && !(system.publicSector || inDomain(system, w.domainsOrPublic))) return false;
  if (w.orgSize && !w.orgSize.includes(system.orgSize)) return false;
  return true;
}

const isUpcoming = (ob, now) => Boolean(ob.when?.effective && ob.when.effective > now.toISOString().slice(0, 10));

/** Which regulations apply to a system, at what tier, and which obligations. */
export function applicability(system, { frameworks = [], now = new Date() } = {}) {
  const results = [];
  for (const reg of REGULATIONS) {
    if (reg.optIn && !frameworks.includes(reg.id)) continue;
    const cls = reg.classify(system);
    if (!cls) continue;
    const obligations = reg.obligations.filter((ob) => obligationApplies(ob, system, cls.tier, now));
    results.push({
      regulation: reg,
      tier: cls.tier,
      reasons: cls.reasons,
      obligations: obligations.filter((o) => !isUpcoming(o, now)),
      upcoming: obligations.filter((o) => isUpcoming(o, now)),
    });
  }
  return results;
}

/** Latest evidence status for a control, system-level first then org-level. */
export function controlStatus(org, systemId, controlId) {
  const latest = (scope) => [...org.evidence].reverse().find((e) => e.scope === scope && e.controlId === controlId);
  const ev = latest(systemId) || latest('org');
  return ev ? { status: ev.status, evidence: ev } : { status: 'missing', evidence: null };
}

function scoreObligation(org, systemId, ob) {
  const statuses = ob.controls.map((c) => ({ controlId: c, ...controlStatus(org, systemId, c) }));
  const counted = statuses.filter((s) => s.status !== 'na');
  const score = counted.length ? counted.reduce((a, s) => a + STATUS_SCORE[s.status], 0) / counted.length : 1;
  return { obligation: ob, score, controls: statuses };
}

/** Full assessment of one system. */
export function assessSystem(org, system, opts = {}) {
  const frameworks = opts.frameworks || org.settings?.frameworks || [];
  const apps = applicability(system.profile, { frameworks, now: opts.now || new Date() });
  const regs = apps.map((a) => {
    const obs = a.obligations.map((ob) => scoreObligation(org, system.id, ob));
    let score = obs.length ? Math.round((obs.reduce((s, o) => s + o.score, 0) / obs.length) * 100) : 100;
    if (a.tier === 'prohibited') score = 0;
    return { ...a, score, rag: rag(score), obligationScores: obs };
  });
  const binding = regs.filter((r) => r.regulation.binding || r.regulation.status === 'draft');
  const scored = binding.length ? binding : regs;
  const score = scored.length ? Math.round(scored.reduce((s, r) => s + r.score, 0) / scored.length) : null;
  const topTier = ['prohibited', 'high', 'limited', 'minimal'].find((t) => regs.some((r) => r.tier === t)) || 'minimal';
  return { system, regulations: regs, score, rag: rag(score), topTier, prohibited: regs.some((r) => r.tier === 'prohibited') };
}

/**
 * Rank missing controls by how many open obligations they would close – the "next best actions".
 */
export function gapAnalysis(assessments) {
  const gaps = new Map();
  for (const a of assessments) {
    for (const r of a.regulations) {
      for (const o of r.obligationScores) {
        for (const c of o.controls) {
          if (c.status === 'implemented' || c.status === 'na') continue;
          const key = ORG_LEVEL_CONTROLS.has(c.controlId) ? `org:${c.controlId}` : `${a.system.id}:${c.controlId}`;
          const g = gaps.get(key) || {
            controlId: c.controlId,
            control: CONTROLS[c.controlId],
            scope: ORG_LEVEL_CONTROLS.has(c.controlId) ? 'org' : a.system.id,
            systemName: ORG_LEVEL_CONTROLS.has(c.controlId) ? 'Organisation-wide' : a.system.name,
            status: c.status,
            obligations: new Set(),
            regulations: new Set(),
            weight: 0,
          };
          g.obligations.add(o.obligation.id);
          g.regulations.add(r.regulation.shortName);
          g.weight += TIER_WEIGHT[r.tier] * (1 - STATUS_SCORE[c.status]);
          gaps.set(key, g);
        }
      }
    }
  }
  return [...gaps.values()]
    .map((g) => ({ ...g, obligations: [...g.obligations], regulations: [...g.regulations] }))
    .sort((a, b) => b.weight - a.weight);
}

/** Organisation-level roll-up used for the compliance report. */
export function assessOrg(org, opts = {}) {
  const assessments = org.systems.map((s) => assessSystem(org, s, opts));
  const weighted = assessments.filter((a) => a.score != null);
  const totalW = weighted.reduce((s, a) => s + TIER_WEIGHT[a.topTier], 0);
  const score = totalW ? Math.round(weighted.reduce((s, a) => s + a.score * TIER_WEIGHT[a.topTier], 0) / totalW) : null;

  const byReg = new Map();
  for (const a of assessments) {
    for (const r of a.regulations) {
      const e = byReg.get(r.regulation.id) || { regulation: r.regulation, systems: [], scores: [] };
      e.systems.push({ name: a.system.name, tier: r.tier, score: r.score });
      e.scores.push(r.score);
      byReg.set(r.regulation.id, e);
    }
  }
  const regulations = [...byReg.values()].map((e) => {
    const s = Math.round(e.scores.reduce((x, y) => x + y, 0) / e.scores.length);
    return { regulation: e.regulation, systems: e.systems, score: s, rag: rag(s) };
  }).sort((a, b) => a.score - b.score);

  const domainScores = {};
  for (const a of assessments) for (const r of a.regulations) for (const o of r.obligationScores) for (const c of o.controls) {
    if (c.status === 'na') continue;
    const d = CONTROLS[c.controlId].domain;
    (domainScores[d] ||= []).push(STATUS_SCORE[c.status]);
  }
  const domains = Object.entries(domainScores).map(([domain, arr]) => {
    const s = Math.round((arr.reduce((x, y) => x + y, 0) / arr.length) * 100);
    return { domain, score: s, rag: rag(s) };
  }).sort((a, b) => a.score - b.score);

  const gaps = gapAnalysis(assessments);
  return {
    org: { id: org.id, name: org.name, platform: org.platform },
    generatedAt: (opts.now || new Date()).toISOString(),
    score,
    rag: rag(score),
    assessments,
    regulations,
    domains,
    gaps,
    counts: {
      systems: assessments.length,
      high: assessments.filter((a) => a.topTier === 'high').length,
      prohibited: assessments.filter((a) => a.prohibited).length,
      regulations: regulations.length,
      openGaps: gaps.length,
    },
  };
}
