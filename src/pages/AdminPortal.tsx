import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query, limit, doc, getDocs, startAfter, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from '../firebase';
import { Field, PageHead } from '../components/ui';
import { cleanLoginId as loginId, clearLocalAdmin, getAdminToken, getLocalAdmin, isLocalAdmin, setLocalAdmin } from '../config/admin';
import { saveRegistrationOpen, useRegistrationOpen } from '../lib/registration';
import { contentAction, photoToDataUrl, useContent, type Article, type GalleryEntry } from '../lib/content';
import { deleteApplication, listApplications, reviewApplication, type Application } from '../lib/applications';

const call = (name: string) => httpsCallable(functions!, name);

/** Turn Firebase Auth errors into short Bengali messages. */
function authMessage(error: any): string {
  const code = String(error?.code || '');
  if (['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password', 'auth/invalid-email'].includes(code)) return 'আইডি বা পাসওয়ার্ড সঠিক নয়।';
  if (code === 'auth/too-many-requests') return 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
  if (code === 'auth/network-request-failed') return 'ইন্টারনেট সংযোগ পাওয়া যায়নি। আবার চেষ্টা করুন।';
  return error?.message || 'প্রবেশ করা যায়নি। আবার চেষ্টা করুন।';
}

const TABS: [string, string, string][] = [
  ['payments', 'পেমেন্ট অনুমোদন', '⏳'],
  ['applications', 'শিক্ষার্থী আবেদন', '📋'],
  ['registration', 'রেজিস্ট্রেশন', '🎟️'],
  ['gallery', 'গ্যালারি', '🖼️'],
  ['articles', 'সংবাদ ও আর্টিকেল', '📰'],
  ['exam', 'পরীক্ষা তৈরি', '📝'],
  ['event', 'পরবর্তী উদ্যোগ', '📅'],
  ['settings', 'পেমেন্ট নম্বর', '📱'],
];

