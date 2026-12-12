import { useEffect, useState, type FormEvent } from 'react';
import { useApp, useData, today } from '../lib/app';
import { DocActions, Field, PageHead, Tabs } from '../components/ui';
import { certificatePng } from '../lib/files';
import { dataService, normalizeRoll, UPAZILAS, type Result } from '../services/dataService';

function ResultView({ r }: { r: Result }) {
  const { t, l, num, date } = useApp();
  const upazila = UPAZILAS.find((u) => u.id === r.reg.upazila);
  const heading = r.merit ? t('মেধা সনদ', 'Certificate of Merit') : t('অংশগ্রহণ সনদ', 'Certificate of Participation');
  const doc = {
    heading,
    intro: t('এই মর্মে প্রত্যয়ন করা যাচ্ছে যে', 'This is to certify that'),
    name: t(r.reg.nameBn, r.reg.nameEn),
    body: [
      `${r.reg.school}, ${t('শ্রেণি', 'Class')} ${num(r.reg.cls)}`,
      r.merit
        ? t(`${l(r.exam.title)}-এ ${num(r.percent)}% নম্বর পেয়ে কৃতিত্ব অর্জন করেছে।`, `achieved ${r.percent}% in the ${l(r.exam.title)}.`)
        : t(`${l(r.exam.title)}-এ সফলভাবে অংশগ্রহণ করেছে।`, `took part in the ${l(r.exam.title)}.`),
      t(`জেলা মেধাক্রম ${num(r.districtRank)} (নিজ শ্রেণি বিভাগে)`, `District rank ${r.districtRank} in class category`),
    ],
    code: r.code,
    codeLabel: t('যাচাই কোড', 'Verification code'),
    date: date(r.exam.examDate),
  };
  return (
    <div className="stack">
      <div className="card pad no-print">
        <h2>{t(r.reg.nameBn, r.reg.nameEn)}</h2>
        <p className="muted">{r.reg.roll} · {l(r.exam.title)}</p>
        <div className="stats">
          <div><b>{num(r.reg.marks!)}<small>/{num(r.exam.totalMarks)}</small></b><span>{t('প্রাপ্ত নম্বর', 'Marks')}</span></div>
          <div><b>{num(r.districtRank)}</b><span>{t(`জেলা মেধাক্রম (${num(r.participants)} জনে)`, `District rank of ${r.participants}`)}</span></div>
          <div><b>{num(r.upazilaRank)}</b><span>{t('উপজেলা মেধাক্রম', 'Upazila rank')} · {upazila && l(upazila.name)}</span></div>
          <div><b>{r.merit ? t('মেধা', 'Merit') : t('অংশগ্রহণ', 'Participant')}</b><span>{t('অবস্থান', 'Status')}</span></div>
        </div>
      </div>
      <div className="doc-block">
        <div className="printable certificate">
          <strong className="org">Feni Youth Club</strong>
          <h3>{doc.heading}</h3>
          <p>{doc.intro}</p>
          <div className="cert-name">{doc.name}</div>
          {doc.body.map((b) => <p key={b}>{b}</p>)}
          <div className="cert-foot"><span>{t('পরীক্ষা নিয়ন্ত্রক', 'Exam Controller')}</span><span>{doc.date}</span><span>{t('সভাপতি, FYC', 'President, FYC')}</span></div>
          <p className="code">{doc.codeLabel}: <b>{r.code}</b></p>
        </div>
        <DocActions filename={`certificate-${r.reg.roll}.png`} render={() => certificatePng(doc)} />
      </div>
    </div>
  );
}

