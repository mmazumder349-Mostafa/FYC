import { useEffect, useRef, useState } from 'react';
import { useApp, useData, today } from '../lib/app';
import { PageHead, Tabs } from '../components/ui';
import { saveFile } from '../lib/files';
import { dataService, SUBJECTS, type MockSet, type Subject } from '../services/dataService';
import { SubjectFilter } from './Home';

function Quiz({ set, onExit }: { set: MockSet; onExit: () => void }) {
  const { t, l, num } = useApp();
  useData();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [left, setLeft] = useState(set.minutes * 60);
  const [done, setDone] = useState<{ score: number; seconds: number } | null>(null);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const end = useRef(Date.now() + set.minutes * 60000);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const finish = () => {
    const score = set.questions.filter((q, i) => answersRef.current[i] === q.answer).length;
    setDone({ score, seconds: Math.min(set.minutes * 60, Math.round((Date.now() - (end.current - set.minutes * 60000)) / 1000)) });
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish();
    }, 500);
    return () => clearInterval(id);
  }, [done]);

  const clock = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div className="stack">
      <div className="quiz-bar card">
        <button className="btn ghost sm" onClick={onExit}>← {t('ফিরে যান', 'Back')}</button>
        <strong>{l(set.title)}</strong>
        {done
          ? <b className="timer">{num(done.score)}/{num(set.questions.length)}</b>
          : <b className={`timer ${left <= 30 ? 'low' : ''}`} role="timer">{num(clock)}</b>}
      </div>
      {done && (
        <div className="card pad">
          <h2>{t(`স্কোর: ${num(done.score)} / ${num(set.questions.length)}`, `Score: ${done.score} / ${set.questions.length}`)}</h2>
          <p className="muted">{t(`সময় লেগেছে ${num(done.seconds)} সেকেন্ড। নিচে ব্যাখ্যা দেখুন।`, `Time taken: ${done.seconds} seconds. Explanations are below.`)}</p>
          {saved ? <p className="notice-ok">{t('তালিকায় যোগ হয়েছে।', 'Added to the top-scorer list.')}</p> : (
            <form className="search" onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              setSaved(false);
            }}>
              <input aria-label={t('আপনার নাম', 'Your name')} placeholder={t('আপনার নাম', 'Your name')} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} required />
              <button className="btn">{t('স্কোর সংরক্ষণ', 'Save score')}</button>
            </form>
          )}
        </div>
      )}
      {set.questions.map((q, i) => (
        <fieldset key={i} className="card pad question">
          <legend>{num(i + 1)}. {l(q.q)}</legend>
          {q.options.map((o, j) => {
            const state = done ? (j === q.answer ? 'right' : answers[i] === j ? 'wrong' : '') : answers[i] === j ? 'picked' : '';
            return (
              <label key={j} className={`option ${state}`}>
                <input type="radio" name={`q${i}`} checked={answers[i] === j} disabled={!!done} onChange={() => setAnswers((a) => ({ ...a, [i]: j }))} />
                <span>{l(o)}</span>
                {done && j === q.answer && <em>{t('সঠিক', 'Correct')}</em>}
                {done && state === 'wrong' && <em>{t('আপনার উত্তর', 'Your answer')}</em>}
              </label>
            );
          })}
          {done && <p className="why"><strong>{t('ব্যাখ্যা', 'Why')}:</strong> {l(q.why)}</p>}
        </fieldset>
      ))}
      {!done && <button className="btn lg" onClick={finish}>{t(`জমা দিন (${num(Object.keys(answers).length)}/${num(set.questions.length)})`, `Submit (${Object.keys(answers).length}/${set.questions.length} answered)`)}</button>}
    </div>
  );
}

