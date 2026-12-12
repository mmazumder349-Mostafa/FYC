import { useState } from 'react';
import { useApp, useData, go, statusOf, today } from '../lib/app';
import { ExamCard, Tabs } from '../components/ui';
import { SUBJECTS, UPAZILAS, type Subject, type Exam } from '../services/dataService';

export function SubjectFilter({ value, onChange }: { value: Subject | 'all'; onChange: (v: Subject | 'all') => void }) {
  const { t, l } = useApp();
  return (
    <Tabs value={value} onChange={onChange} items={[['all', t('সব', 'All')], ...(Object.keys(SUBJECTS) as Subject[]).map((s) => [s, l(SUBJECTS[s])] as [Subject, string])]} />
  );
}

const order = { open: 0, closed: 1, upcoming: 2, results: 3 };
export const sortExams = (list: Exam[]) => [...list].sort((a, b) => order[statusOf(a)] - order[statusOf(b)] || a.regDeadline.localeCompare(b.regDeadline));

export function FlagshipEvent() {
  const { t, l, date, time } = useApp();
  const ev = useData().events.find((e) => e.flagship);
  if (!ev) return null;
  return (
    <section className="spotlight">
      <div className="wrap spot-grid">
        <div>
          <span className="pill pill-gold">{t('ফ্ল্যাগশিপ আয়োজন', 'Flagship event')}</span>
          <h2>{l(ev.title)}</h2>
          <p>{l(ev.overview)}</p>
          <ul className="checks">{ev.highlights.map((h) => <li key={h.en}>{l(h)}</li>)}</ul>
        </div>
        <aside className="card ticket">
          <dl>
            <div><dt>{t('তারিখ', 'Date')}</dt><dd>{date(ev.date)}</dd></div>
            <div><dt>{t('সময়', 'Time')}</dt><dd>{time(ev.time)}</dd></div>
            <div><dt>{t('স্থান', 'Venue')}</dt><dd>{l(ev.venue)}</dd></div>
          </dl>
          <button className="btn block" disabled={ev.date < today()} onClick={() => go(`events.${ev.id}`)}>{t('অংশগ্রহণ নিশ্চিত করুন', 'Register to attend')}</button>
        </aside>
      </div>
    </section>
  );
}

export default function Home() {
  const { t, l, num, date } = useApp();
  const data = useData();
  const [subject, setSubject] = useState<Subject | 'all'>('all');
  const exams = sortExams(data.exams).filter((e) => subject === 'all' || e.subjects.includes(subject));
  const openCount = data.exams.filter((e) => statusOf(e) === 'open').length;

  return (
    <>
      <section className="hero">
        <div className="wrap"><div className="notice-warn" role="note">{t('গুরুত্বপূর্ণ: এখানে দেখানো পরীক্ষা, তারিখ, ফি ও শিক্ষার্থী-সংক্রান্ত তথ্য নমুনা/ডেমো। FYC-এর আনুষ্ঠানিক ঘোষণা ছাড়া এগুলোকে চূড়ান্ত ধরে নেবেন না।', 'Important: exams, dates, fees and student records shown here are sample/demo content. Do not treat them as official without confirmation from FYC.')}</div></div>
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">{t('ফেনী ইয়ুথ ক্লাব', 'Feni Youth Club')}</span>
            <h1>{t('ফেনীর শিক্ষার্থীদের অলিম্পিয়াড ও মেধা পরীক্ষা, এক জায়গায়', 'Olympiads and merit exams for Feni’s students, in one place')}</h1>
            <p>{t('গণিত উৎসব, অলিম্পিয়াড, বৃত্তি পরীক্ষা ও একাডেমিক কার্যক্রমে নিবন্ধন করুন। প্রবেশপত্র, ফলাফল ও সনদ পাবেন অনলাইনেই।', 'Register for maths festivals, olympiads, scholarship exams and academic programmes. Get your admit card, result and certificate online.')}</p>
            <div className="hero-actions">
              <button className="btn lg" onClick={() => go('exams')}>{t('অলিম্পিয়াড ও পরীক্ষা দেখুন', 'Explore Olympiads & Exams')}</button>
              <button className="btn lg alt" onClick={() => go('register')}>{t('নিবন্ধন করুন', 'Register Now')}</button>
            </div>
          </div>
          <div className="quick">
            {([
              ['register.find', t('প্রবেশপত্র ডাউনলোড', 'Download Admit Card'), t('রোল বা মোবাইল দিয়ে', 'By roll or mobile')],
              ['results', t('ফলাফল দেখুন', 'Check Result'), t('মার্কস, মেধাক্রম ও সনদ', 'Marks, rank and certificate')],
              ['mock', t('মক টেস্ট দিন', 'Take a Mock Test'), t('সময় ধরে অনুশীলন', 'Timed practice')],
            ] as const).map(([r, a, b]) => (
              <button key={r} onClick={() => go(r)}><strong>{a}</strong><span>{b}</span><i aria-hidden="true">→</i></button>
            ))}
          </div>
        </div>
        <div className="wrap upazilas">
          <span>{t(`${num(openCount)}টি পরীক্ষায় নিবন্ধন চলছে`, `${openCount} exams open for registration`)}</span>
          {UPAZILAS.map((u) => <span key={u.id} className="chip">{l(u.name)}</span>)}
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>{t('অলিম্পিয়াড ও পরীক্ষা', 'Olympiads & Exams')}</h2>
          <a href="#exams">{t('সব দেখুন', 'View all')} →</a>
        </div>
        <SubjectFilter value={subject} onChange={setSubject} />
        <div className="grid">{exams.map((e) => <ExamCard key={e.id} exam={e} />)}</div>
        {!exams.length && <p className="empty">{t('এই বিভাগে এখন কোনো পরীক্ষা নেই।', 'No exams in this category yet.')}</p>}
      </section>

      <FlagshipEvent />

      <section className="wrap section">
        <div className="section-head">
          <h2>{t('সাম্প্রতিক নোটিশ', 'Latest notices')}</h2>
          <a href="#events">{t('সব নোটিশ', 'All notices')} →</a>
        </div>
        <ul className="list card">
          {data.notices.slice(0, 4).map((n) => (
            <li key={n.id}><a href="#events"><span className="muted">{date(n.date)}</span><strong>{l(n.title)}</strong></a></li>
          ))}
        </ul>
      </section>
    </>
  );
}
