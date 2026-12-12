import { useEffect, useState, type FormEvent } from 'react';
import { useApp, useData, today } from '../lib/app';
import { Field, PageHead, Tabs } from '../components/ui';
import { parseCsv, resizeImage, saveFile, toCsv } from '../lib/files';
import { NOTICE_CATEGORIES } from './Events';
import {
  dataService, CATEGORIES, CENTERS, SUBJECTS, UPAZILAS, categoryOf, normalizeRoll, rollNumber, uid, L,
  type Exam, type NoticeCategory, type Registration, type Subject,
} from '../services/dataService';

type Tab = 'overview' | 'students' | 'seats' | 'marks' | 'exams' | 'content';

function ExamSelect({ value, onChange, all }: { value: string; onChange: (v: string) => void; all?: boolean }) {
  const { t, l } = useApp();
  return (
    <select aria-label={t('পরীক্ষা', 'Exam')} value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{t('সব পরীক্ষা', 'All exams')}</option>}
      {useData().exams.map((e) => <option key={e.id} value={e.id}>{l(e.title)}</option>)}
    </select>
  );
}

/** Two-click delete: no browser dialogs. */
function Delete({ onConfirm }: { onConfirm: () => void }) {
  const { t } = useApp();
  const [armed, setArmed] = useState(false);
  return (
    <button type="button" className="btn danger sm" onBlur={() => setArmed(false)} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? t('নিশ্চিত?', 'Confirm?') : t('মুছুন', 'Delete')}
    </button>
  );
}

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const { num } = useApp();
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="card pad">
      <h3>{title}</h3>
      {rows.map(([k, v]) => (
        <div key={k} className="bar"><span>{k}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><b>{num(v)}</b></div>
      ))}
    </div>
  );
}

function Overview() {
  const { t, l, num } = useApp();
  const { registrations: regs, exams, rsvps } = useData();
  const count = (f: (r: Registration) => boolean) => regs.filter(f).length;
  return (
    <div className="stack">
      <div className="stats card pad">
        <div><b>{num(regs.length)}</b><span>{t('মোট নিবন্ধন', 'Registrations')}</span></div>
        <div><b>{num(count((r) => !r.verified))}</b><span>{t('যাচাই বাকি', 'Pending verification')}</span></div>
        <div><b>{num(exams.length)}</b><span>{t('পরীক্ষা', 'Exams')}</span></div>
        <div><b>{num(rsvps.length)}</b><span>{t('ইভেন্ট অতিথি', 'Event RSVPs')}</span></div>
      </div>
      <div className="grid two">
        <Bars title={t('পরীক্ষা অনুযায়ী', 'By exam')} rows={exams.map((e) => [l(e.title), count((r) => r.examId === e.id)])} />
        <Bars title={t('উপজেলা অনুযায়ী', 'By upazila')} rows={UPAZILAS.map((u) => [l(u.name), count((r) => r.upazila === u.id)])} />
        <Bars title={t('শ্রেণি অনুযায়ী', 'By class')} rows={[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c) => [`${t('শ্রেণি', 'Class')} ${num(c)}`, count((r) => r.cls === c)])} />
        <Bars title={t('বিভাগ অনুযায়ী', 'By category')} rows={CATEGORIES.map((c) => [l(c.name), count((r) => categoryOf(r.cls).id === c.id)])} />
      </div>
    </div>
  );
}

