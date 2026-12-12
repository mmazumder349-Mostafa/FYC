import { useState, type FormEvent } from 'react';
import { useApp, useData } from '../lib/app';
import { Field, PageHead } from '../components/ui';
import { dataService, normalizeMobile, normalizeRoll, CENTERS, UPAZILAS } from '../services/dataService';

export default function SeatPlan() {
  const { t, l } = useApp();
  const data = useData();
  const [roll, setRoll] = useState('');
  const [mobile, setMobile] = useState('');
  const [asked, setAsked] = useState(false);
  const [error, setError] = useState('');
  const student = asked ? data.registrations.find(r => r.roll === normalizeRoll(roll) && r.mobile === normalizeMobile(mobile)) : undefined;
  const exam = student ? data.exams.find(e => e.id === student.examId) : undefined;
  const seat = student ? dataService.seatFor(student) : undefined;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setAsked(true);
    setError('');
  };
  return <>
    <PageHead title={t('পরীক্ষার আসন বিন্যাস','Examination seat plan')} sub={t('রোল নম্বর ও নিবন্ধনের মোবাইল দিয়ে নিজের কক্ষ খুঁজুন।','Find your room using your roll and registration mobile number.')} />
    <div className="wrap section narrow">
      <form className="card pad form" onSubmit={submit}>
        <Field wide label={t('পরীক্ষার রোল নম্বর','Exam roll number')}><input required value={roll} onChange={e=>{setRoll(e.target.value);setAsked(false);}} placeholder="FYC-YYYY-1001"/></Field>
        <Field wide label={t('নিবন্ধনের মোবাইল নম্বর','Registration mobile number')}><input required inputMode="tel" value={mobile} onChange={e=>{setMobile(e.target.value);setAsked(false);}} placeholder="01XXXXXXXXX"/></Field>
        <div className="wide"><button className="btn block">{t('আসন বিন্যাস খুঁজুন','Find seat plan')}</button></div>
      </form>
      {asked && !student && <p className="notice-warn" role="alert">{t('তথ্য মেলেনি। রোল ও মোবাইল নম্বর যাচাই করুন।','No matching registration. Check the roll and mobile number.')}</p>}
      {student && exam && <section className="card pad stack" aria-live="polite">
        <span className="pill pill-results">{t('নিবন্ধন পাওয়া গেছে','Registration found')}</span>
        <h2>{student.nameBn || student.nameEn}</h2>
        <p className="muted">{student.roll} · {l(exam.title)}</p>
        <div className="seat-result">
          <div><small>{t('পরীক্ষাকেন্দ্র','Exam centre')}</small><strong>{l(CENTERS.find(c=>c.id===student.center)?.name ?? {bn:student.center,en:student.center})}</strong></div>
          <div><small>{t('কক্ষ নম্বর','Room number')}</small><strong>{seat?.room || t('এখনো বরাদ্দ হয়নি','Not assigned yet')}</strong></div>
          <div><small>{t('উপজেলা','Upazila')}</small><strong>{l(UPAZILAS.find(u=>u.id===student.upazila)?.name ?? {bn:student.upazila,en:student.upazila})}</strong></div>
          <div><small>{t('পরীক্ষার তারিখ ও সময়','Exam date & time')}</small><strong>{exam.examDate} · {exam.time}</strong></div>
        </div>
        {!seat && <p className="muted">{t('আয়োজকরা আসন বরাদ্দ করলে এখানে দেখা যাবে।','Your room will appear here once organisers assign it.')}</p>}
      </section>}
    </div>
  </>;
}
