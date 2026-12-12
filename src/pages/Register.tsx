import { useState, type FormEvent } from 'react';
import { useApp, useData, go, statusOf } from '../lib/app';
import { Field, PageHead, Tabs, DocActions } from '../components/ui';
import { admitPng, resizeImage } from '../lib/files';
import { ORG } from '../config';
import { dataService, CENTERS, UPAZILAS, CATEGORIES, categoryOf, normalizeMobile, type Registration } from '../services/dataService';

export function AdmitCard({ reg }: { reg: Registration }) {
  const { t, l, num, date, time } = useApp();
  useData();
  const exam = dataService.exam(reg.examId);
  if (!exam) return null;
  const center = CENTERS.find((c) => c.id === reg.center);
  const upazila = UPAZILAS.find((u) => u.id === reg.upazila);
  const seat = dataService.seatFor(reg);
  const rows: [string, string][] = [
    [t('শিক্ষার্থীর নাম', 'Student'), t(reg.nameBn, reg.nameEn)],
    [t('প্রতিষ্ঠান', 'School / Madrasa'), reg.school],
    [t('শ্রেণি', 'Class'), `${num(reg.cls)} · ${l(categoryOf(reg.cls).name)}`],
    [t('উপজেলা', 'Upazila'), upazila ? l(upazila.name) : reg.upazila],
    [t('কেন্দ্র', 'Centre'), center ? l(center.name) : reg.center],
    [t('কক্ষ', 'Room'), seat ? seat.room : t('পরে জানানো হবে', 'To be announced')],
    [t('তারিখ ও সময়', 'Date and time'), `${date(exam.examDate)}, ${time(exam.time)} (${num(exam.durationMin)} ${t('মিনিট', 'min')})`],
    [t('ফি যাচাই', 'Payment'), reg.verified ? t('যাচাইকৃত', 'Verified') : t('যাচাই বাকি', 'Pending verification')],
  ];
  const doc = { title: l(exam.title), heading: t('প্রবেশপত্র', 'Admit Card'), roll: reg.roll, photo: reg.photo, rows, notesTitle: t('পরীক্ষার নির্দেশনা', 'Exam instructions'), notes: exam.rules.map(l) };
  return (
    <div className="doc-block">
      <div className="printable admit">
        <header><div><strong>Feni Youth Club (FYC)</strong><span>{doc.heading}</span></div><b className="roll">{reg.roll}</b></header>
        <div className="admit-body">
          <h3>{doc.title}</h3>
          <div className="admit-main">
            <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <div className="photo">{reg.photo ? <img src={reg.photo} alt={reg.nameEn} /> : <span>{t('ছবি', 'Photo')}</span>}</div>
          </div>
          <h4>{doc.notesTitle}</h4>
          <ul>{doc.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="sign">{t('পরীক্ষা নিয়ন্ত্রক', 'Controller of Examinations')}</p>
        </div>
      </div>
      <DocActions filename={`admit-${reg.roll}.png`} render={() => admitPng(doc)} />
    </div>
  );
}

function Finder() {
  const { t, l } = useApp();
  const data = useData();
  const [term, setTerm] = useState('');
  const [found, setFound] = useState<Registration[] | null>(null);
  const [pick, setPick] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = dataService.findRegistrations(term);
    setFound(res);
    setPick(res[0]?.roll ?? '');
  };
  const reg = data.registrations.find((r) => r.roll === pick);
  return (
    <div className="stack">
      <form className="card pad search no-print" onSubmit={submit}>
        <Field label={t('রোল নম্বর বা অভিভাবকের মোবাইল', 'Roll number or guardian mobile')} hint={t('নমুনা: FYC-1001 অথবা 01700000001', 'Sample: FYC-1001 or 01700000001')}>
          <input required value={term} onChange={(e) => setTerm(e.target.value)} placeholder="FYC-2026-1001" />
        </Field>
        <button className="btn">{t('খুঁজুন', 'Find')}</button>
      </form>
      {found && !found.length && <p className="empty">{t('কোনো নিবন্ধন পাওয়া যায়নি। রোল বা মোবাইল নম্বর মিলিয়ে দেখুন।', 'No registration found. Check the roll or mobile number.')}</p>}
      {found && found.length > 1 && (
        <div className="chips no-print">{found.map((r) => (
          <button key={r.roll} className={`chip btn-chip ${pick === r.roll ? 'on' : ''}`} onClick={() => setPick(r.roll)}>{r.roll} · {l(dataService.exam(r.examId)!.title)}</button>
        ))}</div>
      )}
      {found && reg && <AdmitCard reg={reg} />}
    </div>
  );
}