function OfflineStudentForm() {
  const { t } = useApp();
  const { exams } = useData();
  const [form, setForm] = useState({ examId: exams[0]?.id ?? '', nameBn: '', nameEn: '', school: '', cls: 6, upazila: UPAZILAS[0].id, center: CENTERS[0].id, mobile: '' });
  const [saved, setSaved] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = dataService.addManualRegistration({ ...form, photo: '', txn: '' });
    setSaved(r.roll);
    setForm({ ...form, nameBn: '', nameEn: '', school: '', mobile: '' });
  };
  return <form className="card pad form" onSubmit={submit}>
    <h3 className="wide">{t('অফলাইন পরীক্ষার্থী যুক্ত করুন', 'Add an offline candidate')}</h3>
    <p className="muted wide">{t('কাগজে/অফলাইনে আবেদন করা শিক্ষার্থীকে এখানে যুক্ত করুন। রোল স্বয়ংক্রিয়ভাবে তৈরি হবে।', 'Add candidates who registered on paper. A roll number is generated automatically.')}</p>
    <Field label={t('পরীক্ষা', 'Exam')}><select required value={form.examId} onChange={e=>setForm({...form,examId:e.target.value})}>{exams.map(x=><option key={x.id} value={x.id}>{x.title.bn}</option>)}</select></Field>
    <Field label={t('নাম (বাংলা)', 'Name (Bangla)')}><input required value={form.nameBn} onChange={e=>setForm({...form,nameBn:e.target.value})}/></Field>
    <Field label={t('নাম (ইংরেজি)', 'Name (English)')}><input required value={form.nameEn} onChange={e=>setForm({...form,nameEn:e.target.value})}/></Field>
    <Field label={t('শিক্ষাপ্রতিষ্ঠান', 'School')}><input required value={form.school} onChange={e=>setForm({...form,school:e.target.value})}/></Field>
    <Field label={t('শ্রেণি', 'Class')}><input required type="number" min="3" max="12" value={form.cls} onChange={e=>setForm({...form,cls:+e.target.value})}/></Field>
    <Field label={t('উপজেলা', 'Upazila')}><select value={form.upazila} onChange={e=>setForm({...form,upazila:e.target.value})}>{UPAZILAS.map(x=><option key={x.id} value={x.id}>{x.name.bn}</option>)}</select></Field>
    <Field label={t('পরীক্ষাকেন্দ্র', 'Centre')}><select value={form.center} onChange={e=>setForm({...form,center:e.target.value})}>{CENTERS.map(x=><option key={x.id} value={x.id}>{x.name.bn}</option>)}</select></Field>
    <Field label={t('মোবাইল', 'Mobile')}><input required inputMode="tel" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/></Field>
    {saved && <p className="notice-ok wide">{t('শিক্ষার্থী যুক্ত হয়েছে। রোল:', 'Candidate added. Roll:')} <b>{saved}</b></p>}
    <div className="wide"><button className="btn">{t('শিক্ষার্থী যুক্ত করুন', 'Add candidate')}</button></div>
  </form>;
}

function Students() {
  const { t, l, num } = useApp();
  const { registrations } = useData();
  const [q, setQ] = useState('');
  const [exam, setExam] = useState('');
  const [upazila, setUpazila] = useState('');
  const [edit, setEdit] = useState<Registration | null>(null);
  const [msg, setMsg] = useState('');
  const term = q.trim().toLowerCase();
  const list = registrations.filter((r) =>
    (!exam || r.examId === exam) && (!upazila || r.upazila === upazila) &&
    (!term || `${r.roll} ${r.nameEn} ${r.nameBn} ${r.school} ${r.mobile} ${r.txn}`.toLowerCase().includes(term) || r.roll === normalizeRoll(q)));

  const exportCsv = async () => {
    const rows = list.map((r) => [r.roll, dataService.exam(r.examId)?.title.en ?? r.examId, r.nameEn, r.nameBn, r.cls, r.school, UPAZILAS.find((u) => u.id === r.upazila)?.name.en ?? '', CENTERS.find((c) => c.id === r.center)?.name.en ?? '', r.mobile, r.txn, r.verified ? 'Yes' : 'No', r.marks ?? '', r.createdAt]);
    const ok = await saveFile(`fyc-registrations-${today()}.csv`, toCsv([['Roll', 'Exam', 'Name (EN)', 'Name (BN)', 'Class', 'School', 'Upazila', 'Centre', 'Mobile', 'Transaction', 'Verified', 'Marks', 'Registered'], ...rows]));
    setMsg(ok ? '' : t('এক্সপোর্ট হয়নি।', 'Export did not finish.'));
  };

  return (
    <div className="stack">
      <OfflineStudentForm />
      <div className="filters">
        <input aria-label={t('খুঁজুন', 'Search')} placeholder={t('রোল, নাম, মোবাইল…', 'Roll, name, mobile…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <ExamSelect all value={exam} onChange={setExam} />
        <select aria-label="Upazila" value={upazila} onChange={(e) => setUpazila(e.target.value)}>
          <option value="">{t('সব উপজেলা', 'All upazilas')}</option>
          {UPAZILAS.map((u) => <option key={u.id} value={u.id}>{l(u.name)}</option>)}
        </select>
        <button className="btn" onClick={exportCsv}>{t(`CSV এক্সপোর্ট (${num(list.length)})`, `Export CSV (${list.length})`)}</button>
      </div>
      {msg && <p className="error">{msg}</p>}
      {edit && (
        <form className="card pad form" onSubmit={(e) => { e.preventDefault(); dataService.updateRegistration(edit.roll, edit); setEdit(null); }}>
          <h3 className="wide">{t('সম্পাদনা', 'Edit')} {edit.roll}</h3>
          {([['nameBn', t('নাম (বাংলা)', 'Name (Bangla)')], ['nameEn', t('নাম (ইংরেজি)', 'Name (English)')], ['school', t('প্রতিষ্ঠান', 'School')], ['mobile', t('মোবাইল', 'Mobile')], ['txn', t('ট্রানজেকশন', 'Transaction')]] as const).map(([k, label]) => (
            <Field key={k} label={label}><input required value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></Field>
          ))}
          <Field label={t('শ্রেণি', 'Class')}><input required type="number" min={3} max={12} value={edit.cls} onChange={(e) => setEdit({ ...edit, cls: +e.target.value })} /></Field>
          <Field label={t('উপজেলা', 'Upazila')}><select value={edit.upazila} onChange={(e) => setEdit({ ...edit, upazila: e.target.value })}>{UPAZILAS.map((u) => <option key={u.id} value={u.id}>{l(u.name)}</option>)}</select></Field>
          <Field label={t('কেন্দ্র', 'Centre')}><select value={edit.center} onChange={(e) => setEdit({ ...edit, center: e.target.value })}>{CENTERS.map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}</select></Field>
          <div className="wide row gap"><button className="btn">{t('সংরক্ষণ', 'Save')}</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>{t('বাতিল', 'Cancel')}</button></div>
        </form>
      )}
      <div className="table-wrap card">
        <table>
          <thead><tr><th>{t('রোল', 'Roll')}</th><th>{t('নাম', 'Name')}</th><th>{t('শ্রেণি', 'Class')}</th><th>{t('উপজেলা', 'Upazila')}</th><th>{t('মোবাইল / ট্রানজেকশন', 'Mobile / Txn')}</th><th>{t('যাচাই', 'Verified')}</th><th /></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.roll}>
                <td><b>{r.roll}</b></td>
                <td>{t(r.nameBn, r.nameEn)}<small>{r.school} · {r.source === 'offline' ? t('অফলাইন', 'Offline') : r.source === 'online' ? t('অনলাইন', 'Online') : t('নমুনা', 'Sample')}</small></td>
                <td>{num(r.cls)}</td>
                <td>{l(UPAZILAS.find((u) => u.id === r.upazila)?.name ?? L(r.upazila, r.upazila))}</td>
                <td>{r.mobile}<small>{r.txn}</small></td>
                <td><input type="checkbox" aria-label={`Verify ${r.roll}`} checked={r.verified} onChange={(e) => dataService.updateRegistration(r.roll, { verified: e.target.checked })} /></td>
                <td><div className="row gap"><button className="btn ghost sm" onClick={() => setEdit(r)}>{t('সম্পাদনা', 'Edit')}</button><Delete onConfirm={() => dataService.deleteRegistration(r.roll)} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="empty">{t('কোনো ফল নেই।', 'No registrations match.')}</p>}
      </div>
    </div>
  );
}

