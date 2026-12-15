import { createHmac, timingSafeEqual } from 'node:crypto';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

/**
 * Shared registration on/off state for the whole site.
 * Stored in a Vercel Edge Config item so every visitor sees the same value.
 */

const edgeConfigId = process.env.EDGE_CONFIG_ID || '';
const teamId = process.env.VERCEL_TEAM_ID || '';
const apiToken = process.env.VERCEL_API_TOKEN || '';
const secret = process.env.ADMIN_SESSION_SECRET || '';
const itemsUrl = `https://api.vercel.com/v1/edge-config/${edgeConfigId}/items${teamId ? `?teamId=${encodeURIComponent(teamId)}` : ''}`;

function firestoreDb() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '';
  if (!raw) throw new Error('Firebase service account is not configured on the server.');
  const serviceAccount = JSON.parse(raw);
  const app = getApps()[0] || initializeApp({ credential: cert(serviceAccount), projectId: serviceAccount.project_id });
  return getFirestore(app);
}

async function readOpen() {
  const snap = await firestoreDb().collection('settings').doc('registration').get();
  return snap.exists && snap.data().open === true;
}

async function writeOpen(open) {
  await firestoreDb().collection('settings').doc('registration').set({
    open,
    updatedAt: FieldValue.serverTimestamp(),
    source: 'fyc-admin-portal',
  }, { merge: true });
  if (edgeConfigId && apiToken) {
    const response = await fetch(itemsUrl, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ operation: 'upsert', key: 'registrationOpen', value: open }] }),
    });
    if (!response.ok) console.error(`FYC legacy Edge Config sync failed (${response.status}).`);
  }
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
