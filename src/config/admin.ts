/**
 * TEMPORARY LOCAL ADMIN LOGIN.
 *
 * This is a stopgap because Firebase Auth rejects the owner's account.
 * It works in the browser only: no Firebase user, no admin claim, no server check.
 * Change the values here, or delete this file and the local fallback in
 * `src/pages/AdminPortal.tsx` when Firebase Auth works again.
 */
export const LOCAL_ADMIN = {
  id: '4405430',
  password: 'Mahdi12@#',
};

export const LOCAL_ADMIN_KEY = 'fyc:local-admin';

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

/** Save the local admin session. */
export function setLocalAdmin(): void {
  try { window.localStorage.setItem(LOCAL_ADMIN_KEY, '1'); } catch { /* storage blocked */ }
}

/** Clear the local admin session on sign out. */
export function clearLocalAdmin(): void {
  try { window.localStorage.removeItem(LOCAL_ADMIN_KEY); } catch { /* storage blocked */ }
}
