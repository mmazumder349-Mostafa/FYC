import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { dataService, type Exam, type L } from '../services/dataService';

export type Lang = 'bn' | 'en';
const bnDigits = '০১২৩৪৫৬৭৮৯';

function makeI18n(lang: Lang) {
  const bn = lang === 'bn';
  const num = (v: number | string) => (bn ? String(v).replace(/\d/g, (d) => bnDigits[+d]) : String(v));
  return {
    lang,
    t: (b: string, e: string) => (bn ? b : e),
    l: (v: L) => v[lang] || v.en || v.bn,
    num,
    date: (iso: string) => {
      const d = new Date(`${iso}T00:00:00`);
      return isNaN(+d) ? iso : d.toLocaleDateString(bn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    },
    time: (hm: string) => {
      const [h, m] = hm.split(':').map(Number);
      return new Date(2026, 0, 1, h, m).toLocaleTimeString(bn ? 'bn-BD' : 'en-US', { hour: 'numeric', minute: '2-digit' });
    },
  };
}
export type I18n = ReturnType<typeof makeI18n>;

const Ctx = createContext<I18n & { setLang: (l: Lang) => void }>(null!);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    try { return localStorage.getItem('fyc-lang') === 'en' ? 'en' : 'bn'; } catch { return 'bn'; }
  });
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem('fyc-lang', lang); } catch { /* per-viewer preference only */ }
  }, [lang]);
  return <Ctx.Provider value={{ ...makeI18n(lang), setLang }}>{children}</Ctx.Provider>;
}

export function useData() {
  useSyncExternalStore(dataService.subscribe, dataService.getVersion);
  return dataService.get();
}

/* Hash routing with plain "#name" / "#name.param" fragments. */
export const go = (route: string) => {
  if (location.hash.slice(1) === route) return;
  location.hash = route;
};
export function useRoute() {
  const read = () => location.hash.slice(1) || 'home';
  const [route, set] = useState(read);
  useEffect(() => {
    const on = () => { set(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const [page, param = ''] = route.split('.');
  return { page, param };
}

/** Today in Bangladesh, as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
export const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(today())) / 86400000);

export type Status = 'open' | 'upcoming' | 'closed' | 'results';
export function statusOf(e: Exam): Status {
  if (e.published) return 'results';
  if (daysUntil(e.regDeadline) >= 0) return 'open';
  return daysUntil(e.examDate) >= 0 ? 'closed' : 'upcoming';
}
