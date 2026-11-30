import middleEast from './middle-east.js';
import europe from './europe.js';
import americas from './americas.js';
import apac from './apac.js';
import standards from './standards.js';
import { CONTROLS } from '../controls.js';

export const REGULATIONS = [...middleEast, ...europe, ...americas, ...apac, ...standards];

const byId = new Map(REGULATIONS.map((r) => [r.id, r]));

export function getRegulation(id) {
  return byId.get(id) || REGULATIONS.find((r) => r.shortName.toLowerCase() === String(id).toLowerCase());
}

export function listRegulations({ jurisdiction, status } = {}) {
  return REGULATIONS.filter((r) => (!jurisdiction || r.jurisdiction === jurisdiction) && (!status || r.status === status));
}

/** All dated milestones across the library, sorted. */
export function allKeyDates() {
  return REGULATIONS.flatMap((r) =>
    (r.keyDates || []).filter((d) => d.date).map((d) => ({ ...d, regulation: r.id, shortName: r.shortName, jurisdiction: r.jurisdiction })),
  ).sort((a, b) => a.date.localeCompare(b.date));
}

/** Sanity-check the library: unique ids, known controls, a classify function. */
export function validateLibrary() {
  const errors = [];
  const seenOb = new Set();
  for (const r of REGULATIONS) {
    if (typeof r.classify !== 'function') errors.push(`${r.id}: missing classify()`);
    for (const ob of r.obligations) {
      if (seenOb.has(ob.id)) errors.push(`duplicate obligation id ${ob.id}`);
      seenOb.add(ob.id);
      for (const c of ob.controls) if (!CONTROLS[c]) errors.push(`${ob.id}: unknown control ${c}`);
    }
  }
  if (byId.size !== REGULATIONS.length) errors.push('duplicate regulation id');
  return errors;
}