export default function Results() {
  const { t, l } = useApp();
  const data = useData();
  const [tab, setTab] = useState<'result' | 'verify'>('result');
  const [term, setTerm] = useState('');
  const [asked, setAsked] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const submit = (e: FormEvent) => { e.preventDefault(); setAsked(term.trim()); };
  const found = !asked ? null : tab === 'result' ? dataService.result(asked) : dataService.verifyCertificate(asked);
  const reg = asked && tab === 'result' ? data.registrations.find((r) => r.roll === normalizeRoll(asked)) : null;
  const published = data.exams.filter((e) => e.published);
  const scheduled = data.exams.filter((e) => !e.published && e.publishAt);

  return (
    <>
      <PageHead title={t('ফলাফল ও সনদ', 'Results & Certificates')} sub={published.length ? `${t('প্রকাশিত', 'Published')}: ${published.map((e) => l(e.title)).join(', ')}` : t('এখনো কোনো ফল প্রকাশিত হয়নি।', 'No results published yet.')} />
      <div className="wrap section narrow">
        {scheduled.map(exam => {
          const left = Math.max(0, Date.parse(exam.publishAt!) - now);
          return <div key={exam.id} className="card pad stack">
            <span className="pill pill-upcoming">{t('ফল প্রকাশের কাউন্টডাউন', 'Result release countdown')}</span>
            <h3>{l(exam.title)}</h3>
            <div className="stats">
              <div><b>{Math.floor(left/86400000)}</b><span>{t('দিন', 'Days')}</span></div>
              <div><b>{Math.floor((left%86400000)/3600000)}</b><span>{t('ঘণ্টা', 'Hours')}</span></div>
              <div><b>{Math.floor((left%3600000)/60000)}</b><span>{t('মিনিট', 'Minutes')}</span></div>
              <div><b>{Math.floor((left%60000)/1000)}</b><span>{t('সেকেন্ড', 'Seconds')}</span></div>
            </div>
            <p className="muted">{t('নির্ধারিত সময়ে ফল প্রকাশিত হবে—ডেমো সংস্করণে সাইট খোলা থাকতে হবে।', 'Results release at the scheduled time; in this demo, the site must remain open.')}</p>
          </div>;
        })}
        <div className="no-print"><Tabs value={tab} onChange={(v) => { setTab(v); setTerm(''); setAsked(''); }} items={[['result', t('ফলাফল খুঁজুন', 'Search result')], ['verify', t('সনদ যাচাই', 'Verify certificate')]]} /></div>
        <form className="card pad search no-print" onSubmit={submit}>
          <Field label={tab === 'result' ? t('রোল নম্বর', 'Roll number') : t('সনদের যাচাই কোড', 'Certificate verification code')} hint={tab === 'result' ? t('নমুনা: FYC-1001', 'Sample: FYC-1001') : t('সনদের নিচে লেখা কোড', 'The code printed at the bottom of the certificate')}>
            <input required value={term} onChange={(e) => { setTerm(e.target.value); setAsked(''); }} placeholder={tab === 'result' ? 'FYC-YYYY-1001' : 'FYC-CYY-XXXXXXX'} />
          </Field>
          <button className="btn">{tab === 'result' ? t('ফলাফল দেখুন', 'Check Result') : t('যাচাই করুন', 'Verify')}</button>
        </form>
        {asked && !found && (
          <p className="empty">{tab === 'verify'
            ? t('এই কোডের কোনো সনদ পাওয়া যায়নি।', 'No certificate matches this code.')
            : reg ? t('এই রোলের ফল এখনো প্রকাশিত হয়নি।', 'The result for this roll is not published yet.') : t('এই রোল পাওয়া যায়নি।', 'No student with this roll.')}</p>
        )}
        {found && tab === 'result' && <ResultView r={found} />}
        {found && tab === 'verify' && (
          <div className="notice-ok" role="status">
            <strong>✔ {t('বৈধ সনদ', 'Valid certificate')}</strong>
            <p>{t(found.reg.nameBn, found.reg.nameEn)} · {found.reg.roll}<br />{l(found.exam.title)}<br />{found.merit ? t('মেধা সনদ', 'Certificate of Merit') : t('অংশগ্রহণ সনদ', 'Certificate of Participation')} · {t('যাচাই', 'checked')} {today()}</p>
          </div>
        )}
      </div>
    </>
  );
}