function Seats() {
  const { t, l, num } = useApp();
  const data = useData();
  const [exam, setExam] = useState(data.exams[0]?.id ?? '');
  const [center, setCenter] = useState(CENTERS[0].id);
  const [room, setRoom] = useState('');
  const [from, setFrom] = useState('1001');
  const [to, setTo] = useState('1040');
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const a = +from, b = +to;
    if (!a || !b || a > b) return setError(t('রোল রেঞ্জ ঠিক করুন।', 'Fix the roll range.'));
    if (data.seats.some((s) => s.examId === exam && s.center === center && a <= s.to && b >= s.from)) return setError(t('এই রেঞ্জ আগের বরাদ্দের সাথে মিলে যাচ্ছে।', 'This range overlaps an existing assignment at this centre.'));
    setError('');
    dataService.addSeat({ examId: exam, center, room: room.trim(), from: a, to: b });
    setRoom('');
  };
  const seats = data.seats.filter((s) => s.examId === exam);
  const students = data.registrations.filter((r) => r.examId === exam);
  const unassigned = students.filter((r) => !dataService.seatFor(r));
  return (
    <div className="stack">
      <ExamSelect value={exam} onChange={setExam} />
      <form className="card pad form" onSubmit={submit}>
        <Field label={t('কেন্দ্র', 'Centre')}><select value={center} onChange={(e) => setCenter(e.target.value)}>{CENTERS.map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}</select></Field>
        <Field label={t('কক্ষ', 'Room')}><input required value={room} onChange={(e) => setRoom(e.target.value)} /></Field>
        <Field label={t('রোল থেকে (শেষ অংশ)', 'From roll (last digits)')}><input required inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={t('রোল পর্যন্ত', 'To roll')}><input required inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        {error && <p className="error wide" role="alert">{error}</p>}
        <div className="wide"><button className="btn">{t('আসন বরাদ্দ যোগ', 'Add assignment')}</button></div>
      </form>
      <div className="grid two">
        {seats.map((s) => {
          const inRoom = students.filter((r) => r.center === s.center && rollNumber(r.roll) >= s.from && rollNumber(r.roll) <= s.to);
          return (
            <div key={s.id} className="card pad">
              <div className="row between gap"><h3>{t('কক্ষ', 'Room')} {s.room}</h3><Delete onConfirm={() => dataService.deleteSeat(s.id)} /></div>
              <p className="muted">{l(CENTERS.find((c) => c.id === s.center)!.name)} · {num(s.from)}–{num(s.to)} · {num(inRoom.length)} {t('জন', 'students')}</p>
              <div className="chips">{inRoom.map((r) => <span key={r.roll} className="chip" title={r.nameEn}>{rollNumber(r.roll)}</span>)}</div>
            </div>
          );
        })}
      </div>
      {!!unassigned.length && <p className="notice-warn">{t(`${num(unassigned.length)} জনের আসন বাকি`, `${unassigned.length} without a room`)}: {unassigned.map((r) => `${r.roll} (${l(CENTERS.find((c) => c.id === r.center)!.name)})`).join(', ')}</p>}
    </div>
  );
}

