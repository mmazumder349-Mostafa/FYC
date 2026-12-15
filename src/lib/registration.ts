import { useEffect, useState } from 'react';

/**
 * Registration on/off state, shared by every device.
 *
 * The site server (/api/registration) stores the flag in Vercel Edge Config.
 * The last known value is cached in localStorage so the page shows the right state instantly
 * and still works offline or when the server is unreachable.
 */
const KEY = 'fyc:registration-open';
const listeners = new Set<() => void>();
let state = readCache();
let started = false;
let loading: Promise<void> | null = null;

function readCache(): boolean {
  try { return window.localStorage.getItem(KEY) === '1'; } catch { return false; }
}

function writeCache(open: boolean): void {
  try { open ? window.localStorage.setItem(KEY, '1') : window.localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

function emit(): void { listeners.forEach((listener) => listener()); }

/** Cached registration state (read synchronously). */
export function localRegistrationOpen(): boolean { return state; }

/** Overwrite the cached state (used by the shared loader below). */
export function setLocalRegistrationOpen(open: boolean): void {
  state = open;
  writeCache(open);
  emit();
}

async function load(): Promise<void> {
  try {
    const response = await fetch('/api/registration', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    if (typeof data.open === 'boolean' && data.open !== state) {
      state = data.open;
      writeCache(data.open);
      emit();
    }
  } catch { /* server unreachable: keep the cached value */ }
}

function ensureStarted(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  void refreshRegistration();
  window.addEventListener('online', () => { void refreshRegistration(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refreshRegistration();
  });
}

/** Fetch the latest shared registration state from the site server. */
export function refreshRegistration(): Promise<void> {
  if (!loading) loading = load().finally(() => { loading = null; });
  return loading;
}

/** React hook: live registration state, refreshed from the server and on tab focus. */
export function useRegistrationOpen(): boolean {
  ensureStarted();
  const [open, setOpen] = useState(state);
  useEffect(() => {
    const listener = () => setOpen(state);
    listeners.add(listener);
    listener();
    return () => { listeners.delete(listener); };
  }, []);
  return open;
}

/**
 * Save the shared registration switch.
 * Throws when the server cannot save it, and restores the previous state.
 * The signed admin token is required so every visitor sees the change.
 */
export async function saveRegistrationOpen(open: boolean, token: string | null): Promise<{ shared: boolean }> {
  const previous = state;
  if (!token) throw new Error('অ্যাডমিন সেশন পাওয়া যায়নি। আবার লগইন করুন।');
  setLocalRegistrationOpen(open);
  try {
    const response = await fetch('/api/registration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ open, token }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(response.status === 401 ? 'অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।' : (data && data.error) || 'সেটিং সংরক্ষণ করা যায়নি।');
    }
    const data = await response.json().catch(() => ({}));
    setLocalRegistrationOpen(typeof data.open === 'boolean' ? data.open : open);
    return { shared: true };
  } catch (error) {
    setLocalRegistrationOpen(previous);
    throw error;
  }
}
