import crypto from 'node:crypto';
import { REGIONS } from '../core/regions.js';

/**
 * Sign-up hand-off: the landing page's Get started sheet sends
 *   /slack/install?region=sa&regions=sa,ae&email=…   or   /teams/install?…
 * We keep those choices in a short-lived signed cookie so the new workspace starts
 * with the right home region and operating regions when the platform redirects back.
 */
const COOKIE = 'gaic_signup';
const TTL_MS = 15 * 60 * 1000;
const secret = () => process.env.SIGNUP_SECRET || process.env.SLACK_STATE_SECRET || 'gaic-dev-signup-secret';
const sign = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export function parseSignupQuery(q = {}) {
  const region = REGIONS[q.region] ? q.region : null;
  const regions = String(q.regions || region || '').split(',').map((x) => x.trim().toLowerCase()).filter((k) => REGIONS[k]);
  const email = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(q.email || '') ? String(q.email) : null;
  const plan = q.plan === 'pro' ? 'pro' : 'free';
  return { region: region || regions[0] || null, regions: [...new Set(regions)].slice(0, 13), email, plan };
}

export function encodeSignup(data, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: now + TTL_MS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function decodeSignup(value, now = Date.now()) {
  if (!value || !value.includes('.')) return null;
  const [payload, mac] = value.split('.');
  const good = sign(payload);
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp > now ? data : null;
  } catch { return null; }
}

/** Read the signed sign-up cookie from a raw Node request. */
export function readSignup(req) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers?.cookie || '');
  return m ? decodeSignup(decodeURIComponent(m[1])) : null;
}

/** Express middleware for /slack/install and /teams/install. */
export function signupMiddleware(req, res, next) {
  const data = parseSignupQuery(req.query);
  if (data.region || data.regions.length) {
    res.cookie(COOKIE, encodeSignup(data), { maxAge: TTL_MS, httpOnly: true, sameSite: 'lax', secure: req.secure });
  }
  next();
}