function Marks() {
  const { t, num } = useApp();
  const data = useData();
  const [examId, setExam] = useState('scholarship-2026');
  const [publishAt, setPublishAt] = useState('');
  const [now, setNow] = useState(Date.now());
  const [importMsg, setImportMsg] = useState('');
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const exam = data.exams.find((e) => e.id === examId) ?? data.exams[0];
  const students = data.registrations.filter((r) => r.examId === exam.id);
  const eligible = students.filter((r) => r.verified);
  const entered = eligible.filter((r) => r.marks !== null).length;
  const pending = students.length - eligible.length;
  const importMarks = async (file?: File) => {
    if (!file) return;
    setImportMsg('');
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) {
        setImportMsg(t('CSV-তে কোনো নম্বরের সারি নেই।', 'No mark rows found in CSV.'));
        return;
      }
      const headers = rows[0].map((value) => value.trim().toLowerCase().replace(/\s+/g, ''));
      const rollIndex = headers.findIndex((value) => ['roll', 'rollnumber', 'রোল', 'রোলনম্বর'].includes(value));
      const marksIndex = headers.findIndex((value) => ['marks', 'mark', 'নম্বর', 'প্রাপ্তনম্বর'].includes(value));
      if (rollIndex < 0 || marksIndex < 0) {
        setImportMsg(t('CSV-তে Roll এবং Marks কলাম থাকতে হবে।', 'CSV must contain Roll and Marks columns.'));
        return;
      }

      const updates: { roll: string; marks: number }[] = [];
      const seen = new Set<string>();
      for (const line of rows.slice(1)) {
        const roll = normalizeRoll(line[rollIndex] ?? '');
        const rawMarks = (line[marksIndex] ?? '').trim();
        const marks = Number(rawMarks);
        const student = students.find((item) => item.roll === roll);
        if (!student || !rawMarks || !Number.isFinite(marks) || marks < 0 || marks > exam.totalMarks || seen.has(roll)) {
          setImportMsg(t('CSV-তে ভুল/ডুপ্লিকেট রেকর্ড আছে। কোনো নম্বর আপডেট করা হয়নি।', 'Invalid or duplicate CSV row. No marks were imported.'));
          return;
        }
        if (!student.verified) {
          setImportMsg(t(roll + ' এখনো যাচাই হয়নি। আগে নিবন্ধন যাচাই করুন।', 'Registration ' + roll + ' is not verified yet.'));
          return;
        }
        seen.add(roll);
        updates.push({ roll, marks });
      }
      if (!updates.length) {
        setImportMsg(t('CSV-তে কোনো বৈধ নম্বরের সারি নেই।', 'The CSV contains no valid marks rows.'));
        return;
      }
      dataService.updateMarks(updates, exam.id, exam.totalMarks);
      setImportMsg(t(updates.length + ' জনের নম্বর সফলভাবে আপডেট হয়েছে।', 'Imported marks for ' + updates.length + ' students.'));
    } catch {
      setImportMsg(t('CSV ফাইল পড়া যায়নি বা এর গঠন সঠিক নয়। কোনো নম্বর আপডেট করা হয়নি।', 'Could not read the CSV or its format is invalid. No marks were updated.'));
    }
  };
  return (
    <div className="stack">
      <div className="filters">
        <ExamSelect value={exam.id} onChange={setExam} />
        <button className={`btn ${exam.published ? 'ghost' : ''}`} disabled={!exam.published && (!eligible.length || entered !== eligible.length || pending > 0)} onClick={() => dataService.setPublished(exam.id, !exam.published)}>
          {exam.published ? t('ফল অপ্রকাশিত করুন', 'Unpublish results') : t('এখনই ফল প্রকাশ করুন', 'Publish now')}
        </button>
      </div>
      {!exam.published && <div className="card pad stack">
        <h3>{t('নির্ধারিত সময়ে ফল প্রকাশ', 'Schedule result publication')}</h3>
        <div className="row gap">
          <input aria-label={t('প্রকাশের তারিখ ও সময়', 'Publication date and time')} type="datetime-local" value={publishAt || (exam.publishAt ?? '')} onChange={e=>setPublishAt(e.target.value)} />
          <button className="btn" type="button" disabled={!publishAt && !exam.publishAt} onClick={()=>{dataService.setPublishAt(exam.id,publishAt || exam.publishAt || null);setPublishAt('');}}>{t('কাউন্টডাউন সেট করুন', 'Set countdown')}</button>
          {exam.publishAt && <button className="btn ghost" type="button" onClick={()=>dataService.setPublishAt(exam.id,null)}>{t('বাতিল', 'Cancel')}</button>}
        </div>
        {exam.publishAt && <p className="notice-ok">{t('ফল প্রকাশের বাকি সময়:', 'Time until results:')} <b>{Math.floor(Math.max(0,Date.parse(exam.publishAt)-now)/86400000)}d {Math.floor((Math.max(0,Date.parse(exam.publishAt)-now)%86400000)/3600000)}h {Math.floor((Math.max(0,Date.parse(exam.publishAt)-now)%3600000)/60000)}m {Math.floor((Math.max(0,Date.parse(exam.publishAt)-now)%60000)/1000)}s</b></p>}
        <p className="muted">{t('ডেমো সংস্করণে নির্ধারিত সময়ে প্রকাশের জন্য অন্তত একটি পোর্টাল ট্যাব খোলা থাকতে হবে। বাস্তব স্বয়ংক্রিয় প্রকাশের জন্য সার্ভার ও ডেটাবেস প্রয়োজন।','In this demo, keep at least one portal tab open at release time. Production publishing requires a server and shared database.')}</p>
      </div>}
      <div className="card pad stack">
        <h3>{t('CSV দিয়ে একসঙ্গে নম্বর আপলোড','Bulk marks upload by CSV')}</h3>
        <p className="muted">{t('দুটি কলাম রাখুন: Roll, Marks। টেমপ্লেট ডাউনলোড করে নম্বর পূরণ করুন। সব সারি যাচাই না হলে কোনো নম্বর আপডেট হবে না।','Use two columns: Roll, Marks. Download the template and enter scores. The whole file is validated before any score is changed.')}</p>
        <div className="row gap">
          <button className="btn ghost" type="button" onClick={() => saveFile('fyc-marks-template-' + exam.id + '.csv',toCsv([['Roll','Marks'],...eligible.map(r => [r.roll,''])]))}>{t('CSV টেমপ্লেট ডাউনলোড','Download CSV template')}</button>
          <label className="btn" style={{cursor:'pointer'}}>{t('নম্বরের CSV আপলোড','Upload marks CSV')}<input hidden type="file" accept=".csv,text/csv" onChange={e => { void importMarks(e.target.files?.[0]); e.currentTarget.value=''; }} /></label>
        </div>
        {importMsg && <p className="notice-ok" role="status">{importMsg}</p>}
      </div>
      <p className="muted">{t(students.length + ' জনের মধ্যে ' + entered + ' জন যাচাইকৃত শিক্ষার্থীর নম্বর দেওয়া হয়েছে · ' + pending + ' জনের যাচাই বাকি · পূর্ণমান ' + exam.totalMarks, entered + ' verified marks entered out of ' + eligible.length + '; ' + pending + ' registrations pending verification · out of ' + exam.totalMarks)}{exam.published && ' · ' + t('প্রকাশিত: পরিবর্তন সাথে সাথে দেখা যাবে', 'Published: edits show immediately')}</p>
      <div className="table-wrap card">
        <table>
          <thead><tr><th>{t('রোল', 'Roll')}</th><th>{t('নাম', 'Name')}</th><th>{t('শ্রেণি', 'Class')}</th><th>{t('নম্বর', 'Marks')}</th></tr></thead>
          <tbody>
            {students.map((r) => (
              <tr key={r.roll}>
                <td><b>{r.roll}</b></td><td>{t(r.nameBn, r.nameEn)}</td><td>{num(r.cls)}</td>
                <td><input className="marks" aria-label={`Marks ${r.roll}`} type="number" min={0} max={exam.totalMarks} disabled={!r.verified} title={!r.verified ? t('আগে নিবন্ধন যাচাই করুন','Verify registration first') : ''} value={r.marks ?? ''} onChange={(e) => dataService.updateRegistration(r.roll, { marks: e.target.value === '' ? null : Math.min(exam.totalMarks, Math.max(0, Number(e.target.value))) })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!students.length && <p className="empty">{t('এই পরীক্ষায় কোনো নিবন্ধন নেই।', 'No registrations for this exam.')}</p>}
      </div>
    </div>
  );
}

const newExam = (): Exam => ({
  id: `exam-${uid()}`, title: L('', ''), summary: L('', ''), subjects: ['math'], level: 'district', classMin: 3, classMax: 10,
  regDeadline: today(), examDate: today(), time: '10:00', durationMin: 60, fee: 100, totalMarks: 100, syllabus: [],
  rules: dataService.get().exams[0]?.rules ?? [], includes: dataService.get().exams[0]?.includes ?? [], published: false,
});

function ExamsAdmin() {
  const { t, l, date } = useApp();
  const { exams } = useData();
  const [e, setE] = useState<Exam | null>(null);
  const [error, setError] = useState('');
  if (!e) return (
    <div className="stack">
      <div><button className="btn" onClick={() => { setError(''); setE(newExam()); }}>+ {t('নতুন পরীক্ষা', 'New exam')}</button></div>
      <ul className="list card">{exams.map((x) => (
        <li key={x.id} className="row between gap"><div><strong>{l(x.title)}</strong><br /><span className="muted">{date(x.examDate)} · ৳{x.fee}</span></div><button className="btn ghost sm" onClick={() => { setError(''); setE(x); }}>{t('সম্পাদনা', 'Edit')}</button></li>
      ))}</ul>
    </div>
  );
  const save = (ev: FormEvent) => {
    ev.preventDefault();
    if (e.classMin > e.classMax) return setError(t('শ্রেণির সীমা ঠিক করুন।', 'Lowest class is above the highest.'));
    if (e.regDeadline > e.examDate) return setError(t('নিবন্ধনের শেষ দিন পরীক্ষার আগে হতে হবে।', 'The deadline must not be after the exam date.'));
    if (!e.subjects.length) return setError(t('অন্তত একটি বিষয় দিন।', 'Pick at least one subject.'));
    dataService.saveExam(e);
    setE(null);
  };
  const n = (k: 'classMin' | 'classMax' | 'durationMin' | 'fee' | 'totalMarks', label: string, min: number, max: number) => (
    <Field label={label}><input type="number" required min={min} max={max} value={e[k]} onChange={(ev) => setE({ ...e, [k]: +ev.target.value })} /></Field>
  );
  return (
    <form className="card pad form" onSubmit={save}>
      <Field label={t('শিরোনাম (বাংলা)', 'Title (Bangla)')}><input required value={e.title.bn} onChange={(ev) => setE({ ...e, title: { ...e.title, bn: ev.target.value } })} /></Field>
      <Field label={t('শিরোনাম (ইংরেজি)', 'Title (English)')}><input required value={e.title.en} onChange={(ev) => setE({ ...e, title: { ...e.title, en: ev.target.value } })} /></Field>
      <Field wide label={t('বিবরণ (বাংলা)', 'Summary (Bangla)')}><textarea value={e.summary.bn} onChange={(ev) => setE({ ...e, summary: { ...e.summary, bn: ev.target.value } })} /></Field>
      <Field wide label={t('বিবরণ (ইংরেজি)', 'Summary (English)')}><textarea value={e.summary.en} onChange={(ev) => setE({ ...e, summary: { ...e.summary, en: ev.target.value } })} /></Field>
      <fieldset className="wide checkset"><legend>{t('বিষয়', 'Subjects')}</legend>{(Object.keys(SUBJECTS) as Subject[]).map((s) => (
        <label key={s}><input type="checkbox" checked={e.subjects.includes(s)} onChange={(ev) => setE({ ...e, subjects: ev.target.checked ? [...e.subjects, s] : e.subjects.filter((x) => x !== s) })} /> {l(SUBJECTS[s])}</label>
      ))}</fieldset>
      <Field label={t('পর্যায়', 'Level')}><select value={e.level} onChange={(ev) => setE({ ...e, level: ev.target.value as Exam['level'] })}><option value="district">{t('জেলা', 'District')}</option><option value="upazila">{t('উপজেলা', 'Upazila')}</option></select></Field>
      {n('classMin', t('সর্বনিম্ন শ্রেণি', 'Lowest class'), 3, 12)}
      {n('classMax', t('সর্বোচ্চ শ্রেণি', 'Highest class'), 3, 12)}
      <Field label={t('নিবন্ধনের শেষ দিন', 'Deadline')}><input type="date" required value={e.regDeadline} onChange={(ev) => setE({ ...e, regDeadline: ev.target.value })} /></Field>
      <Field label={t('পরীক্ষার তারিখ', 'Exam date')}><input type="date" required value={e.examDate} onChange={(ev) => setE({ ...e, examDate: ev.target.value })} /></Field>
      <Field label={t('সময়', 'Start time')}><input type="time" required value={e.time} onChange={(ev) => setE({ ...e, time: ev.target.value })} /></Field>
      {n('durationMin', t('মিনিট', 'Minutes'), 10, 300)}
      {n('fee', t('ফি (৳)', 'Fee (৳)'), 0, 10000)}
      {n('totalMarks', t('পূর্ণমান', 'Total marks'), 1, 1000)}
      <Field wide label={t('সিলেবাস (প্রতি লাইনে: বাংলা | English)', 'Syllabus (one per line: Bangla | English)')}>
        <textarea rows={4} defaultValue={e.syllabus.map((s) => `${s.bn} | ${s.en}`).join('\n')} onChange={(ev) => setE({ ...e, syllabus: ev.target.value.split('\n').filter((x) => x.trim()).map((x) => { const [bn, en] = x.split('|'); return L(bn.trim(), (en ?? bn).trim()); }) })} />
      </Field>
      {error && <p className="error wide" role="alert">{error}</p>}
      <div className="wide row gap"><button className="btn">{t('সংরক্ষণ', 'Save exam')}</button><button type="button" className="btn ghost" onClick={() => setE(null)}>{t('বাতিল', 'Cancel')}</button></div>
    </form>
  );
}

function Content() {
  const { t, l, date } = useApp();
  const data = useData();
  const [n, setN] = useState({ category: 'general' as NoticeCategory, titleBn: '', titleEn: '', bodyBn: '', bodyEn: '' });
  const [b, setB] = useState({ kind: 'paper' as 'paper' | 'syllabus', subject: 'math' as Subject, title: '', classes: '', content: '' });
  const [caption, setCaption] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <div className="stack">
      <form className="card pad form" onSubmit={(e) => {
        e.preventDefault();
        dataService.addNotice({ category: n.category, date: today(), title: L(n.titleBn || n.titleEn, n.titleEn || n.titleBn), body: L(n.bodyBn || n.bodyEn, n.bodyEn || n.bodyBn) });
        setN({ category: n.category, titleBn: '', titleEn: '', bodyBn: '', bodyEn: '' });
      }}>
        <h3 className="wide">{t('নোটিশ দিন', 'Post a notice')}</h3>
        <Field label={t('ধরন', 'Category')}><select value={n.category} onChange={(e) => setN({ ...n, category: e.target.value as NoticeCategory })}>{Object.entries(NOTICE_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{t(...v)}</option>)}</select></Field>
        <Field label={t('শিরোনাম (বাংলা)', 'Title (Bangla)')}><input required value={n.titleBn} onChange={(e) => setN({ ...n, titleBn: e.target.value })} /></Field>
        <Field label={t('শিরোনাম (ইংরেজি)', 'Title (English)')}><input value={n.titleEn} onChange={(e) => setN({ ...n, titleEn: e.target.value })} /></Field>
        <Field wide label={t('বিস্তারিত (বাংলা)', 'Body (Bangla)')}><textarea required value={n.bodyBn} onChange={(e) => setN({ ...n, bodyBn: e.target.value })} /></Field>
        <Field wide label={t('বিস্তারিত (ইংরেজি)', 'Body (English)')}><textarea value={n.bodyEn} onChange={(e) => setN({ ...n, bodyEn: e.target.value })} /></Field>
        <div className="wide"><button className="btn">{t('প্রকাশ', 'Publish notice')}</button></div>
      </form>
      <ul className="list card">{data.notices.map((x) => <li key={x.id} className="row between gap"><div><strong>{l(x.title)}</strong><br /><span className="muted">{date(x.date)}</span></div><Delete onConfirm={() => dataService.deleteNotice(x.id)} /></li>)}</ul>

      <form className="card pad form" onSubmit={(e) => {
        e.preventDefault();
        dataService.addBankItem({ kind: b.kind, subject: b.subject, title: L(b.title, b.title), classes: b.classes, year: Number(today().slice(0, 4)), content: b.content });
        setB({ ...b, title: '', classes: '', content: '' });
      }}>
        <h3 className="wide">{t('প্রশ্নব্যাংকে যোগ করুন', 'Add to question bank')}</h3>
        <Field label={t('ধরন', 'Type')}><select value={b.kind} onChange={(e) => setB({ ...b, kind: e.target.value as 'paper' })}><option value="paper">{t('প্রশ্নপত্র', 'Past paper')}</option><option value="syllabus">{t('সিলেবাস', 'Syllabus')}</option></select></Field>
        <Field label={t('বিষয়', 'Subject')}><select value={b.subject} onChange={(e) => setB({ ...b, subject: e.target.value as Subject })}>{(Object.keys(SUBJECTS) as Subject[]).map((s) => <option key={s} value={s}>{l(SUBJECTS[s])}</option>)}</select></Field>
        <Field label={t('শিরোনাম', 'Title')}><input required value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} /></Field>
        <Field label={t('শ্রেণি', 'Classes')}><input required value={b.classes} onChange={(e) => setB({ ...b, classes: e.target.value })} placeholder="6–8" /></Field>
        <Field wide label={t('বিষয়বস্তু', 'Content')}><textarea required rows={4} value={b.content} onChange={(e) => setB({ ...b, content: e.target.value })} /></Field>
        <div className="wide"><button className="btn">{t('যোগ করুন', 'Add item')}</button></div>
      </form>
      <ul className="list card">{data.bank.map((x) => <li key={x.id} className="row between gap"><strong>{l(x.title)}</strong><Delete onConfirm={() => dataService.deleteBankItem(x.id)} /></li>)}</ul>

      <div className="card pad stack">
        <h3>{t('গ্যালারিতে ছবি', 'Gallery photos')}</h3>
        <input aria-label={t('ক্যাপশন', 'Caption')} placeholder={t('আগে ক্যাপশন লিখুন', 'Type a caption first')} value={caption} onChange={(e) => setCaption(e.target.value)} />
        <input type="file" accept="image/*" disabled={!caption.trim()} onChange={async (e) => {
          const input = e.target, file = input.files?.[0];
          if (!file) return;
          try {
            dataService.addGallery({ caption: L(caption, caption), image: await resizeImage(file, 900) });
            setCaption('');
            setMsg(dataService.hasPersistError() ? t('ব্রাউজারের জায়গা শেষ; ছবিটি সংরক্ষিত হয়নি।', 'Browser storage is full, so the photo was not saved.') : '');
          } catch { setMsg(t('ছবিটি পড়া যায়নি।', 'Could not read that image.')); }
          input.value = '';
        }} />
        {msg && <p className="error">{msg}</p>}
        <div className="chips">{data.gallery.map((g) => <span key={g.id} className="chip">{l(g.caption)} <Delete onConfirm={() => dataService.deleteGallery(g.id)} /></span>)}</div>
      </div>
    </div>
  );
}

