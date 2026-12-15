import { createHmac, timingSafeEqual } from 'node:crypto';

/** Same normalisation as src/config/admin.ts: Bengali digits, spaces, dashes, dots and underscores are ignored. */
const clean = (v) => String(v || '')
  .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
  .replace(/[-\s._]/g, '')
  .toLowerCase();

const same = (a, b) => {
  const A = Buffer.from(String(a || ''));
  const B = Buffer.from(String(b || ''));
  return A.length > 0 && A.length === B.length && timingSafeEqual(A, B);
};

const sign = (payload, secret) => createHmac('sha256', secret).update(payload).digest('base64url');

/** Checks the admin login on the server and returns a signed session token for the registration switch. */
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const expectedId = clean(process.env.ADMIN_LOGIN_ID || '');
  const expectedPassword = process.env.ADMIN_PASSWORD || '';
  const secret = process.env.ADMIN_SESSION_SECRET || '';
  if (!expectedId || !expectedPassword || !secret) {
    res.status(503).json({ error: 'Admin login is not configured on the server.' });
    return;
  }
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  const id = clean(body.id);
  const password = String(body.password || '');
  if (!same(id, expectedId) || !same(password, expectedPassword)) {
    res.status(401).json({ error: 'Invalid admin login.' });
    return;
  }
  const payload = Buffer.from(JSON.stringify({ sub: expectedId, exp: Date.now() + 30 * 86400000 })).toString('base64url');
  res.status(200).json({ token: `${payload}.${sign(payload, secret)}` });
}
