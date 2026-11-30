import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Reports are stored as standalone HTML behind an unguessable, expiring link so they can be
 * opened from a Slack button or a Teams card by anyone the link is shared with in the channel.
 */
const DIR = path.join(process.env.GAIC_DATA_DIR || './data', 'reports');
const TTL_DAYS = Number(process.env.GAIC_REPORT_TTL_DAYS || 30);

export function saveReport(html) {
  fs.mkdirSync(DIR, { recursive: true });
  const token = crypto.randomBytes(18).toString('base64url');
  fs.writeFileSync(path.join(DIR, `${token}.html`), html);
  const base = (process.env.PUBLIC_URL || 'http://localhost:3978').replace(/\/$/, '');
  return `${base}/reports/${token}`;
}

/** Store a downloadable file (for example the Word policy) behind the same kind of expiring link. */
export function saveFile(bytes, name = 'document.docx') {
  fs.mkdirSync(DIR, { recursive: true });
  const token = crypto.randomBytes(18).toString('base64url');
  const ext = (String(name).match(/\.(\w+)$/) || [, 'bin'])[1].toLowerCase();
  fs.writeFileSync(path.join(DIR, `${token}.${ext}`), Buffer.from(bytes));
  fs.writeFileSync(path.join(DIR, `${token}.name`), String(name).replace(/[^\w.\- ]/g, '_'));
  const base = (process.env.PUBLIC_URL || 'http://localhost:3978').replace(/\/$/, '');
  return `${base}/reports/${token}`;
}

const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };

export function reportRoute(req, res) {
  const token = String(req.params.token || '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) return res.status(404).send('Not found');
  const f = path.join(DIR, `${token}.html`);
  const ext = Object.keys(MIME).find((e) => fs.existsSync(path.join(DIR, `${token}.${e}`)));
  if (ext) {
    const file = path.join(DIR, `${token}.${ext}`);
    if ((Date.now() - fs.statSync(file).mtimeMs) / 86400000 > TTL_DAYS) return res.status(410).send('Link expired. Press the button in chat again.');
    const name = fs.existsSync(path.join(DIR, `${token}.name`)) ? fs.readFileSync(path.join(DIR, `${token}.name`), 'utf8') : `document.${ext}`;
    res.set('X-Robots-Tag', 'noindex');
    res.set('Content-Disposition', `attachment; filename="${name}"`);
    return res.type(MIME[ext]).send(fs.readFileSync(file));
  }
  if (!fs.existsSync(f)) return res.status(404).send('Report not found or expired');
  const ageDays = (Date.now() - fs.statSync(f).mtimeMs) / 86400000;
  if (ageDays > TTL_DAYS) return res.status(410).send('Report link expired – run `gaic report` again.');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
  res.set('X-Robots-Tag', 'noindex');
  return res.type('html').send(fs.readFileSync(f, 'utf8'));
}
