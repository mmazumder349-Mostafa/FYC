import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, query, where, limit, doc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Field, PageHead } from '../components/ui';
import { useRegistrationOpen } from '../lib/registration';
import { useData } from '../lib/app';
import { useContent } from '../lib/content';
import { UPAZILAS, type Exam } from '../services/dataService';
import { checkApplicationStatus, getMyApplications, submitApplication, type Application } from '../lib/applications';

const cleanMobile = (v: string) => v.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/\D/g, '').replace(/^88/, '');
const bn = (v: number | string) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);
const examLabel = (e: Exam) => (typeof e.title === 'string' ? e.title : e.title?.bn || e.title?.en || 'পরীক্ষা');
const loginId = (mobile: string) => `${cleanMobile(mobile)}@students.fyc.invalid`;
const fmtDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return isNaN(+d) ? iso : d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });
};

function authMessage(error: any): string {
  const code = String(error?.code || '');
  if (['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password', 'auth/invalid-email'].includes(code)) return 'মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।';
  if (code === 'auth/email-already-in-use') return 'এই মোবাইল নম্বরে একটি অ্যাকাউন্ট আছে। “লগইন” ট্যাব থেকে প্রবেশ করুন।';
  if (code === 'auth/weak-password') return 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।';
  if (code === 'auth/too-many-requests') return 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
  if (code === 'auth/network-request-failed') return 'ইন্টারনেট সংযোগ পাওয়া যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।';
  return error?.message || 'অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।';
}

type Mode = 'apply' | 'login' | 'status';
const STATUS_LABEL: Record<string, string> = { pending: 'যাচাই চলছে', approved: 'অনুমোদিত', rejected: 'প্রত্যাখ্যাত' };
const STATUS_TONE: Record<string, string> = { pending: 'pill-upcoming', approved: 'pill-open', rejected: 'pill-closed' };
const STATUS_NEXT: Record<string, string> = {
  pending: 'অ্যাডমিন আপনার পেমেন্টের তথ্য যাচাই করছেন। অনুমোদন হলে অবস্থা এখানে বদলে যাবে।',
  approved: 'অভিনন্দন! আপনার আবেদন অনুমোদিত হয়েছে। পরীক্ষার তারিখ ও কেন্দ্রের তথ্য অনুযায়ী নির্ধারিত সময়ে উপস্থিত হন।',
  rejected: 'দুঃখিত, আপনার পেমেন্টের তথ্য যাচাই করে আবেদনটি গ্রহণ করা হয়নি। সহায়তার জন্য FYC-এর WhatsApp নম্বরে যোগাযোগ করুন।',
};

const EMPTY_FORM = { examId: '', name: '', currentClass: '', school: '', upazila: '', mobile: '', password: '', confirm: '', provider: 'bkash', payerName: '', senderMobile: '', transactionId: '' };

