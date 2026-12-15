import { useState, type ReactNode } from 'react';
import { useApp, statusOf, daysUntil, go } from '../lib/app';
import { saveFile, canPrint } from '../lib/files';
import { SUBJECTS, type Exam } from '../services/dataService';

export function StatusPill({ exam }: { exam: Exam }) {
  const { t } = useApp();
  const s = statusOf(exam);
  const label = {
    open: t('নিবন্ধন চলছে', 'Open for Registration'),
    closed: t('নিবন্ধন বন্ধ', 'Registration Closed'),
    upcoming: t('ফল অপেক্ষমাণ', 'Result Pending'),
    results: t('ফল প্রকাশিত', 'Results Live'),
  }[s];
  return <span className={`pill pill-${s}`}>{label}</span>;
}

export function DaysBadge({ exam }: { exam: Exam }) {
  const { t, num } = useApp();
  const reg = daysUntil(exam.regDeadline);
  const ex = daysUntil(exam.examDate);
  if (exam.published || ex < 0) return null;
  const d = reg >= 0 ? reg : ex;
  const text = d === 0
    ? reg >= 0 ? t('আজ শেষ দিন', 'Closes today') : t('আজ পরীক্ষা', 'Exam today')
    : reg >= 0 ? t(`আর ${num(d)} দিন বাকি`, `${d} day${d > 1 ? 's' : ''} left`) : t(`পরীক্ষা ${num(d)} দিন পর`, `Exam in ${d} day${d > 1 ? 's' : ''}`);
  return <span className={`days ${d <= 7 ? 'urgent' : ''}`}>{text}</span>;
}

export function ExamCard({ exam }: { exam: Exam }) {
  const { t, l, num, date } = useApp();
  const open = statusOf(exam) === 'open';
  return (
    <article className="card exam-card">
      <div className={`exam-banner sub-${exam.subjects[0]}`}>
        <span className="glyph" aria-hidden="true">{{ math: '∑', iq: '◈', science: '⚛', english: 'Aa', general: '★' }[exam.subjects[0]]}</span>
        <span className="level">{exam.level === 'district' ? t('জেলা পর্যায়', 'District') : t('উপজেলা পর্যায়', 'Upazila')}</span>
      </div>
      <div className="card-body">
        <div className="row between"><StatusPill exam={exam} /><DaysBadge exam={exam} /></div>
        <h3><a href={`#exam.${exam.id}`}>{l(exam.title)}</a></h3>
        <div className="chips">{exam.subjects.map((s) => <span key={s} className="chip">{l(SUBJECTS[s])}</span>)}</div>
        <dl className="meta">
          <div><dt>{t('শ্রেণি', 'Classes')}</dt><dd>{num(exam.classMin)}–{num(exam.classMax)}</dd></div>
          <div><dt>{t('ফি', 'Fee')}</dt><dd>৳{num(exam.fee)}</dd></div>
          <div><dt>{t('নিবন্ধন শেষ', 'Deadline')}</dt><dd>{date(exam.regDeadline)}</dd></div>
          <div><dt>{t('পরীক্ষা', 'Exam date')}</dt><dd>{date(exam.examDate)}</dd></div>
        </dl>
        <div className="card-actions">
          <button className="btn ghost" onClick={() => go(`exam.${exam.id}`)}>{t('বিস্তারিত', 'View Details')}</button>
          {exam.published
            ? <button className="btn" onClick={() => go('results')}>{t('ফলাফল', 'Check Result')}</button>
            : <button className="btn" disabled={!open} onClick={() => go(`register.${exam.id}`)}>{open ? t('নিবন্ধন', 'Register') : t('বন্ধ', 'Closed')}</button>}
        </div>
      </div>
    </article>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="wrap">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id} className={value === id ? 'on' : ''} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint, error, wide }: { label: string; children: ReactNode; hint?: string; error?: string; wide?: boolean }) {
  return (
    <label className={`field ${wide ? 'wide' : ''} ${error ? 'has-error' : ''}`}>
      <span>{label}</span>
      {children}
      {hint && !error && <small>{hint}</small>}
      {error && <em className="field-err" role="alert">{error}</em>}
    </label>
  );
}

/** Clean Bengali empty state with an icon, short text and an optional next step. */
export function EmptyState({ icon = '✦', title, text, children }: { icon?: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {children && <div className="empty-actions">{children}</div>}
    </div>
  );
}

/** Download + print buttons for a printable document. */
export function DocActions({ filename, render }: { filename: string; render: () => Promise<Blob> }) {
  const { t } = useApp();
  const [msg, setMsg] = useState('');
  const download = async () => {
    setMsg(t('তৈরি হচ্ছে…', 'Preparing…'));
    const ok = await saveFile(filename, await render());
    setMsg(ok ? '' : t('ডাউনলোড হয়নি। আবার চেষ্টা করুন।', 'The download did not finish. Please try again.'));
  };
  return (
    <div className="row gap no-print doc-actions">
      <button className="btn" onClick={download}>{t('ডাউনলোড (PNG)', 'Download (PNG)')}</button>
      {canPrint && <button className="btn ghost" onClick={() => window.print()}>{t('প্রিন্ট / PDF', 'Print / Save PDF')}</button>}
      <span className="muted" role="status">{msg}</span>
    </div>
  );
}
