/** Local copy of the registration on/off flag, used when no Firebase admin session can write it. */
const KEY = 'fyc:registration-open';

export function localRegistrationOpen(): boolean {
  try { return window.localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function setLocalRegistrationOpen(open: boolean): void {
  try { open ? window.localStorage.setItem(KEY, '1') : window.localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
