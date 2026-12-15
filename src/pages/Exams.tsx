import { useState } from 'react';
import { useApp, useData, go, statusOf, type Status } from '../lib/app';
import { ExamCard, PageHead, StatusPill, DaysBadge, Tabs, EmptyState } from '../components/ui';
import { useContent } from '../lib/content';
import { SubjectFilter, sortExams } from './Home';
import { SUBJECTS, type Subject } from '../services/dataService';

export default function Exams() {
  const { t, num } = useApp();
  const content = useContent();
  const allExams = useData().exams;
  const exams = allExams;
  const [subject, setSubject] = useState<Subject | 'all'>('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [level, setLevel] = useState('all');
  const [cls, setCls] = useState(0);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = sortExams(exams).filter((e) =>
    (subject === 'all' || e.subjects.includes(subject)) &&
    (status === 'all' || statusOf(e) === status) &&
    (level === 'all' || e.level === level) &&
    (!cls || (cls >= e.classMin && cls <= e.classMax)) &&
    (!q || `${e.title.bn} ${e.title.en} ${e.subjects.map((s) => SUBJECTS[s].en + SUBJECTS[s].bn)}`.toLowerCase().includes(q)));

  return (
    <>
      <PageHead title={t('অলিম্পিয়াড ও পরীক্ষা', 'Olympiads & Exams')} sub={t('বিষয়, শ্রেণি ও অবস্থা অনুযায়ী খুঁজুন।', 'Filter by subject, class and status.')} />
      <div className="wrap section">
        <SubjectFilter value={subject} onChange={setSubject} />
        <div className="filters">
          <input aria-label={t('খুঁজুন', 'Search')} placeholder={t('পরীক্ষার নাম খুঁজুন…', 'Search exams…')} value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            <option value="all">{t('সব অবস্থা', 'Any status')}</option>
            <option value="open">{t('নিবন্ধন চলছে', 'Open')}</option>
            <option value="closed">{t('নিবন্ধন বন্ধ', 'Closed')}</option>
            <option value="results">{t('ফল প্রকাশিত', 'Results live')}</option>
          </select>
          <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="all">{t('সব পর্যায়', 'Any level')}</option>
            <option value="district">{t('জেলা', 'District')}</option>
            <option value="upazila">{t('উপজেলা', 'Upazila')}</option>
          </select>
          <select aria-label="Class" value={cls} onChange={(e) => setCls(+e.target.value)}>
            <option value={0}>{t('সব শ্রেণি', 'Any class')}</option>
            {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c) => <option key={c} value={c}>{t(`শ্রেণি ${num(c)}`, `Class ${c}`)}</option>)}
          </select>
        </div>
        <div className="grid">{list.map((e) => <ExamCard key={e.id} exam={e} />)}</div>
        {!list.length && !content.loaded && !allExams.length && <p className="loading-line">{t('পরীক্ষা লোড হচ্ছে…', 'Loading exams…')}</p>}
        {!list.length && content.loaded && !allExams.length && (
          <EmptyState icon="📝" title={t('এখনো কোনো পরীক্ষা প্রকাশ করা হয়নি', 'No exams have been published yet')} text={t('নতুন পরীক্ষার ঘোষণা এলে এখানে দেখা যাবে। ততক্ষণ মক টেস্ট দিয়ে অনুশীলন করুন।', 'New exams will be announced here. You can practise with a mock test meanwhile.')}>
            <button className="btn" onClick={() => go('mock')}>{t('মক টেস্ট দিন', 'Take a mock test')}</button>
          </EmptyState>
        )}
        {!list.length && allExams.length > 0 && (
          <EmptyState icon="🔍" title={t('কিছু পাওয়া যায়নি', 'Nothing matches')} text={t('ফিল্টার বদলে আবার খুঁজুন।', 'Try changing the filters.')}>
            <button className="btn ghost" onClick={() => { setSubject('all'); setStatus('all'); setLevel('all'); setCls(0); setQuery(''); }}>{t('ফিল্টার মুছুন', 'Clear filters')}</button>
          </EmptyState>
        )}
      </div>
    </>
  );
}