export default function Mock() {
  const { t, l, num } = useApp();
  const data = useData();
  const [tab, setTab] = useState<'test' | 'bank'>('test');
  const [active, setActive] = useState<MockSet | null>(null);
  const [board, setBoard] = useState('');
  const [subject, setSubject] = useState<Subject | 'all'>('all');
  const [openId, setOpenId] = useState('');
  const mockSets = data.mockSets || [];
  const top = board ? dataService.topScores(board) : [];

  return (
    <>
      <PageHead title={t('মক টেস্ট ও রিসোর্স', 'Mock Test & Resources')} sub={t('সময় ধরে অনুশীলন করুন, আগের প্রশ্ন ও সিলেবাস দেখুন।', 'Practise against the clock and browse past papers and syllabus guides.')} />
      <div className="wrap section">
        {active ? <div className="narrow"><Quiz key={active.id} set={active} onExit={() => setActive(null)} /></div> : (
          <>
            <Tabs value={tab} onChange={setTab} items={[['test', t('মক টেস্ট', 'Mock tests')], ['bank', t('প্রশ্নব্যাংক ও সিলেবাস', 'Question bank & syllabus')]]} />
            {tab === 'test' ? (
              <div className="detail">
                <div className="grid two">
                  {mockSets.map((s) => (
                    <article key={s.id} className="card pad mock-card">
                      <span className="chip">{l(SUBJECTS[s.subject])}</span>
                      <h3>{l(s.title)}</h3>
                      <p className="muted">{t(`${num(s.questions.length)}টি প্রশ্ন · ${num(s.minutes)} মিনিট`, `${s.questions.length} questions · ${s.minutes} minutes`)}</p>
                      <button className="btn" onClick={() => { setActive(s); window.scrollTo(0, 0); }}>{t('শুরু করুন', 'Start test')}</button>
                    </article>
                  ))}
                  {!mockSets.length&&<p className="empty">{t('এখনো কোনো মক পরীক্ষা প্রকাশ করা হয়নি।','No practice tests have been published yet.')}</p>}
                </div>
                <aside className="card pad">
                  <h3>{t('সেরা স্কোরার', 'Top scorers')}</h3>
                  {mockSets.length>0&&<select aria-label="Test" value={board||mockSets[0].id} onChange={(e) => setBoard(e.target.value)}>{mockSets.map((s) => <option key={s.id} value={s.id}>{l(s.title)}</option>)}</select>}
                  <ol className="board">{top.map((s, i) => <li key={i}><span>{num(i + 1)}</span><strong>{s.name}</strong><em>{num(s.score)}/{num(s.total)} · {num(s.seconds)}s</em></li>)}</ol>
                  {!top.length && <p className="muted">{t('এখনো কোনো স্কোর নেই।', 'No scores yet.')}</p>}
                </aside>
              </div>
            ) : (
              <>
                <SubjectFilter value={subject} onChange={setSubject} />
                <ul className="list card">
                  {data.bank.filter((b) => subject === 'all' || b.subject === subject).map((b) => (
                    <li key={b.id}>
                      <div className="row between gap">
                        <div><span className="chip">{b.kind === 'paper' ? t('প্রশ্নপত্র', 'Past paper') : t('সিলেবাস', 'Syllabus')}</span> <strong>{l(b.title)}</strong><br /><span className="muted">{t('শ্রেণি', 'Class')} {num(b.classes)} · {num(b.year)}</span></div>
                        <div className="row gap">
                          <button className="btn ghost sm" aria-expanded={openId === b.id} onClick={() => setOpenId(openId === b.id ? '' : b.id)}>{openId === b.id ? t('বন্ধ', 'Close') : t('দেখুন', 'View')}</button>
                          <button className="btn sm" onClick={() => saveFile(`fyc-${b.kind}-${b.id}-${today()}.txt`, new Blob([`${b.title.en}\n\n${b.content}`], { type: 'text/plain;charset=utf-8' }))}>{t('ডাউনলোড', 'Download')}</button>
                        </div>
                      </div>
                      {openId === b.id && <pre>{b.content}</pre>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