export default function Apply() {
  const data = useData();
  const content = useContent();
  const regOpen = useRegistrationOpen();
  const exams = useMemo(() => data.exams.filter((e) => e.active !== false), [data.exams]);

  const [user, setUser] = useState<any>(null);
  const [mode, setMode] = useState<Mode>('apply');
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<Application | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fsSettings, setFsSettings] = useState({ bkash: '', nagad: '' });

  const [loginMobile, setLoginMobile] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [statusRoll, setStatusRoll] = useState('');
  const [statusMobile, setStatusMobile] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusResult, setStatusResult] = useState<Application | null>(null);

  const [myApps, setMyApps] = useState<Application[]>([]);
  const [myPayments, setMyPayments] = useState<any[]>([]);
  const [tick, setTick] = useState(0);

  const settings = {
    bkash: content.paymentSettings.bkash || fsSettings.bkash,
    nagad: content.paymentSettings.nagad || fsSettings.nagad,
  };

  useEffect(() => {
    if (!db) return;
    const stopSettings = onSnapshot(doc(db, 'settings', 'payments'), (snap) => { if (snap.exists()) setFsSettings({ bkash: snap.data().bkash || '', nagad: snap.data().nagad || '' }); }, () => {});
    const stopAuth = auth ? onAuthStateChanged(auth, setUser) : () => {};
    return () => { stopSettings(); stopAuth(); };
  }, []);

  useEffect(() => {
    if (!db || !user) { setMyPayments([]); return; }
    return onSnapshot(query(collection(db, 'paymentRequests'), where('uid', '==', user.uid), limit(20)), (snap) => setMyPayments(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {});
  }, [user]);

  const accountMobile = cleanMobile(String(user?.email || '').split('@')[0] || '');
  useEffect(() => {
    if (!user || !/^01[3-9]\d{8}$/.test(accountMobile)) { setMyApps([]); return; }
    let live = true;
    getMyApplications(accountMobile).then((rows) => { if (live) setMyApps(rows); });
    return () => { live = false; };
  }, [user, accountMobile, tick]);

  const selectedExam = exams.find((e) => e.id === form.examId) || null;
  const eligibleExams = useMemo(() => {
    const cls = Number(form.currentClass);
    if (!cls) return exams;
    return exams.filter((e) => cls >= e.classMin && cls <= e.classMax);
  }, [exams, form.currentClass]);

  const update = (key: string, value: string) => {
    setForm((s) => ({ ...s, [key]: value }));
    setErrs((s) => { if (!s[key]) return s; const next = { ...s }; delete next[key]; return next; });
    setError('');
  };

  const validateStep1 = () => {
    const e: Record<string, string> = {};
    if (!form.examId) e.examId = 'আগে পরীক্ষা বাছুন।';
    else if (!eligibleExams.some((x) => x.id === form.examId)) e.examId = 'আপনার শ্রেণির জন্য উপযুক্ত পরীক্ষা বাছুন।';
    if (!form.name.trim()) e.name = 'শিক্ষার্থীর পূর্ণ নাম লিখুন।';
    else if (form.name.trim().length < 2) e.name = 'নামটি খুব ছোট মনে হচ্ছে।';
    const cls = Number(form.currentClass);
    if (!cls) e.currentClass = 'শ্রেণি বাছুন।';
    else if (selectedExam && (cls < selectedExam.classMin || cls > selectedExam.classMax)) e.currentClass = `এই পরীক্ষায় ${bn(selectedExam.classMin)}–${bn(selectedExam.classMax)} শ্রেণির শিক্ষার্থীরা অংশ নিতে পারবে।`;
    if (!form.school.trim()) e.school = 'বিদ্যালয়ের নাম লিখুন।';
    if (!form.upazila) e.upazila = 'উপজেলা বাছুন।';
    if (!/^01[3-9]\d{8}$/.test(cleanMobile(form.mobile))) e.mobile = 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।';
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: Record<string, string> = {};
    if (form.password.length < 8) e.password = 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।';
    if (form.password !== form.confirm) e.confirm = 'দুটি পাসওয়ার্ড মিলছে না। আবার লিখুন।';
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    const e: Record<string, string> = {};
    if (!form.payerName.trim()) e.payerName = 'যিনি টাকা পাঠিয়েছেন তাঁর নাম লিখুন।';
    if (!/^01[3-9]\d{8}$/.test(cleanMobile(form.senderMobile))) e.senderMobile = 'যে নম্বর থেকে টাকা পাঠানো হয়েছে সেটি সঠিকভাবে লিখুন।';
    if (form.transactionId.trim().length < 4) e.transactionId = 'Transaction ID (যেমন TrxID) লিখুন।';
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const runStatusCheck = async (rollValue: string, mobileValue: string) => {
    setStatusBusy(true); setStatusError(''); setStatusResult(null);
    try {
      if (!rollValue.trim()) throw new Error('রোল নম্বর লিখুন।');
      if (!/^01[3-9]\d{8}$/.test(cleanMobile(mobileValue))) throw new Error('আবেদনের সময় দেওয়া মোবাইল নম্বরটি লিখুন।');
      setStatusResult(await checkApplicationStatus(rollValue, cleanMobile(mobileValue)));
    } catch (err: any) { setStatusError(err?.message || 'আবেদনের তথ্য পাওয়া যায়নি।'); }
    finally { setStatusBusy(false); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (step === 1) {
      if (!regOpen) { setError('রেজিস্ট্রেশন এখন বন্ধ আছে। অ্যাডমিন চালু করলে আবার চেষ্টা করুন।'); return; }
      if (!validateStep1()) return;
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (step === 2) {
      if (!validateStep2()) return;
      if (!auth) { setError('Firebase Authentication সেটআপ করা হয়নি।'); return; }
      setBusy(true);
      try {
        if (!auth.currentUser || cleanMobile(String(auth.currentUser.email || '').split('@')[0]) !== cleanMobile(form.mobile)) {
          await createUserWithEmailAndPassword(auth, loginId(form.mobile), form.password);
        }
        setStep(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err: any) { setError(authMessage(err)); }
      finally { setBusy(false); }
      return;
    }
    if (!validateStep3()) return;
    if (!regOpen) { setError('রেজিস্ট্রেশন এখন বন্ধ আছে। অ্যাডমিন চালু করলে আবার চেষ্টা করুন।'); return; }
    setBusy(true);
    try {
      const application = await submitApplication({
        examId: form.examId, name: form.name.trim(), cls: Number(form.currentClass), school: form.school.trim(),
        upazila: form.upazila, mobile: cleanMobile(form.mobile), provider: form.provider,
        payerName: form.payerName.trim(), senderMobile: cleanMobile(form.senderMobile), transactionId: form.transactionId.trim(),
      });
      setSuccess(application);
      setStatusRoll(application.roll);
      setStatusMobile(cleanMobile(form.mobile));
      setTick((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) { setError(err?.message || 'আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।'); }
    finally { setBusy(false); }
  };

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!/^01[3-9]\d{8}$/.test(cleanMobile(loginMobile))) { setLoginError('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।'); return; }
    if (!loginPassword) { setLoginError('পাসওয়ার্ড লিখুন।'); return; }
    if (!auth) { setLoginError('Firebase Authentication সেটআপ করা হয়নি।'); return; }
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, loginId(loginMobile), loginPassword);
      setLoginPassword('');
    } catch (err: any) { setLoginError(authMessage(err)); }
    finally { setBusy(false); }
  };

  const logout = async () => {
    try { if (auth) await signOut(auth); } catch { /* already signed out */ }
    setMode('apply'); setStep(1); setSuccess(null); setLoginPassword('');
  };

  const startNewApplication = () => {
    setSuccess(null); setMode('apply'); setStep(1); setErrs({}); setError('');
    setForm((s) => ({ ...EMPTY_FORM, provider: s.provider }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const switchMode = (next: Mode) => {
    setMode(next); setError(''); setErrs({}); setLoginError(''); setStatusError('');
    if (next === 'apply') setStep(1);
  };

  const serverRows = myApps.map((a) => ({ id: a.id, roll: a.roll, title: a.examTitle, fee: a.fee, status: a.status, date: a.createdAt, provider: '' }));
  const legacyRows = myPayments
    .map((p) => ({ id: String(p.id), roll: String(p.roll || ''), title: String(p.examTitle || p.examId || 'পরীক্ষা'), fee: Number(p.fee) || 0, status: String(p.status || 'pending'), date: String(p.createdAt || ''), provider: String(p.provider || '') }))
    .filter((l) => !serverRows.some((s) => s.roll && s.roll === l.roll));
  const rows = [...serverRows, ...legacyRows];
  const approvedCount = rows.filter((r) => r.status === 'approved').length;
  const pendingCount = rows.filter((r) => r.status === 'pending').length;
  const rejectedCount = rows.filter((r) => r.status === 'rejected').length;
  const pct = (n: number) => (rows.length ? Math.round((n / rows.length) * 100) : 0);

  const steps = [
    { n: 1, title: 'শিক্ষার্থীর তথ্য', hint: 'পরীক্ষা, নাম, শ্রেণি ও মোবাইল' },
    { n: 2, title: 'লগইন অ্যাকাউন্ট', hint: 'পরে অবস্থা দেখতে পাসওয়ার্ড' },
    { n: 3, title: 'পেমেন্টের তথ্য', hint: 'Transaction ID জমা দিন' },
  ];

  return <>
    <PageHead title="শিক্ষার্থী রেজিস্ট্রেশন" sub="তিনটি সহজ ধাপে পরীক্ষার আবেদন করুন, পেমেন্টের তথ্য দিন এবং নিজের আবেদনের অবস্থা দেখুন।" />
    <div className="wrap section narrow reg-page">

      {success ? (
        <div className="card pad apply-success reg-success">
          <div className="success-ring" aria-hidden="true">✓</div>
          <span className="pill pill-open">আবেদন সফলভাবে জমা হয়েছে</span>
          <h2>অভিনন্দন, {success.name}!</h2>
          <p className="muted">আপনার আবেদনটি গ্রহণ করা হয়েছে। নিচের রোল নম্বরটি অবশ্যই সংরক্ষণ করুন।</p>
          <div className="roll-badge">
            <small>আপনার রোল নম্বর</small>
            <strong>{success.roll}</strong>
          </div>
          <div className="reg-success-meta">
            <div><small>পরীক্ষা</small><strong>{success.examTitle}</strong></div>
            <div><small>ফি</small><strong>৳{bn(success.fee)}</strong></div>
            <div><small>অবস্থা</small><strong><span className="pill pill-upcoming">যাচাই চলছে</span></strong></div>
          </div>
          <ol className="next-steps">
            <li className="done"><b>১</b><span>আবেদন ও পেমেন্টের তথ্য জমা হয়েছে</span></li>
            <li><b>২</b><span>অ্যাডমিন Transaction ID যাচাই করবেন</span></li>
            <li><b>৩</b><span>অনুমোদনের পর পরীক্ষা ও কেন্দ্রের তথ্য পাওয়া যাবে</span></li>
          </ol>
          <div className="success-actions">
            <button className="btn" onClick={() => { setMode('status'); setSuccess(null); setStatusResult(success); setStatusRoll(success.roll); setStatusMobile(cleanMobile(form.mobile)); }}>আবেদনের অবস্থা দেখুন</button>
            <button className="btn ghost" onClick={() => { setMode('apply'); setSuccess(null); setStep(3); }}>পেমেন্ট তথ্য বদলান</button>
            <button className="btn ghost" onClick={startNewApplication}>নতুন আবেদন</button>
          </div>
        </div>
      ) : (
        <>
          <div className="seg-tabs" role="tablist" aria-label="রেজিস্ট্রেশন অপশন">
            <button role="tab" aria-selected={mode === 'apply'} className={mode === 'apply' ? 'on' : ''} onClick={() => switchMode('apply')}>📝 নতুন আবেদন</button>
            <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>🔑 লগইন</button>
            <button role="tab" aria-selected={mode === 'status'} className={mode === 'status' ? 'on' : ''} onClick={() => switchMode('status')}>🔎 অবস্থা দেখুন</button>
          </div>

          {mode === 'apply' && (
            <div className="card pad stack reg-card">
              <div className="reg-stepper" aria-label="ধাপ">
                {steps.map((s) => (
                  <div key={s.n} className={`reg-step ${step === s.n ? 'active' : ''} ${step > s.n ? 'done' : ''}`}>
                    <b>{step > s.n ? '✓' : bn(s.n)}</b>
                    <div><strong>{s.title}</strong><small>{s.hint}</small></div>
                  </div>
                ))}
              </div>

              {!regOpen && (
                <div className="notice-warn reg-closed" role="status">
                  <strong>🔒 রেজিস্ট্রেশন এখন বন্ধ আছে</strong>
                  <p className="muted">অ্যাডমিন রেজিস্ট্রেশন চালু করলে আপনি এই ফর্ম দিয়ে আবেদন করতে পারবেন। আগে থেকে আবেদন থাকলে “অবস্থা দেখুন” ট্যাবে রোল নম্বর দিয়ে দেখুন।</p>
                </div>
              )}

              {!content.loaded && !exams.length && <p className="loading-line">পরীক্ষার তালিকা লোড হচ্ছে…</p>}
              {content.loaded && !exams.length && (
                <div className="notice-warn"><strong>এখনো কোনো পরীক্ষা প্রকাশ করা হয়নি।</strong><p className="muted">পরীক্ষা যোগ হলে এখানে তালিকা দেখা যাবে।</p></div>
              )}

              <form className="form reg-form" onSubmit={submit} noValidate>
                {step === 1 && <>
                  <Field wide label="কোন পরীক্ষায় অংশ নিতে চান?" error={errs.examId} hint={selectedExam ? `শ্রেণি ${bn(selectedExam.classMin)}–${bn(selectedExam.classMax)} · ফি ৳${bn(selectedExam.fee)} · নিবন্ধনের শেষ দিন ${fmtDate(selectedExam.regDeadline)}` : undefined}>
                    <select value={form.examId} onChange={(e) => update('examId', e.target.value)} aria-invalid={Boolean(errs.examId)} disabled={!exams.length}>
                      <option value="">পরীক্ষা বাছুন</option>
                      {eligibleExams.map((x) => <option key={x.id} value={x.id}>{examLabel(x)} · ৳{x.fee}</option>)}
                    </select>
                  </Field>
                  {!!form.currentClass && !eligibleExams.length && !!exams.length && <p className="wide notice-warn">এই শ্রেণির জন্য এখন কোনো পরীক্ষা খোলা নেই। অন্য শ্রেণি বেছে দেখুন।</p>}
                  <Field label="শিক্ষার্থীর পূর্ণ নাম" error={errs.name}>
                    <input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="যেমন: মোঃ সাকিব হাসান" autoComplete="name" aria-invalid={Boolean(errs.name)} />
                  </Field>
                  <Field label="বর্তমান শ্রেণি" error={errs.currentClass}>
                    <select value={form.currentClass} onChange={(e) => update('currentClass', e.target.value)} aria-invalid={Boolean(errs.currentClass)}>
                      <option value="">শ্রেণি বাছুন</option>
                      {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c) => <option key={c} value={c}>{bn(c)}ম শ্রেণি</option>)}
                    </select>
                  </Field>
                  <Field wide label="বিদ্যালয়ের নাম" error={errs.school}>
                    <input value={form.school} onChange={(e) => update('school', e.target.value)} placeholder="যেমন: ছাগলনাইয়া সরকারি উচ্চ বিদ্যালয়" aria-invalid={Boolean(errs.school)} />
                  </Field>
                  <Field label="উপজেলা" error={errs.upazila}>
                    <select value={form.upazila} onChange={(e) => update('upazila', e.target.value)} aria-invalid={Boolean(errs.upazila)}>
                      <option value="">উপজেলা বাছুন</option>
                      {UPAZILAS.map((u) => <option key={u.id} value={u.name.bn}>{u.name.bn}</option>)}
                    </select>
                  </Field>
                  <Field label="মোবাইল নম্বর" error={errs.mobile} hint="এই নম্বরটিই আপনার লগইন আইডি ও অবস্থা দেখার চাবি।">
                    <input inputMode="numeric" value={form.mobile} onChange={(e) => update('mobile', e.target.value)} placeholder="01XXXXXXXXX" autoComplete="tel" aria-invalid={Boolean(errs.mobile)} />
                  </Field>
                </>}

                {step === 2 && <>
                  <div className="wide reg-id-box">
                    <span>আপনার লগইন আইডি</span>
                    <strong>{cleanMobile(form.mobile)}</strong>
                    <small>পরে “লগইন” ট্যাবে এই মোবাইল নম্বর ও নিচের পাসওয়ার্ড দিয়ে প্রবেশ করবেন।</small>
                  </div>
                  <Field label="পাসওয়ার্ড" error={errs.password} hint="কমপক্ষে ৮ অক্ষর। কারও সঙ্গে শেয়ার করবেন না।">
                    <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errs.password)} />
                  </Field>
                  <Field label="পাসওয়ার্ড আবার লিখুন" error={errs.confirm}>
                    <input type="password" value={form.confirm} onChange={(e) => update('confirm', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errs.confirm)} />
                  </Field>
                  <p className="wide muted reg-note">অ্যাকাউন্ট থাকলে আগে “লগইন” ট্যাব দিয়ে প্রবেশ করুন। নতুন অ্যাকাউন্ট এখানেই তৈরি হবে।</p>
                </>}

                {step === 3 && <>
                  <div className="wide reg-fee-box">
                    <div><small>পরীক্ষা</small><strong>{selectedExam ? examLabel(selectedExam) : 'পরীক্ষা'}</strong></div>
                    <div><small>পরিশোধযোগ্য ফি</small><strong>৳{bn(selectedExam?.fee ?? 0)}</strong></div>
                  </div>
                  <Field label="পেমেন্ট মাধ্যম">
                    <select value={form.provider} onChange={(e) => update('provider', e.target.value)}>
                      <option value="bkash">বিকাশ (bKash)</option>
                      <option value="nagad">নগদ (Nagad)</option>
                    </select>
                  </Field>
                  <Field label={`যে নম্বরে ৳${bn(selectedExam?.fee ?? 0)} পাঠাবেন`}>
                    <input readOnly value={settings[form.provider as 'bkash' | 'nagad'] || 'অ্যাডমিন এখনো নম্বর যোগ করেননি'} />
                  </Field>
                  {!settings[form.provider as 'bkash' | 'nagad'] && (
                    <p className="wide notice-warn reg-pay-note">পেমেন্ট নম্বর এখনো যোগ করা হয়নি। নম্বরের জন্য FYC-এর WhatsApp নম্বরে (01328791850) যোগাযোগ করুন অথবা অ্যাডমিন নম্বর যোগ করা পর্যন্ত অপেক্ষা করুন। ততক্ষণ আপনি আবেদনের তথ্য জমা রাখতে পারেন।</p>
                  )}
                  <Field label="যিনি টাকা পাঠিয়েছেন তাঁর নাম" error={errs.payerName}>
                    <input value={form.payerName} onChange={(e) => update('payerName', e.target.value)} placeholder="যেমন: মোঃ রহিম উদ্দিন" aria-invalid={Boolean(errs.payerName)} />
                  </Field>
                  <Field label="যে নম্বর থেকে টাকা পাঠিয়েছেন" error={errs.senderMobile}>
                    <input inputMode="numeric" value={form.senderMobile} onChange={(e) => update('senderMobile', e.target.value)} placeholder="01XXXXXXXXX" aria-invalid={Boolean(errs.senderMobile)} />
                  </Field>
                  <Field wide label="Transaction ID" error={errs.transactionId} hint="বিকাশ/নগদের মেসেজে পাওয়া TrxID লিখুন।">
                    <input value={form.transactionId} onChange={(e) => update('transactionId', e.target.value)} placeholder="যেমন: 9F7A2B1C" aria-invalid={Boolean(errs.transactionId)} />
                  </Field>
                  <p className="wide muted reg-note">অ্যাডমিন আপনার Transaction ID যাচাই করে আবেদন অনুমোদন করবেন। অনুমোদনের আগে পরীক্ষা কেন্দ্রে আসার দরকার নেই।</p>
                </>}

                {error && <p className="error wide" role="alert">{error}</p>}

                <div className="wide reg-actions">
                  {step > 1 && <button className="btn ghost" type="button" onClick={() => { setStep(step - 1); setErrs({}); setError(''); }}>← পেছনে</button>}
                  <button className="btn lg" type="submit" disabled={busy || (mode === 'apply' && !regOpen)}>
                    {busy ? 'অপেক্ষা করুন…' : step === 3 ? 'আবেদন জমা দিন ✓' : 'পরের ধাপ →'}
                  </button>
                </div>
                {step === 1 && <p className="wide muted reg-note">ইতিমধ্যে অ্যাকাউন্ট আছে? উপরের “লগইন” ট্যাব বেছে নিন।</p>}
              </form>
            </div>
          )}

          {mode === 'login' && (
            <div className="card pad stack reg-card">
              {user ? (
                <div className="reg-signed-in">
                  <div className="success-ring small" aria-hidden="true">✓</div>
                  <h2>আপনি লগইন করেছেন</h2>
                  <p className="muted">আপনার আবেদন ও পেমেন্টের অবস্থা নিচের ড্যাশবোর্ডে দেখা যাচ্ছে।</p>
                  <div className="row gap">
                    <button className="btn ghost" onClick={logout}>লগআউট</button>
                    <button className="btn" onClick={startNewApplication}>নতুন আবেদন করুন</button>
                  </div>
                </div>
              ) : (
                <form className="form reg-form" onSubmit={login} noValidate>
                  <div className="wide reg-id-box">
                    <span>শিক্ষার্থী লগইন</span>
                    <strong>মোবাইল নম্বর ও পাসওয়ার্ড দিন</strong>
                    <small>আবেদনের সময় দেওয়া মোবাইল নম্বরটিই আপনার লগইন আইডি।</small>
                  </div>
                  <Field wide label="মোবাইল নম্বর">
                    <input inputMode="numeric" value={loginMobile} onChange={(e) => setLoginMobile(e.target.value)} placeholder="01XXXXXXXXX" autoComplete="username" />
                  </Field>
                  <Field wide label="পাসওয়ার্ড">
                    <input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} autoComplete="current-password" />
                  </Field>
                  {loginError && <p className="error wide" role="alert">{loginError}</p>}
                  <div className="wide reg-actions">
                    <button className="btn lg" type="submit" disabled={busy}>{busy ? 'অপেক্ষা করুন…' : 'লগইন করুন'}</button>
                  </div>
                  <p className="wide muted reg-note">পাসওয়ার্ড ভুলে গেছেন? FYC-এর WhatsApp নম্বরে (01328791850) যোগাযোগ করুন।</p>
                </form>
              )}
            </div>
          )}

          {mode === 'status' && (
            <div className="card pad stack reg-card">
              <div className="reg-id-box full">
                <span>আবেদনের অবস্থা</span>
                <strong>রোল নম্বর ও মোবাইল নম্বর দিয়ে দেখুন</strong>
                <small>আবেদন সফল হলে যে রোল নম্বর ও মোবাইল নম্বর দিয়েছেন সেগুলোই দিন।</small>
              </div>
              <form className="form reg-form" onSubmit={(e) => { e.preventDefault(); void runStatusCheck(statusRoll, statusMobile); }} noValidate>
                <Field wide label="রোল নম্বর">
                  <input value={statusRoll} onChange={(e) => setStatusRoll(e.target.value)} placeholder="FYC-2026-1001" autoCapitalize="characters" />
                </Field>
                <Field wide label="মোবাইল নম্বর">
                  <input inputMode="numeric" value={statusMobile} onChange={(e) => setStatusMobile(e.target.value)} placeholder="01XXXXXXXXX" />
                </Field>
                {statusError && <p className="error wide" role="alert">{statusError}</p>}
                <div className="wide reg-actions">
                  <button className="btn lg" type="submit" disabled={statusBusy}>{statusBusy ? 'খোঁজা হচ্ছে…' : 'অবস্থা দেখুন 🔎'}</button>
                </div>
              </form>
              {statusResult && (
                <article className="status-card">
                  <div className="row between gap">
                    <div><strong>{statusResult.name}</strong><small className="muted"> রোল: {statusResult.roll}</small></div>
                    <span className={`pill ${STATUS_TONE[statusResult.status] || 'pill-upcoming'}`}>{STATUS_LABEL[statusResult.status] || statusResult.status}</span>
                  </div>
                  <dl className="status-meta">
                    <div><dt>পরীক্ষা</dt><dd>{statusResult.examTitle}</dd></div>
                    <div><dt>শ্রেণি</dt><dd>{bn(statusResult.cls)}ম</dd></div>
                    <div><dt>ফি</dt><dd>৳{bn(statusResult.fee)}</dd></div>
                    <div><dt>আবেদনের তারিখ</dt><dd>{fmtDate(statusResult.createdAt)}</dd></div>
                  </dl>
                  <p className={`status-next status-${statusResult.status}`}>{STATUS_NEXT[statusResult.status]}</p>
                </article>
              )}
            </div>
          )}
        </>
      )}

      {user && (
        <section className="card pad stack student-dash dash-card reg-dashboard">
          <div className="row between dash-list-head">
            <div><span className="eyebrow">আমার ড্যাশবোর্ড</span><h3>আমার আবেদন ও অবস্থা</h3>{accountMobile && <p className="muted">লগইন: {accountMobile}</p>}</div>
            <div className="row gap">
              <button className="btn sm" onClick={startNewApplication}>নতুন আবেদন</button>
              <button className="btn ghost sm" onClick={logout}>লগআউট</button>
            </div>
          </div>
          <div className="dash-stats student-stats">
            <div className="dash-stat"><span className="stat-icon" aria-hidden="true">📄</span><b>{bn(rows.length)}</b><small>মোট আবেদন</small></div>
            <div className="dash-stat"><span className="stat-icon" aria-hidden="true">✅</span><b className="ok">{bn(approvedCount)}</b><small>অনুমোদিত</small></div>
            <div className="dash-stat"><span className="stat-icon" aria-hidden="true">⏳</span><b className="off">{bn(pendingCount)}</b><small>যাচাই চলছে</small></div>
          </div>
          {rows.length > 0 && (
            <div className="status-summary">
              <div className="status-bar" role="img" aria-label={`অনুমোদিত ${pct(approvedCount)}%, যাচাই চলছে ${pct(pendingCount)}%, প্রত্যাখ্যাত ${pct(rejectedCount)}%`}>
                <i className="seg-ok" style={{ width: `${pct(approvedCount)}%` }} /><i className="seg-wait" style={{ width: `${pct(pendingCount)}%` }} /><i className="seg-off" style={{ width: `${pct(rejectedCount)}%` }} />
              </div>
              <div className="status-legend"><span><i className="seg-ok" />অনুমোদিত {bn(approvedCount)}</span><span><i className="seg-wait" />যাচাই চলছে {bn(pendingCount)}</span><span><i className="seg-off" />প্রত্যাখ্যাত {bn(rejectedCount)}</span></div>
            </div>
          )}
          <div className="student-list">
            {rows.map((r) => (
              <article key={r.id} className="student-row">
                <div className="student-row-main"><strong>{r.roll}</strong><small>{r.title} · ৳{bn(r.fee)}{r.provider ? ` · ${r.provider}` : ''}</small></div>
                <span className={`pill ${STATUS_TONE[r.status] || 'pill-upcoming'}`}>{STATUS_LABEL[r.status] || r.status}</span>
              </article>
            ))}
          </div>
          {!rows.length && <div className="dash-empty"><span aria-hidden="true">📄</span><strong>এখনো কোনো আবেদন নেই</strong><p>আপনার প্রথম আবেদন করলে এখানে অবস্থা দেখা যাবে।</p></div>}
        </section>
      )}

      <p className="muted reg-help">সহায়তা দরকার? WhatsApp: <a href="https://wa.me/8801328791850" target="_blank" rel="noreferrer">+880 1328-791850</a> · ইমেইল: <a href="mailto:official.fyc2021@gmail.com">official.fyc2021@gmail.com</a></p>
    </div>
  </>;
}