export function ExamDetail({ id }: { id: string }) {
  const { t, l, num, date, time } = useApp();
  const exam = useData().exams.find((e) => e.id === id);
  const [tab, setTab] = useState<'overview' | 'syllabus' | 'rules'>('overview');
  if (!exam) return <div className="wrap section"><EmptyState icon="🔍" title={t('পরীক্ষাটি পাওয়া যায়নি', 'Exam not found')} text={t('পরীক্ষাটি সরানো হয়েছে অথবা লিংকটি ভুল।', 'The exam was removed or the link is wrong.')}><button className="btn" onClick={() => go('exams')}>{t('সব পরীক্ষা দেখুন', 'All exams')}</button></EmptyState></div>;
  const open = statusOf(exam) === 'open';
  return (
    <>
      <PageHead title={l(exam.title)}>
        <div className="row gap"><StatusPill exam={exam} /><span className="chip">{exam.level === 'district' ? t('জেলা পর্যায়', 'District level') : t('উপজেলা পর্যায়', 'Upazila level')}</span><DaysBadge exam={exam} /></div>
      </PageHead>
      <div className="wrap section detail">
        <div className="stack">
          <Tabs value={tab} onChange={setTab} items={[['overview', t('পরিচিতি', 'Overview')], ['syllabus', t('সিলেবাস', 'Syllabus')], ['rules', t('নিয়মাবলি', 'Rules')]]} />
          <div className="card pad">
            {tab === 'overview' && <><p>{l(exam.summary)}</p><div className="chips">{exam.subjects.map((s) => <span key={s} className="chip">{l(SUBJECTS[s])}</span>)}</div></>}
            {tab === 'syllabus' && <ul className="checks">{exam.syllabus.map((s) => <li key={s.en}>{l(s)}</li>)}</ul>}
            {tab === 'rules' && <ul className="checks">{exam.rules.map((s) => <li key={s.en}>{l(s)}</li>)}</ul>}
          </div>
          <h2>{t('যা যা পাবেন', 'What’s Included')}</h2>
          <div className="perks">{exam.includes.map((p, i) => <div key={p.en} className="card pad"><span aria-hidden="true">{['🎫', '📝', '📚', '🏅'][i % 4]}</span><strong>{l(p)}</strong></div>)}</div>
        </div>
        <aside className="card ticket">
          <dl>
            <div><dt>{t('যোগ্য শ্রেণি', 'Eligible classes')}</dt><dd>{num(exam.classMin)}–{num(exam.classMax)}</dd></div>
            <div><dt>{t('নিবন্ধনের শেষ দিন', 'Register by')}</dt><dd>{date(exam.regDeadline)}</dd></div>
            <div><dt>{t('পরীক্ষার তারিখ', 'Exam date')}</dt><dd>{date(exam.examDate)}</dd></div>
            <div><dt>{t('সময়', 'Time')}</dt><dd>{time(exam.time)}</dd></div>
            <div><dt>{t('স্থিতি', 'Duration')}</dt><dd>{num(exam.durationMin)} {t('মিনিট', 'min')}</dd></div>
            <div><dt>{t('পূর্ণমান', 'Total marks')}</dt><dd>{num(exam.totalMarks)}</dd></div>
            <div><dt>{t('নিবন্ধন ফি', 'Fee')}</dt><dd>৳{num(exam.fee)}</dd></div>
          </dl>
          <button className="btn block" disabled={!open} onClick={() => go(`register.${exam.id}`)}>{open ? t('এখনই নিবন্ধন করুন', 'Register') : t('নিবন্ধন বন্ধ', 'Registration closed')}</button>
          <button className="btn ghost block" onClick={() => go('mock')}>{t('মক প্র্যাকটিস', 'Mock practice')}</button>
        </aside>
      </div>
    </>
  );
}
