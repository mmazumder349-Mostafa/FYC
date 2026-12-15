import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Shared helpers for the site API handlers.
 * Content is stored in the project's Vercel Edge Config item as JSON, and images live in
 * Vercel Blob (public store connected to the project). Both are reachable from Node functions.
 */

const edgeConfigId = process.env.EDGE_CONFIG_ID || '';
const teamId = process.env.VERCEL_TEAM_ID || '';
const apiToken = process.env.VERCEL_API_TOKEN || '';
const secret = process.env.ADMIN_SESSION_SECRET || '';
const itemsUrl = `https://api.vercel.com/v1/edge-config/${edgeConfigId}/items${teamId ? `?teamId=${encodeURIComponent(teamId)}` : ''}`;

export const serverReady = Boolean(edgeConfigId && apiToken && secret);

/** Read every item of the Edge Config store into a plain object. */
export async function readItems() {
  const response = await fetch(itemsUrl, { headers: { Authorization: `Bearer ${apiToken}` }, cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not read stored content (${response.status}).`);
  const items = await response.json();
  const out = {};
  if (Array.isArray(items)) items.forEach((entry) => { if (entry && typeof entry.key === 'string') out[entry.key] = entry.value; });
  return out;
}

/** Write one item of the Edge Config store. */
export async function writeItem(key, value) {
  const response = await fetch(itemsUrl, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ operation: 'upsert', key, value }] }),
  });
  if (!response.ok) throw new Error(`Could not save content (${response.status}).`);
  return value;
}

/** Verify the signed admin token issued by /api/admin-login. */
export function verifyToken(token) {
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

/** Parse a JSON body for Vercel Node functions. */
export function parseBody(req) {
  if (req.body === undefined || req.body === null || req.body === '') return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body;
}

/** Bengali or Latin digits, dashes and spaces in an ID or mobile number. */
export function toAsciiDigits(value) {
  return String(value || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
}

export function cleanMobile(value) {
  return toAsciiDigits(value).replace(/\D/g, '').replace(/^88/, '');
}

/** Short, URL-safe id. */
export function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Today in Bangladesh, as YYYY-MM-DD. */
export function todayDhaka() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}
