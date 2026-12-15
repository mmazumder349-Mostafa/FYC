import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Shared registration on/off state for the whole site.
 * Stored in a Vercel Edge Config item so every visitor sees the same value.
 */

const edgeConfigId = process.env.EDGE_CONFIG_ID || '';
const teamId = process.env.VERCEL_TEAM_ID || '';
const apiToken = process.env.VERCEL_API_TOKEN || '';
const secret = process.env.ADMIN_SESSION_SECRET || '';
const itemsUrl = `https://api.vercel.com/v1/edge-config/${edgeConfigId}/items${teamId ? `?teamId=${encodeURIComponent(teamId)}` : ''}`;

async function readOpen() {
  const response = await fetch(itemsUrl, { headers: { Authorization: `Bearer ${apiToken}` }, cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not read the registration state (${response.status}).`);
  const items = await response.json();
  const item = Array.isArray(items) ? items.find((entry) => entry && entry.key === 'registrationOpen') : null;
  return Boolean(item && item.value === true);
}

async function writeOpen(open) {
  const response = await fetch(itemsUrl, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ operation: 'upsert', key: 'registrationOpen', value: open }] }),
  });
  if (!response.ok) throw new Error(`Could not save the registration state (${response.status}).`);
  return open;
}

function verifyToken(token) {
  if (!token || !secret) return false;
  const [payload, signature] = String(token).split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const A = Buffer.from(signature);
  const B = Buffer.from(expected);
  if (A.length !== B.length || !timingSafeEqual(A, B)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Boolean(data && typeof data.exp === 'number' && data.exp > Date.now());
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!edgeConfigId || !apiToken) {
      res.status(503).json({ error: 'Registration service is not configured.' });
      return;
    }
    if (req.method === 'GET') {
      res.status(200).json({ open: await readOpen() });
      return;
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
      if (typeof body.open !== 'boolean') {
        res.status(400).json({ error: 'Invalid request.' });
        return;
      }
      if (!verifyToken(body.token)) {
        res.status(401).json({ error: 'Admin sign-in is required.' });
        return;
      }
      res.status(200).json({ open: await writeOpen(body.open) });
      return;
    }
    res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    res.status(502).json({ error: error.message || 'Registration service failed.' });
  }
}