export default function Admin() {
  const { t } = useApp();
  const [authed, setAuthed] = useState(() => { const localPreview = location.hostname === 'localhost' || location.hostname === '127.0.0.1'; if (!localPreview) return false; try { return sessionStorage.getItem('fyc-admin') === '1'; } catch { return false; } });
  const [tab, setTab] = useState<Tab>('overview');
  const [reset, setReset] = useState(false);
  const login = (on: boolean) => {
    try { sessionStorage.setItem('fyc-admin', on ? '1' : '0'); } catch { /* session only */ }
    setAuthed(on);
  };
  if (!authed) {
    const localPreview = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    return (
      <>
        <PageHead title={t('অ্যাডমিন প্যানেল', 'Admin Panel')} sub={t('শুধু অনুমোদিত আয়োজকদের জন্য', 'For authorised organisers')} />
        <div className="wrap section narrow">
          <div className="card pad stack">
            <p>{t('নিরাপত্তার কারণে প্রকাশিত ওয়েবসাইটে অ্যাডমিন ড্যাশবোর্ড বন্ধ রাখা হয়েছে। বর্তমানে ডেটা শুধু এই ব্রাউজারে থাকে; কোনো লগইন নিরাপত্তা বা কেন্দ্রীয় ডেটাবেস নেই। Firebase/Supabase Authentication ও Database যুক্ত করে সার্ভার-সাইড অনুমতি চালু না করা পর্যন্ত এখানে বাস্তব শিক্ষার্থী/পেমেন্টের তথ্য নেবেন না।', 'The admin dashboard is disabled on the public website for safety. Data currently lives only in this browser; there is no real login security or shared database. Do not collect real student or payment data until server-side authentication and a shared database are implemented.')}</p>
            {localPreview && <button className="btn lg" onClick={() => login(true)}>{t('লোকাল ডেমো অ্যাডমিন খুলুন', 'Open local demo admin')}</button>}
            <p className="muted">{t('এটি একটি প্রোটোটাইপ—প্রকাশের আগে প্রকৃত ডেটাবেস, অনুমতি, ব্যাকআপ ও গোপনীয়তা ব্যবস্থা প্রয়োজন।', 'This is a prototype. A real database, access control, backups and privacy controls are required before operational use.')}</p>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <PageHead title={t('অ্যাডমিন প্যানেল', 'Admin Panel')} sub={t('তথ্য শুধু এই ব্রাউজারে সংরক্ষিত হয়।', 'Data is stored in this browser only.')}>
        <div className="row gap">
          <button className="btn ghost sm" onClick={() => login(false)}>{t('বের হন', 'Sign out')}</button>
          <button className="btn danger sm" onBlur={() => setReset(false)} onClick={() => { if (reset) { dataService.reset(); setReset(false); } else setReset(true); }}>
            {reset ? t('সব পরিবর্তন মুছে যাবে, নিশ্চিত?', 'This erases all changes. Confirm?') : t('নমুনা ডেটা রিসেট', 'Reset sample data')}
          </button>
        </div>
      </PageHead>
      <div className="wrap section">
        <Tabs value={tab} onChange={setTab} items={[['overview', t('সারসংক্ষেপ', 'Overview')], ['students', t('নিবন্ধন', 'Registrations')], ['seats', t('আসন বিন্যাস', 'Seat plan')], ['marks', t('নম্বর ও ফল', 'Marks & results')], ['exams', t('পরীক্ষা', 'Exams')], ['content', t('নোটিশ ও রিসোর্স', 'Notices & resources')]]} />
        {{ overview: <Overview />, students: <Students />, seats: <Seats />, marks: <Marks />, exams: <ExamsAdmin />, content: <Content /> }[tab]}
      </div>
    </>
  );
}