export default function AdminPortal() {
  const [user, setUser] = useState<User | null>(null), [admin, setAdmin] = useState(false), [adminId, setAdminId] = useState(''), [password, setPassword] = useState('');
  const [payments, setPayments] = useState<any[]>([]), [settings, setSettings] = useState({ bkash: '', nagad: '' }), [error, setError] = useState(''), [busy, setBusy] = useState(false), [tab, setTab] = useState('payments');
  const [lastPaymentDoc, setLastPaymentDoc] = useState<any>(null), [hasMore, setHasMore] = useState(false), [savedExamId, setSavedExamId] = useState('');
  const [regBusy, setRegBusy] = useState(false), [examsCount, setExamsCount] = useState(0), [eventsCount, setEventsCount] = useState(0);
  /** Temporary local admin session (no Firebase user). See src/config/admin.ts. */
  const [localAdmin, setLocalAdminState] = useState(getLocalAdmin);
  const regOpen = useRegistrationOpen();
  const signedIn = Boolean(localAdmin) || Boolean(user && admin);
  const [exam, setExam] = useState({ id: '', title: '', classMin: '3', classMax: '8', fee: '100', examDate: '', regDeadline: '', publishAt: '', time: '10:00', durationMin: '60', questions: '[]', meritListLimit: '10' });
  const [event, setEvent] = useState({ title: '', description: '', date: '', time: '10:00', venue: 'ফেনী' });
  const content = useContent();
  const [apps, setApps] = useState<Application[]>([]);
  const [appsBusy, setAppsBusy] = useState(false);
  const [appsFilter, setAppsFilter] = useState<'pending' | 'all'>('pending');
  const [tick, setTick] = useState(0);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [galleryError, setGalleryError] = useState('');
  const [galleryNotice, setGalleryNotice] = useState('');
  const [newGallery, setNewGallery] = useState({ title: '', caption: '', date: '', slots: '1', file: null as File | null });
  const [galleryEdits, setGalleryEdits] = useState<Record<string, { title: string; caption: string; date: string }>>({});
  const [articleForm, setArticleForm] = useState({ id: '', title: '', category: 'সংবাদ', date: '', summary: '', body: '' });
  const [articleBusy, setArticleBusy] = useState(false);
  const [articleError, setArticleError] = useState('');
  const [articleNotice, setArticleNotice] = useState('');
  const [settingsNotice, setSettingsNotice] = useState('');

  useEffect(() => auth ? onAuthStateChanged(auth, async u => { setUser(u); setAdmin(false); if (u) { const token = await u.getIdTokenResult(true); setAdmin(token.claims.admin === true); } }) : undefined, []);
  useEffect(() => { if (!db || !signedIn) return; return onSnapshot(query(collection(db, 'paymentRequests'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'), limit(100)), s => { setPayments(s.docs.map(d => ({ id: d.id, ...d.data() }))); setLastPaymentDoc(s.docs[s.docs.length - 1] || null); setHasMore(s.size === 100); }, e => setError(e.message)); }, [signedIn]);
  useEffect(() => { if (!db || !signedIn) return; const stopExams = onSnapshot(collection(db, 'exams'), s => setExamsCount(s.size), () => {}); const stopEvents = onSnapshot(collection(db, 'events'), s => setEventsCount(s.size), () => {}); return () => { stopExams(); stopEvents(); }; }, [signedIn]);
  const loadMore = async () => { if (!db || !lastPaymentDoc) return; setBusy(true); try { const page = await getDocs(query(collection(db, 'paymentRequests'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'), startAfter(lastPaymentDoc), limit(100))); setPayments(prev => [...prev, ...page.docs.map(d => ({ id: d.id, ...d.data() }))]); setLastPaymentDoc(page.docs[page.docs.length - 1] || null); setHasMore(page.size === 100); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  useEffect(() => { if (!db || !signedIn) return; return onSnapshot(doc(db, 'settings', 'payments'), s => { if (s.exists()) setSettings({ bkash: s.data().bkash || '', nagad: s.data().nagad || '' }); }, () => {}); }, [signedIn]);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    setAppsBusy(true);
    listApplications().then(rows => { if (live) setApps(rows); }).catch(() => {}).finally(() => { if (live) setAppsBusy(false); });
    return () => { live = false; };
  }, [signedIn, tick]);
  useEffect(() => {
    if (!content.loaded) return;
    setSettings(s => ({ bkash: content.paymentSettings.bkash || s.bkash, nagad: content.paymentSettings.nagad || s.nagad }));
  }, [content.loaded, content.paymentSettings.bkash, content.paymentSettings.nagad]);

  /**
   * The temporary local admin (ID 4405430) signs in immediately and gets a server token so the
   * registration switch works for every visitor. Real Firebase admin accounts keep working too.
   */
  const login = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    const id = loginId(adminId);
    if (!id) { setError('প্রবেশ আইডি দিন।'); setBusy(false); return; }
    if (!password) { setError('পাসওয়ার্ড দিন।'); setBusy(false); return; }
    if (isLocalAdmin(id, password)) {
      let token: string | null = null;
      try {
        const response = await fetch('/api/admin-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, password }) });
        if (response.ok) token = (await response.json()).token || null;
      } catch { /* site server unreachable: sign in on this device only */ }
      setLocalAdmin(token);
      setLocalAdminState(true);
      setPassword('');
      setBusy(false);
      return;
    }
    try {
      if (!auth) throw new Error('Firebase Auth is not configured');
      const credential = await signInWithEmailAndPassword(auth, `${id}@admins.fyc.invalid`, password);
      const token = await credential.user.getIdTokenResult(true);
      if (token.claims.admin !== true) { await signOut(auth); setError('এই অ্যাকাউন্টে প্রয়োজনীয় অনুমতি নেই।'); }
      else setPassword('');
    } catch (e: any) { setError(authMessage(e)); } finally { setBusy(false); }
  };
  const logout = async () => { clearLocalAdmin(); setLocalAdminState(false); setPayments([]); setError(''); try { if (auth) await signOut(auth); } catch { /* already signed out */ } };
  const review = async (id: string, decision: 'approved' | 'rejected') => { setBusy(true); setError(''); try { await call('reviewPayment')({ paymentId: id, decision }); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const saveExam = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { const questions = JSON.parse(exam.questions); if (!Array.isArray(questions)) throw new Error('Questions must be a JSON array'); const saved = await call('saveExam')({ ...exam, classMin: Number(exam.classMin), classMax: Number(exam.classMax), fee: Number(exam.fee), durationMin: Number(exam.durationMin), questions, meritListLimit: Number(exam.meritListLimit), publishAt: exam.publishAt ? new Date(exam.publishAt).toISOString() : '' }); setSavedExamId((saved.data as any).id); setExam({ ...exam, id: '', title: '', questions: '[]' }); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const saveEvent = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { await call('saveFeaturedEvent')(event); setEvent({ ...event, title: '', description: '' }); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const saveSettings = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); setSettingsNotice(''); try { await contentAction('paymentSettings.update', settings); setSettingsNotice('পেমেন্ট নম্বর সংরক্ষিত হয়েছে। এখন শিক্ষার্থীরা রেজিস্ট্রেশনে এই নম্বর দেখতে পাবে।'); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const reviewApp = async (id: string, decision: 'approved' | 'rejected') => { setBusy(true); setError(''); try { setApps(await reviewApplication(id, decision)); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const removeApp = async (id: string) => { if (!window.confirm('এই আবেদনটি স্থায়ীভাবে মুছে ফেলবেন?')) return; setBusy(true); setError(''); try { setApps(await deleteApplication(id)); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const editOf = (g: GalleryEntry) => galleryEdits[g.id] || { title: g.title, caption: g.caption, date: g.date || '' };
  const setGalleryEdit = (g: GalleryEntry, key: 'title' | 'caption' | 'date', value: string) => setGalleryEdits(s => ({ ...s, [g.id]: { ...editOf(g), [key]: value } }));
  const createGalleryItem = async (e: FormEvent) => {
    e.preventDefault(); setGalleryError(''); setGalleryNotice('');
    if (!newGallery.title.trim() || !newGallery.caption.trim()) { setGalleryError('শিরোনাম ও বিবরণ লিখুন।'); return; }
    setGalleryBusy(true);
    try {
      const image = newGallery.file ? await photoToDataUrl(newGallery.file, 1400) : undefined;
      await contentAction('gallery.create', { title: newGallery.title.trim(), caption: newGallery.caption.trim(), date: newGallery.date, slots: Number(newGallery.slots) || 1, image });
      setNewGallery({ title: '', caption: '', date: '', slots: '1', file: null });
      const input = document.getElementById('gallery-new-file') as HTMLInputElement | null;
      if (input) input.value = '';
      setGalleryNotice('নতুন গ্যালারি আইটেম যোগ হয়েছে।');
    } catch (err: any) { setGalleryError(err.message || 'যোগ করা যায়নি।'); } finally { setGalleryBusy(false); }
  };
  const addGalleryPhoto = async (item: GalleryEntry, file: File | undefined, input?: HTMLInputElement | null) => {
    if (!file) return; setGalleryError(''); setGalleryNotice(''); setGalleryBusy(true);
    try { const image = await photoToDataUrl(file, 1400); await contentAction('gallery.addPhoto', { id: item.id, image }); setGalleryNotice('ছবি যোগ হয়েছে। গ্যালারি পাতায় দেখা যাবে।'); }
    catch (err: any) { setGalleryError(err.message || 'ছবি যোগ করা যায়নি।'); }
    finally { setGalleryBusy(false); if (input) input.value = ''; }
  };
  const removeGalleryPhoto = async (id: string, url: string) => { if (!window.confirm('এই ছবিটি মুছে ফেলবেন?')) return; setGalleryError(''); setGalleryNotice(''); setGalleryBusy(true); try { await contentAction('gallery.removePhoto', { id, url }); setGalleryNotice('ছবি মুছে ফেলা হয়েছে।'); } catch (err: any) { setGalleryError(err.message || 'মুছার সময় সমস্যা হয়েছে।'); } finally { setGalleryBusy(false); } };
  const saveGalleryEdit = async (item: GalleryEntry) => { setGalleryError(''); setGalleryNotice(''); setGalleryBusy(true); try { const edit = editOf(item); await contentAction('gallery.update', { id: item.id, ...edit }); setGalleryEdits(s => { const next = { ...s }; delete next[item.id]; return next; }); setGalleryNotice('গ্যালারি আইটেম সংরক্ষিত হয়েছে।'); } catch (err: any) { setGalleryError(err.message || 'সংরক্ষণ করা যায়নি।'); } finally { setGalleryBusy(false); } };
  const deleteGalleryItem = async (item: GalleryEntry) => { if (!window.confirm('এই গ্যালারি আইটেম ও এর সব ছবি মুছে ফেলবেন?')) return; setGalleryError(''); setGalleryNotice(''); setGalleryBusy(true); try { await contentAction('gallery.delete', { id: item.id }); setGalleryNotice('গ্যালারি আইটেম মুছে ফেলা হয়েছে।'); } catch (err: any) { setGalleryError(err.message || 'মুছার সময় সমস্যা হয়েছে।'); } finally { setGalleryBusy(false); } };
  const resetArticleForm = () => setArticleForm({ id: '', title: '', category: 'সংবাদ', date: '', summary: '', body: '' });
  const startEditArticle = (a: Article) => { setArticleError(''); setArticleNotice(''); setArticleForm({ id: a.id, title: a.title, category: a.category || 'সংবাদ', date: a.date || '', summary: a.summary || '', body: (a.body || []).join('\n\n') }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const saveArticle = async (e: FormEvent) => {
    e.preventDefault(); setArticleError(''); setArticleNotice('');
    if (!articleForm.title.trim() || !articleForm.summary.trim() || !articleForm.body.trim()) { setArticleError('শিরোনাম, সংক্ষিপ্ত বিবরণ ও মূল লেখা লিখুন।'); return; }
    setArticleBusy(true);
    try {
      await contentAction(articleForm.id ? 'article.update' : 'article.create', { ...articleForm });
      setArticleNotice(articleForm.id ? 'লেখাটি আপডেট হয়েছে।' : 'নতুন লেখা প্রকাশ হয়েছে।');
      resetArticleForm();
    } catch (err: any) { setArticleError(err.message || 'সংরক্ষণ করা যায়নি।'); } finally { setArticleBusy(false); }
  };
  const removeArticle = async (a: Article) => { if (!window.confirm('এই লেখাটি মুছে ফেলবেন?')) return; setArticleError(''); setArticleNotice(''); setArticleBusy(true); try { await contentAction('article.delete', { id: a.id }); setArticleNotice('লেখাটি মুছে ফেলা হয়েছে।'); } catch (err: any) { setArticleError(err.message || 'মুছার সময় সমস্যা হয়েছে।'); } finally { setArticleBusy(false); } };
  const setRegistration = async (open: boolean) => {
    setRegBusy(true); setError('');
    try {
      await saveRegistrationOpen(open, getAdminToken());
    } catch (e: any) { setError(e.message || 'সেটিং সংরক্ষণ করা যায়নি।'); } finally { setRegBusy(false); }
  };

  const byClass = useMemo(() => {
    const counts = new Map<number, number>();
    payments.filter(p => p.status === 'pending').forEach(p => { const cls = Number(p.currentClass) || 0; counts.set(cls, (counts.get(cls) || 0) + 1); });
    return [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(cls => ({ cls, n: counts.get(cls) || 0 })).filter(x => x.n > 0);
  }, [payments]);

  if (!auth || !db || !functions) return <div className="wrap section"><div className="notice-warn">Firebase configuration missing.</div></div>;

  if (!signedIn) return <>
    <PageHead title="সদস্য প্রবেশ" sub="অনুমোদিত অ্যাকাউন্ট দিয়ে প্রবেশ করুন।" />
    <div className="wrap section narrow">
      <form className="card pad form login-card" onSubmit={login}>
        <div className="wide login-intro">
          <span className="login-mark" aria-hidden="true">✦</span>
          <div><h2>FYC স্টাফ পোর্টাল</h2><p className="muted">পেমেন্ট অনুমোদন, রেজিস্ট্রেশন ও পরীক্ষা পরিচালনার জন্য প্রবেশ করুন।</p></div>
        </div>
        <Field wide label="প্রবেশ আইডি" hint="অক্ষর বা সংখ্যা, বাংলা বা ইংরেজি। ফাঁক ও ড্যাশ বাদ যাবে।">
          <input type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={adminId} onChange={e => setAdminId(e.target.value)} placeholder="যেমন 4405430" />
        </Field>
        <Field wide label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></Field>
        {user && !admin && <p className="error wide">এই অ্যাকাউন্টে প্রয়োজনীয় অনুমতি নেই।</p>}
        {error && <p className="error wide" role="alert">{error}</p>}
        <button className="btn wide lg" disabled={busy}>{busy ? 'অপেক্ষা করুন…' : 'Sign in'}</button>
        <p className="muted wide login-note">লগইন হয়ে গেলে এই ডিভাইসে সেশন সংরক্ষিত থাকবে।</p>
      </form>
    </div>
  </>;

  const pendingCount = payments.filter(p => p.status === 'pending').length;
  const pendingApps = apps.filter(a => a.status === 'pending').length;
  const allStats = [
    { icon: '📋', value: pendingApps, label: 'অপেক্ষমাণ আবেদন', sub: 'শিক্ষার্থীর নতুন আবেদন', tone: '' },
    { icon: '🎟️', value: regOpen ? 'চালু' : 'বন্ধ', label: 'শিক্ষার্থী নিবন্ধন', sub: regOpen ? 'শিক্ষার্থীরা আবেদন করতে পারছে' : 'নতুন আবেদন বন্ধ আছে', tone: regOpen ? 'ok' : 'off' },
    { icon: '🖼️', value: content.gallery.length, label: 'গ্যালারি আইটেম', sub: 'গ্যালারি পাতায় প্রকাশিত', tone: '' },
    { icon: '📰', value: content.articles.length, label: 'সংবাদ ও আর্টিকেল', sub: 'পাঠযোগ্য লেখা', tone: '' },
    { icon: '⏳', value: pendingCount, label: 'অপেক্ষমাণ পেমেন্ট', sub: 'পুরোনো পেমেন্ট অনুমোদন', tone: '' },
    { icon: '📝', value: examsCount, label: 'পরীক্ষা', sub: 'পোর্টালে প্রকাশিত', tone: '' },
  ];
  const stats = allStats.slice(0, 4);
  const maxClass = Math.max(1, ...byClass.map(x => x.n));
  const tokenSaved = Boolean(getAdminToken());

  return <>
    <PageHead title="FYC Admin Dashboard" sub="Payment approvals, registration, exams and upcoming initiatives.">
      <div className="row between dash-head-row">
        <div className="row gap">
          <span className="pill pill-open">অ্যাডমিন</span>
          <span className="muted">{localAdmin ? 'স্টাফ পোর্টাল' : 'Firebase অ্যাডমিন'}</span>
        </div>
        <button className="btn ghost sm" onClick={logout}>Sign out</button>
      </div>
    </PageHead>
    <div className="wrap section dash">
      <div className="dash-stats">
        {stats.map(s => <div className="dash-stat" key={s.label}><span className="stat-icon" aria-hidden="true">{s.icon}</span><b className={s.tone === 'ok' ? 'ok' : s.tone === 'off' ? 'off' : ''}>{s.value}</b><small>{s.label}</small><em className="stat-sub">{s.sub}</em></div>)}
      </div>

      <div className="dash-overview">
        <article className="card pad dash-card dash-chart-card">
          <div className="dash-list-head"><div><span className="eyebrow">এক নজরে</span><h2>শ্রেণি অনুযায়ী অপেক্ষমাণ আবেদন</h2></div><span className="dash-count">{pendingCount} টি</span></div>
          {byClass.length ? <div className="dash-bars">{byClass.map(item => <div className="dash-bar-row" key={item.cls}><span>শ্রেণি {item.cls}</span><div className="dash-bar-track"><i style={{ width: `${Math.round((item.n / maxClass) * 100)}%` }} /></div><b>{item.n}</b></div>)}</div>
            : <div className="dash-empty"><span aria-hidden="true">📊</span><strong>এখনো কোনো অপেক্ষমাণ আবেদন নেই</strong><p>নতুন পেমেন্ট এলে এখানে শ্রেণিভিত্তিক হিসাব দেখা যাবে।</p></div>}
        </article>
        <article className="card pad dash-card dash-quick">
          <div className="dash-list-head"><div><span className="eyebrow">দ্রুত কাজ</span><h2>কোথায় যাবেন</h2></div></div>
          <div className="quick-grid">
            {TABS.map(([key, label, icon]) => <button key={key} className={`quick-tile ${tab === key ? 'on' : ''}`} onClick={() => setTab(key)}><span aria-hidden="true">{icon}</span><strong>{label}</strong></button>)}
          </div>
        </article>
      </div>

      <div className="tabs dash-tabs" role="tablist">{TABS.map(([k, label, icon]) => <button role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} key={k}><span aria-hidden="true">{icon}</span> {label}</button>)}</div>
      {error && <p className="error" role="alert">{error}</p>}

      {tab === 'payments' && <div className="stack">
        <div className="dash-list-head"><h2>অপেক্ষমাণ পেমেন্ট</h2><span className="dash-count">{pendingCount} টি</span></div>
        {payments.filter(p => p.status === 'pending').map(p => <article className="card pad stack dash-card" key={p.id}>
          <div className="row between"><h3>{p.studentName} · {p.roll}</h3><span className="pill pill-upcoming">৳{p.fee} · Pending</span></div>
          <p className="muted">Class {p.currentClass} · {p.provider} · Receiver {p.receiverNumber}</p>
          <p>পেমেন্টকারীর নাম: {p.payerName} · নম্বর: {p.senderMobile}</p>
          <p>Transaction ID: <strong>{p.transactionId}</strong></p>
          <div className="row gap"><button className="btn" disabled={busy} onClick={() => review(p.id, 'approved')}>Approve</button><button className="btn danger" disabled={busy} onClick={() => review(p.id, 'rejected')}>Reject</button></div>
        </article>)}
        {!payments.some(p => p.status === 'pending') && <div className="dash-empty"><span aria-hidden="true">✅</span><strong>কোনো অপেক্ষমাণ পেমেন্ট নেই</strong><p>নতুন পেমেন্ট এলে এখানে দেখা যাবে।</p></div>}
        {hasMore && <button className="btn ghost" disabled={busy} onClick={loadMore}>আরও ১০০টি আবেদন দেখুন</button>}
      </div>}

      {tab === 'registration' && <article className="card pad stack dash-card">
        <div className="row between gap"><div><h2>শিক্ষার্থী রেজিস্ট্রেশন</h2><p className="muted">চালু করলে শিক্ষার্থীরা রেজিস্ট্রেশন ফর্ম জমা দিতে পারবে। বন্ধ থাকলে কেউ জমা দিতে পারবে না।</p></div><span className={`pill ${regOpen ? 'pill-open' : 'pill-closed'}`}>{regOpen ? 'চালু' : 'বন্ধ'}</span></div>
        <div className="dash-toggle-row">
          <div><strong>রেজিস্ট্রেশন {regOpen ? 'চালু আছে' : 'বন্ধ আছে'}</strong><p className="muted">{regOpen ? 'এখন শিক্ষার্থীরা আবেদন করতে পারে।' : 'এখন কোনো শিক্ষার্থী আবেদন করতে পারবে না।'}</p></div>
          <button className={`btn ${regOpen ? 'danger' : ''}`} disabled={regBusy} onClick={() => setRegistration(!regOpen)}>{regBusy ? 'অপেক্ষা করুন…' : regOpen ? 'রেজিস্ট্রেশন বন্ধ করুন' : 'রেজিস্ট্রেশন চালু করুন'}</button>
        </div>
        {tokenSaved
          ? <p className="muted">এই সুইচটি সার্ভারে সংরক্ষিত হয়। তাই সব ডিভাইসের শিক্ষার্থীরা সঙ্গে সঙ্গে একই অবস্থা দেখবে।</p>
          : <p className="muted">সতর্কতা: এই ডিভাইসে সার্ভার সেশন নেই। সুইচ বদলাতে আবার লগইন করুন।</p>}
      </article>}

      {tab === 'applications' && <div className="stack">
        <div className="dash-list-head">
          <div><h2>শিক্ষার্থী আবেদন</h2><p className="muted">নতুন আবেদন যাচাই করে অনুমোদন করুন। অনুমোদনের পর শিক্ষার্থী তার রোল নম্বর দিয়ে অবস্থা দেখতে পারবে।</p></div>
          <div className="tabs">
            <button className={appsFilter === 'pending' ? 'on' : ''} onClick={() => setAppsFilter('pending')}>যাচাই চলছে ({pendingApps})</button>
            <button className={appsFilter === 'all' ? 'on' : ''} onClick={() => setAppsFilter('all')}>সব ({apps.length})</button>
            <button className="btn ghost sm" disabled={appsBusy} onClick={() => setTick(n => n + 1)}>{appsBusy ? 'লোড হচ্ছে…' : 'রিফ্রেশ'}</button>
          </div>
        </div>
        {(appsFilter === 'pending' ? apps.filter(a => a.status === 'pending') : apps).map(a => (
          <article className="card pad stack dash-card" key={a.id}>
            <div className="row between gap"><h3>{a.name} · {a.roll}</h3><span className={`pill ${a.status === 'approved' ? 'pill-open' : a.status === 'rejected' ? 'pill-closed' : 'pill-upcoming'}`}>{a.status === 'approved' ? 'অনুমোদিত' : a.status === 'rejected' ? 'প্রত্যাখ্যাত' : 'যাচাই চলছে'}</span></div>
            <p className="muted">{a.examTitle} · শ্রেণি {a.cls}ম · {a.school} · {a.upazila}</p>
            <p className="muted">মোবাইল: {a.mobile} · ফি: ৳{a.fee}</p>
            <div className="row gap">
              {a.status !== 'approved' && <button className="btn" disabled={busy} onClick={() => reviewApp(a.id, 'approved')}>অনুমোদন করুন</button>}
              {a.status !== 'rejected' && <button className="btn danger" disabled={busy} onClick={() => reviewApp(a.id, 'rejected')}>প্রত্যাখ্যান করুন</button>}
              <button className="btn ghost sm" disabled={busy} onClick={() => removeApp(a.id)}>মুছুন</button>
            </div>
          </article>
        ))}
        {!appsBusy && !(appsFilter === 'pending' ? apps.filter(a => a.status === 'pending') : apps).length && <div className="dash-empty"><span aria-hidden="true">📋</span><strong>{appsFilter === 'pending' ? 'কোনো অপেক্ষমাণ আবেদন নেই' : 'এখনো কোনো আবেদন নেই'}</strong><p>শিক্ষার্থীরা নিবন্ধন করলে এখানে দেখা যাবে।</p></div>}
      </div>}

      {tab === 'gallery' && <div className="stack">
        <form className="card pad form dash-card" onSubmit={createGalleryItem}>
          <div className="wide dash-list-head"><div><span className="eyebrow">নতুন যোগ করুন</span><h2>গ্যালারিতে ছবি যোগ করুন</h2></div></div>
          <Field wide label="শিরোনাম (বাংলা)"><input value={newGallery.title} onChange={e => setNewGallery({ ...newGallery, title: e.target.value })} placeholder="যেমন: ছাগলনাইয়া উপজেলার পুরস্কার বিতরণী অনুষ্ঠান সম্পন্ন" /></Field>
          <Field wide label="বিবরণ (Bengali caption)"><textarea rows={3} value={newGallery.caption} onChange={e => setNewGallery({ ...newGallery, caption: e.target.value })} placeholder="অনুষ্ঠান সম্পর্কে দুই-তিন বাক্য লিখুন" /></Field>
          <Field label="তারিখ (ঐচ্ছিক)"><input type="date" value={newGallery.date} onChange={e => setNewGallery({ ...newGallery, date: e.target.value })} /></Field>
          <Field label="ছবির সংখ্যা"><select value={newGallery.slots} onChange={e => setNewGallery({ ...newGallery, slots: e.target.value })}><option value="1">একটি ছবি</option><option value="2">২টি ছবি</option><option value="3">৩টি ছবি</option><option value="4">৪টি ছবি (ইভেন্ট অ্যালবাম)</option></select></Field>
          <Field wide label="ছবি বাছুন (ঐচ্ছিক — পরে যোগও করা যাবে)"><input id="gallery-new-file" type="file" accept="image/*" onChange={e => setNewGallery({ ...newGallery, file: e.target.files?.[0] || null })} /><small>ছবি ফোনে নিজে থেকেই ছোট ও কমপ্রেস হয়ে আপলোড হবে।</small></Field>
          {galleryError && <p className="error wide" role="alert">{galleryError}</p>}
          {galleryNotice && <p className="notice wide" role="status">{galleryNotice}</p>}
          <div className="wide"><button className="btn" disabled={galleryBusy}>{galleryBusy ? 'আপলোড হচ্ছে…' : 'গ্যালারিতে যোগ করুন'}</button></div>
        </form>

        <div className="dash-list-head"><h2>গ্যালারির আইটেম</h2><span className="dash-count">{content.gallery.length} টি</span></div>
        {content.gallery.map(g => {
          const slots = Math.max(1, Math.min(4, g.slots || 1));
          const edit = editOf(g);
          return (
            <article className="card pad stack dash-card admin-gallery-item" key={g.id}>
              <div className="row between gap"><h3>{g.title || 'ছবি'}</h3><span className="pill pill-open">{g.images.length}/{slots} ছবি</span></div>
              {slots > 1 && <p className="muted">ইভেন্ট অ্যালবাম: এই আইটেমে সর্বোচ্চ {slots}টি ছবি রাখা যাবে। খালি ঘরের “ছবি যোগ করুন” বোতামে ট্যাপ করে একটি একটি করে ছবি বাছুন।</p>}
              <div className={`admin-photo-grid ${slots > 1 ? 'four' : 'single'}`}>
                {Array.from({ length: slots }).map((_, index) => {
                  const url = g.images[index];
                  return (
                    <div className="admin-photo" key={index}>
                      {url ? <><img src={url} alt={`${g.title} — ${index + 1}`} loading="lazy" /><button className="btn ghost sm" disabled={galleryBusy} onClick={() => removeGalleryPhoto(g.id, url)}>মুছুন</button></> : <label className="file-btn"><span aria-hidden="true">📷</span><span>ছবি যোগ করুন</span><small>ছবি {index + 1}</small><input type="file" accept="image/*" disabled={galleryBusy} onChange={e => addGalleryPhoto(g, e.target.files?.[0], e.currentTarget)} /></label>}
                    </div>
                  );
                })}
              </div>
              <div className="admin-inline-form">
                <Field label="শিরোনাম"><input value={edit.title} onChange={e => setGalleryEdit(g, 'title', e.target.value)} /></Field>
                <Field label="তারিখ"><input type="date" value={edit.date} onChange={e => setGalleryEdit(g, 'date', e.target.value)} /></Field>
                <Field wide label="বিবরণ"><textarea rows={2} value={edit.caption} onChange={e => setGalleryEdit(g, 'caption', e.target.value)} /></Field>
                <div className="wide row gap"><button className="btn sm" disabled={galleryBusy} onClick={() => saveGalleryEdit(g)}>সংরক্ষণ করুন</button><button className="btn ghost sm" disabled={galleryBusy} onClick={() => deleteGalleryItem(g)}>আইটেম মুছুন</button></div>
              </div>
            </article>
          );
        })}
        {!content.gallery.length && <div className="dash-empty"><span aria-hidden="true">🖼️</span><strong>গ্যালারিতে এখনো কোনো আইটেম নেই</strong><p>উপরের ফর্ম দিয়ে প্রথম ছবি যোগ করুন।</p></div>}
      </div>}

      {tab === 'articles' && <div className="stack">
        <form className="card pad form dash-card" onSubmit={saveArticle}>
          <div className="wide dash-list-head"><div><span className="eyebrow">{articleForm.id ? 'সম্পাদনা' : 'নতুন লেখা'}</span><h2>{articleForm.id ? 'সংবাদ / আর্টিকেল সম্পাদনা করুন' : 'নতুন সংবাদ বা আর্টিকেল লিখুন'}</h2></div>{articleForm.id && <button className="btn ghost sm" type="button" onClick={resetArticleForm}>বাতিল</button>}</div>
          <Field wide label="শিরোনাম"><input value={articleForm.title} onChange={e => setArticleForm({ ...articleForm, title: e.target.value })} placeholder="যেমন: ছাগলনাইয়া উপজেলার পুরস্কার বিতরণী অনুষ্ঠান সম্পন্ন" /></Field>
          <Field label="বিভাগ"><select value={articleForm.category} onChange={e => setArticleForm({ ...articleForm, category: e.target.value })}><option value="সংবাদ">সংবাদ</option><option value="গাইড">গাইড</option><option value="পরামর্শ">পরামর্শ</option><option value="পরিচিতি">পরিচিতি</option><option value="নোটিশ">নোটিশ</option></select></Field>
          <Field label="তারিখ"><input type="date" value={articleForm.date} onChange={e => setArticleForm({ ...articleForm, date: e.target.value })} /></Field>
          <Field wide label="সংক্ষিপ্ত বিবরণ"><textarea rows={2} value={articleForm.summary} onChange={e => setArticleForm({ ...articleForm, summary: e.target.value })} placeholder="তালিকায় দেখানো এক-দুই বাক্যের সারমর্ম" /></Field>
          <Field wide label="মূল লেখা" hint="প্রতিটি অনুচ্ছেদ আলাদা করতে একটি খালি লাইন দিন।"><textarea rows={8} value={articleForm.body} onChange={e => setArticleForm({ ...articleForm, body: e.target.value })} /></Field>
          {articleError && <p className="error wide" role="alert">{articleError}</p>}
          {articleNotice && <p className="notice wide" role="status">{articleNotice}</p>}
          <div className="wide"><button className="btn" disabled={articleBusy}>{articleBusy ? 'সংরক্ষণ হচ্ছে…' : articleForm.id ? 'লেখা আপডেট করুন' : 'লেখা প্রকাশ করুন'}</button></div>
        </form>
        <div className="dash-list-head"><h2>প্রকাশিত লেখা</h2><span className="dash-count">{content.articles.length} টি</span></div>
        {content.articles.map(a => (
          <article className="card pad stack dash-card" key={a.id}>
            <div className="row between gap"><h3>{a.title}</h3><span className="chip">{a.category || 'সংবাদ'}</span></div>
            <p className="muted">{a.date} · {a.summary}</p>
            <div className="row gap"><button className="btn sm" onClick={() => startEditArticle(a)}>সম্পাদনা</button><button className="btn ghost sm" disabled={articleBusy} onClick={() => removeArticle(a)}>মুছুন</button><a className="btn ghost sm" href={`#articles.${a.id}`}>পাতা দেখুন</a></div>
          </article>
        ))}
        {!content.articles.length && <div className="dash-empty"><span aria-hidden="true">📰</span><strong>এখনো কোনো লেখা নেই</strong><p>উপরের ফর্ম দিয়ে প্রথম সংবাদ লিখুন।</p></div>}
      </div>}

      {tab === 'exam' && <form className="card pad form dash-card" onSubmit={saveExam}>
        <Field label="Exam ID (optional)"><input value={exam.id} onChange={e => setExam({ ...exam, id: e.target.value })} /></Field>
        <Field label="পরীক্ষার নাম"><input required value={exam.title} onChange={e => setExam({ ...exam, title: e.target.value })} /></Field>
        <Field label="শুরুর শ্রেণি"><input type="number" min="3" max="12" value={exam.classMin} onChange={e => setExam({ ...exam, classMin: e.target.value })} /></Field>
        <Field label="শেষ শ্রেণি"><input type="number" min="3" max="12" value={exam.classMax} onChange={e => setExam({ ...exam, classMax: e.target.value })} /></Field>
        <Field label="ফি (৳)"><input type="number" min="0" value={exam.fee} onChange={e => setExam({ ...exam, fee: e.target.value })} /></Field>
        <Field label="মেরিট লিস্টে নির্বাচিত শিক্ষার্থী"><input type="number" min="1" max="500" required value={exam.meritListLimit} onChange={e => setExam({ ...exam, meritListLimit: e.target.value })} /></Field>
        <Field label="পরীক্ষার তারিখ"><input type="date" required value={exam.examDate} onChange={e => setExam({ ...exam, examDate: e.target.value })} /></Field>
        <Field label="আবেদনের শেষ দিন"><input type="date" required value={exam.regDeadline} onChange={e => setExam({ ...exam, regDeadline: e.target.value })} /></Field>
        <Field label="ফলাফল প্রকাশের সময়"><input type="datetime-local" value={exam.publishAt} onChange={e => setExam({ ...exam, publishAt: e.target.value })} /></Field>
        <Field label="সময়"><input type="time" value={exam.time} onChange={e => setExam({ ...exam, time: e.target.value })} /></Field>
        <Field wide label="প্রশ্ন JSON (অন্তত ১টি MCQ) — [{question, options, answer}]"><textarea rows={8} required value={exam.questions} onChange={e => setExam({ ...exam, questions: e.target.value })} /></Field>
        <button className="btn wide" disabled={busy}>পরীক্ষা প্রকাশ/সংরক্ষণ</button>
        {savedExamId && <p className="notice wide">পরীক্ষা সংরক্ষিত। Exam ID: <strong>{savedExamId}</strong> — মেরিট লিস্ট দেখতে এই ID ব্যবহার করুন।</p>}
      </form>}

      {tab === 'event' && <form className="card pad form dash-card" onSubmit={saveEvent}>
        <Field wide label="পরবর্তী উদ্যোগের শিরোনাম"><input required value={event.title} onChange={e => setEvent({ ...event, title: e.target.value })} /></Field>
        <Field wide label="বর্ণনা"><textarea required rows={4} value={event.description} onChange={e => setEvent({ ...event, description: e.target.value })} /></Field>
        <Field label="তারিখ"><input type="date" required value={event.date} onChange={e => setEvent({ ...event, date: e.target.value })} /></Field>
        <Field label="সময়"><input type="time" value={event.time} onChange={e => setEvent({ ...event, time: e.target.value })} /></Field>
        <Field wide label="স্থান"><input value={event.venue} onChange={e => setEvent({ ...event, venue: e.target.value })} /></Field>
        <button className="btn wide" disabled={busy}>Homepage hero update</button>
      </form>}

      {tab === 'settings' && <form className="card pad form dash-card" onSubmit={saveSettings}>
        <Field label="bKash receiving number"><input type="tel" value={settings.bkash} onChange={e => setSettings({ ...settings, bkash: e.target.value })} /></Field>
        <Field label="Nagad receiving number"><input type="tel" value={settings.nagad} onChange={e => setSettings({ ...settings, nagad: e.target.value })} /></Field>
        {settingsNotice && <p className="notice wide" role="status">{settingsNotice}</p>}
        <button className="btn wide" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'পেমেন্ট নম্বর সংরক্ষণ করুন'}</button>
      </form>}
    </div>
  </>;
}
