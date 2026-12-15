/**
 * TEMPORARY LOCAL ADMIN LOGIN.
 *
 * This is a stopgap because Firebase Auth has no admin account in project fycfeni-98f8d yet.
 * The typed ID and password are checked in the browser and, when the site server is reachable,
 * also exchanged for a signed session token at /api/admin-login. That token lets the admin
 * change the shared registration switch (stored in Vercel Edge Config) from any device.
 * Change the values here (and in the Vercel project settings), or delete this file and the
 * local fallback in `src/pages/AdminPortal.tsx` when Firebase Auth works again.
 */
export const LOCAL_ADMIN = {
  id: '4405430',
  password: 'Mahdi12@#',
};

export const LOCAL_ADMIN_KEY = 'fyc:local-admin';
export const ADMIN_TOKEN_KEY = 'fyc:admin-token';

/** Login ID: Bengali or Latin letters and digits. Spaces, dashes, dots and underscores are ignored. */
export const cleanLoginId = (v: string) => v
  .replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
  .replace(/[-\s._]/g, '')
  .toLowerCase();

/** True when the typed ID and password match the local fallback admin. */
export const isLocalAdmin = (id: string, password: string) =>
  cleanLoginId(id) === cleanLoginId(LOCAL_ADMIN.id) && password === LOCAL_ADMIN.password;

/** Read the saved local admin session (survives a reload). */
export function getLocalAdmin(): boolean {
  try { return window.localStorage.getItem(LOCAL_ADMIN_KEY) === '1'; } catch { return false; }
}

/** Save the local admin session and, when given, the signed server token. */
export function setLocalAdmin(token?: string | null): void {
  try {
    window.localStorage.setItem(LOCAL_ADMIN_KEY, '1');
    if (token) window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch { /* storage blocked */ }
}

/** Signed server token for admin-only site actions (null in the browser-only fallback). */
export function getAdminToken(): string | null {
  try { return window.localStorage.getItem(ADMIN_TOKEN_KEY); } catch { return null; }
}

/** Clear the local admin session on sign out. */
export function clearLocalAdmin(): void {
  try {
    window.localStorage.removeItem(LOCAL_ADMIN_KEY);
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch { /* storage blocked */ }
}