const blank = { nameBn: '', nameEn: '', cls: '', school: '', upazila: '', center: '', mobile: '', txn: '', photo: '' };

function Form({ examId }: { examId: string }) {
  const { t, l, num, date } = useApp();
  const open = useData().exams.filter((e) => statusOf(e) === 'open');
  const [selected, setSelected] = useState(examId);
  const [f, setF] = useState(blank);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Registration | null>(null);
  const exam = open.find((e) => e.id === selected);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  const classes = exam ? Array.from({ length: exam.classMax - exam.classMin + 1 }, (_, i) => exam.classMin + i) : [];
  // Own upazila's centres first.
  const centers = [...CENTERS].sort((a, b) => Number(b.upazila === f.upazila) - Number(a.upazila === f.upazila));

  const photo = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8e6) return setError(t('৮ MB এর কম একটি ছবি দিন।', 'Choose an image under 8 MB.'));
    try {
      const url = await resizeImage(file);
      setF((s) => ({ ...s, photo: url }));
      setError('');
    } catch {
      setError(t('ছবিটি পড়া যায়নি। JPG বা PNG দিন।', 'Could not read that photo. Use a JPG or PNG.'));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mobile = normalizeMobile(f.mobile);
    if (!exam) return setError(t('একটি পরীক্ষা বাছাই করুন।', 'Choose an exam.'));
    if (!/^01[3-9]\d{8}$/.test(mobile) && !/^0170000000\d$/.test(mobile)) return setError(t('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।', 'Enter a valid 11-digit mobile number.'));
    if (!classes.includes(Number(f.cls))) return setError(t('শ্রেণি বাছাই করুন।', 'Choose a class.'));
    if (!f.nameBn.trim() || !f.nameEn.trim() || !f.school.trim()) return setError(t('নাম ও প্রতিষ্ঠান পূরণ করুন।', 'Fill in the names and school.'));
    setError('');
    setDone(dataService.register({ ...f, nameBn: f.nameBn.trim(), nameEn: f.nameEn.trim(), school: f.school.trim(), txn: f.txn.trim(), mobile, cls: Number(f.cls), examId: exam.id }));
    window.scrollTo(0, 0);
  };

  if (done) return (
    <div className="stack">
      <div className="notice-ok no-print" role="status">
        <strong>{t('নিবন্ধন সম্পন্ন হয়েছে।', 'Registration received.')}</strong> {t('আপনার রোল', 'Your roll is')} <b>{done.roll}</b>. {t('রোলটি লিখে রাখুন। ফি যাচাই হলে প্রবেশপত্রে “যাচাইকৃত” দেখাবে।', 'Keep it safe. The card shows “Verified” once the fee is checked.')}
        {dataService.hasPersistError() && <p>{t('সতর্কতা: এই ব্রাউজার তথ্য সংরক্ষণ করতে পারছে না। এখনই প্রবেশপত্র ডাউনলোড করুন।', 'Warning: this browser could not save your data. Download the admit card now.')}</p>}
        <p><button className="btn ghost" onClick={() => { setDone(null); setF(blank); }}>{t('আরেকজনকে নিবন্ধন করুন', 'Register another student')}</button></p>
      </div>
      <AdmitCard reg={done} />
    </div>
  );

  return (
    <form className="card pad form" onSubmit={submit}>
      <Field wide label={t('পরীক্ষা / অলিম্পিয়াড', 'Exam / Olympiad')}>
        <select required value={exam ? selected : ''} onChange={(e) => { setSelected(e.target.value); setF((s) => ({ ...s, cls: '' })); }}>
          <option value="">{t('বাছাই করুন', 'Select')}</option>
          {open.map((e) => <option key={e.id} value={e.id}>{l(e.title)} (৳{num(e.fee)}, {date(e.examDate)})</option>)}
        </select>
      </Field>
      <Field label={t('নাম (বাংলায়)', 'Name in Bangla')}><input required value={f.nameBn} onChange={set('nameBn')} /></Field>
      <Field label={t('নাম (ইংরেজিতে)', 'Name in English')}><input required value={f.nameEn} onChange={set('nameEn')} autoComplete="name" /></Field>
      <Field label={t('শ্রেণি', 'Class')} hint={f.cls ? `${t('বিভাগ', 'Category')}: ${l(categoryOf(+f.cls).name)}` : exam ? '' : t('আগে পরীক্ষা বাছাই করুন', 'Choose an exam first')}>
        <select required value={f.cls} onChange={set('cls')} disabled={!exam}>
          <option value="">{t('বাছাই করুন', 'Select')}</option>
          {CATEGORIES.map((cat) => {
            const inCat = classes.filter((c) => c >= cat.min && c <= cat.max);
            return inCat.length ? <optgroup key={cat.id} label={l(cat.name)}>{inCat.map((c) => <option key={c} value={c}>{num(c)}</option>)}</optgroup> : null;
          })}
        </select>
      </Field>
      <Field label={t('স্কুল / মাদ্রাসা / কলেজ', 'School / Madrasa / College')}><input required value={f.school} onChange={set('school')} /></Field>
      <Field label={t('উপজেলা', 'Upazila')}>
        <select required value={f.upazila} onChange={(e) => setF((s) => ({ ...s, upazila: e.target.value, center: CENTERS.find((c) => c.upazila === e.target.value)?.id ?? '' }))}>
          <option value="">{t('বাছাই করুন', 'Select')}</option>
          {UPAZILAS.map((u) => <option key={u.id} value={u.id}>{l(u.name)}</option>)}
        </select>
      </Field>
      <Field label={t('পছন্দের পরীক্ষা কেন্দ্র', 'Preferred exam centre')}>
        <select required value={f.center} onChange={set('center')}>
          <option value="">{t('বাছাই করুন', 'Select')}</option>
          {centers.map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}
        </select>
      </Field>
      <Field label={t('অভিভাবকের মোবাইল', 'Guardian mobile')}><input required type="tel" inputMode="numeric" value={f.mobile} onChange={set('mobile')} placeholder="01XXXXXXXXX" /></Field>
      <Field label={t('পেমেন্ট ট্রানজেকশন আইডি', 'Payment transaction ID')} hint={`${t('বিকাশ/নগদ', 'bKash/Nagad')}: ${ORG.paymentNumber || t('নম্বর শীঘ্রই যোগ হবে', 'number to be added')}${exam ? ` · ৳${num(exam.fee)}` : ''}`}>
        <input required value={f.txn} onChange={set('txn')} />
      </Field>
      <Field wide label={t('শিক্ষার্থীর ছবি (ঐচ্ছিক)', 'Student photo (optional)')}>
        <div className="row gap">
          <div className="photo sm">{f.photo ? <img src={f.photo} alt="" /> : <span>{t('ছবি', 'Photo')}</span>}</div>
          <input type="file" accept="image/*" onChange={(e) => photo(e.target.files?.[0])} />
        </div>
      </Field>
      {error && <p className="error wide" role="alert">{error}</p>}
      <div className="wide"><button className="btn lg">{t('নিবন্ধন জমা দিন', 'Submit registration')}</button></div>
    </form>
  );
}

export default function Register({ param }: { param: string }) {
  const { t } = useApp();
  const tab = param === 'find' ? 'find' : 'form';
  return (
    <>
      <PageHead title={t('নিবন্ধন ও প্রবেশপত্র', 'Register & Admit Card')} sub={t('ফর্ম পূরণ করলেই রোল নম্বর ও প্রবেশপত্র পাবেন।', 'Submit the form to get your roll number and admit card.')} />
      <div className="wrap section narrow">
        <div className="no-print"><Tabs value={tab} onChange={(v) => go(v === 'find' ? 'register.find' : 'register')} items={[['form', t('নতুন নিবন্ধন', 'New registration')], ['find', t('প্রবেশপত্র খুঁজুন', 'Find / Re-download Admit Card')]]} /></div>
        {tab === 'find' ? <Finder /> : <Form key={param} examId={param} />}
      </div>
    </>
  );
}
