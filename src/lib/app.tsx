import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { dataService, type Exam, type L } from '../services/dataService';
import { collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useContent } from './content';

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
  // No browser persistence: the selected language is session-only.
  // All persistent application data belongs in Firebase.
  const [lang, setLang] = useState<Lang>('bn');
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const firestore = db;
    if (!firestore) return;
    const sources = [
      ['exams', 'exams', query(collection(firestore, 'exams'), where('active', '==', true))],
      ['events', 'events', query(collection(firestore, 'events'), where('active', '==', true))],
      ['notices', 'notices', query(collection(firestore, 'notices'), where('active', '==', true))],
      ['bank', 'questionBank', query(collection(firestore, 'questionBank'), where('active', '==', true))],
      ['seats', 'seatPlans', query(collection(firestore, 'seatPlans'), where('active', '==', true))],
      ['gallery', 'gallery', query(collection(firestore, 'gallery'), where('active', '==', true))],
      ['mockSets', 'mockSets', query(collection(firestore, 'mockSets'), where('active', '==', true))],
      ['scores', 'scores', query(collection(firestore, 'scores'), orderBy('score', 'desc'), limit(100))],
    ] as const;
    const stops = sources.map(([key, name, q]) => onSnapshot(
      q || collection(firestore, name),
      snap => dataService.setCollection(key, snap.docs.map(d => ({ id: d.id, ...d.data() })) as never),
      error => console.error(`FYC Firebase ${name} listener:`, error)
    ));
    return () => stops.forEach(stop => stop());
  }, []);
  return <Ctx.Provider value={{ ...makeI18n(lang), setLang }}>{children}</Ctx.Provider>;
}

export function useData() {
  useSyncExternalStore(dataService.subscribe, dataService.getVersion);
  const content = useContent();
  const data = dataService.get();
  // Exams and mock tests saved on the site server are merged with any Firestore records.
  const merge = <T extends { id: string }>(primary: T[], extra: T[]) => {
    if (!extra.length) return primary;
    const seen = new Set(primary.map((item) => item.id));
    return [...primary, ...extra.filter((item) => !seen.has(item.id))];
  };
  return {
    ...data,
    exams: merge(data.exams, content.exams),
    mockSets: merge(data.mockSets, content.mockSets),
  };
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
