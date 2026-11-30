import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Minimal JSON-file persistence, one document per organisation (Slack workspace or Teams tenant/team).
 * Swap for Postgres/Cosmos/DynamoDB in production by implementing the same interface.
 */
export class JsonStore {
  constructor(dir = process.env.GAIC_DATA_DIR || './data') {
    this.dir = dir;
    fs.mkdirSync(dir, { recursive: true });
  }

  #file(orgId) {
    return path.join(this.dir, `${orgId.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`);
  }

  getOrg(orgId) {
    const f = this.#file(orgId);
    if (!fs.existsSync(f)) return null;
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  }

  saveOrg(org) {
    org.updatedAt = new Date().toISOString();
    const f = this.#file(org.id);
    const tmp = `${f}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(org, null, 2));
    fs.renameSync(tmp, f);
    return org;
  }

  listOrgs() {
    return fs.readdirSync(this.dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(this.dir, f), 'utf8')));
  }
}

/** In-memory store for tests and demos. */
export class MemoryStore {
  constructor() { this.orgs = new Map(); }
  getOrg(id) { const o = this.orgs.get(id); return o ? structuredClone(o) : null; }
  saveOrg(org) { org.updatedAt = new Date().toISOString(); this.orgs.set(org.id, structuredClone(org)); return org; }
  listOrgs() { return [...this.orgs.values()].map((o) => structuredClone(o)); }
}

export const newId = (prefix) => `${prefix}_${crypto.randomBytes(5).toString('hex')}`;

export function newOrg({ id, platform, name, installerUserId }) {
  return {
    id,
    platform, // 'slack' | 'teams' | 'gchat'
    name,
    createdAt: new Date().toISOString(),
    channels: {}, // { governance, alerts, reports } -> platform channel ids
    members: installerUserId ? { [installerUserId]: 'admin' } : {},
    settings: { frameworks: ['iso-42001'], alertDays: [30, 7, 1] },
    systems: [],
    evidence: [], // { id, scope: 'org' | systemId, controlId, status, note, link, by, at }
    sentAlerts: [],
    audit: [],
  };
}

export function audit(org, actor, action, detail) {
  org.audit.push({ at: new Date().toISOString(), actor, action, detail });
  if (org.audit.length > 2000) org.audit.splice(0, org.audit.length - 2000);
}
