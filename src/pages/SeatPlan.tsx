import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, limit } from 'firebase/firestore';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, db } from '../firebase';
import { useApp, go } from '../lib/app';
import { PageHead } from '../components/ui';
import { normalizeRoll, rollNumber } from '../services/dataService';

export default function SeatPlan(){
 const {t,num}=useApp(); const [user,setUser]=useState<User|null>(null); const [rows,setRows]=useState<any[]>([]); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 useEffect(()=>auth?onAuthStateChanged(auth,setUser):undefined,[]);
 useEffect(()=>{const firestore=db;if(!firestore||!user)return;let live=true;setBusy(true);getDocs(query(collection(firestore,'registrations'),where('uid','==',user.uid),limit(20))).then(async snap=>{if(!live)return;const regs=snap.docs.map(d=>({id:d.id,...d.data()}));const plans=await getDocs(query(collection(firestore,'seatPlans'),where('active','==',true)));const seats=plans.docs.map(d=>({id:d.id,...d.data()}));const merged=regs.map((r:any)=>{const seat=seats.find((s:any)=>s.examId===r.examId&&rollNumber(r.roll)>=Number(s.from)&&rollNumber(r.roll)<=Number(s.to));return {...r,seat};});if(live)setRows(merged);}).catch(e=>live&&setError(e.message||'Could not load seat plans.')).finally(()=>live&&setBusy(false));return()=>{live=false;};},[user]);
 return <><PageHead title={t('পরীক্ষার আসন বিন্যাস','Examination seat plan')} sub={t('লগইন করে আপনার নিবন্ধিত পরীক্ষার কক্ষ ও কেন্দ্র দেখুন।','Sign in to view the room and centre for your registered exams.')}/><div className="wrap section narrow">{!user?<div className="card pad stack"><p>{t('নিজের আসন বিন্যাস দেখতে প্রথমে শিক্ষার্থী অ্যাকাউন্টে লগইন করুন।','Sign in to your student account to view your seat plan.')}</p><button className="btn" onClick={()=>go('register')}>{t('শিক্ষার্থী লগইন','Student login')}</button></div>:busy?<p className="muted">{t('তথ্য লোড হচ্ছে…','Loading…')}</p>:error?<p className="error">{error}</p>:!rows.length?<p className="empty">{t('আপনার কোনো নিবন্ধিত পরীক্ষা পাওয়া যায়নি।','No registered exams were found for your account.')}</p>:rows.map((r:any)=><article className="card pad stack" key={r.id}><h3>{r.examTitle||r.examId}</h3><p>{r.roll} · {r.school}</p>{r.seat?<div className="seat-result"><div><small>{t('কক্ষ নম্বর','Room')}</small><strong>{r.seat.room}</strong></div><div><small>{t('পরীক্ষাকেন্দ্র','Centre')}</small><strong>{r.seat.center||t('নির্ধারিত','Assigned')}</strong></div></div>:<p className="muted">{t('আসন এখনো বরাদ্দ করা হয়নি।','A seat has not been assigned yet.')}</p>}</article>)}</div></>;
}
