import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, query, where, limit } from 'firebase/firestore';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, db } from '../firebase';
import { useApp, go } from '../lib/app';
import { PageHead } from '../components/ui';
import { rollNumber } from '../services/dataService';

export default function SeatPlan(){
 const {t,num}=useApp();
 const [user,setUser]=useState<User|null>(null);
 const [rows,setRows]=useState<any[]>([]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>auth?onAuthStateChanged(auth,setUser):undefined,[]);
 useEffect(()=>{
  const firestore=db;if(!firestore||!user)return;
  let live=true;setBusy(true);setError('');
  getDocs(query(collection(firestore,'registrations'),where('uid','==',user.uid),limit(20)))
   .then(async snap=>{
    if(!live)return;
    const regs=snap.docs.map(d=>({id:d.id,...d.data()}));
    const plans=await getDocs(query(collection(firestore,'seatPlans'),where('active','==',true)));
    const seats=plans.docs.map(d=>({id:d.id,...d.data()}));
    const merged=regs.map((r:any)=>{
     const seat=seats.find((s:any)=>s.examId===r.examId&&rollNumber(r.roll)>=Number(s.from)&&rollNumber(r.roll)<=Number(s.to));
     return {...r,seat};
    });
    if(live)setRows(merged);
   })
   .catch(e=>live&&setError(e.message||'Could not load registration details.'))
   .finally(()=>live&&setBusy(false));
  return()=>{live=false;};
 },[user]);
 const assigned=useMemo(()=>rows.filter(r=>r.seat).length,[rows]);
 return <>
  <PageHead title={t('শিক্ষার্থী ড্যাশবোর্ড','Student Dashboard')} sub={t('আপনার পরীক্ষা, নিবন্ধন, আসন পরিকল্পনা ও শেখার সুযোগ এক জায়গায়।','Your exams, registrations, seat plans and learning resources in one place.')}/>
  <div className="wrap section student-dashboard">
   {!user?<div className="student-welcome">
    <div><span className="eyebrow">{t('FYC STUDENT PORTAL','FYC STUDENT PORTAL')}</span><h2>{t('আপনার শেখার যাত্রা শুরু করুন','Your learning journey starts here')}</h2><p>{t('নিজের নিবন্ধন, পরীক্ষার আসন ও ব্যক্তিগত তথ্য দেখতে শিক্ষার্থী অ্যাকাউন্টে প্রবেশ করুন।','Sign in to your student account to view your registrations, exam seats and personal information.')}</p></div>
    <button className="btn lg" onClick={()=>go('register')}>{t('শিক্ষার্থী লগইন','Student sign in')} ↗</button>
   </div>:<>
    <div className="student-welcome">
     <div><span className="eyebrow">{t('WELCOME BACK','WELCOME BACK')}</span><h2>{t('স্বাগতম','Welcome')}{user.displayName?(', '+user.displayName):''}</h2><p>{t('আপনার FYC শিক্ষার্থী পোর্টালের সংক্ষিপ্ত চিত্র।','Here is an overview of your FYC student portal.')}</p></div>
     <span className="student-avatar" aria-hidden="true">{(user.displayName||user.email||'S').slice(0,1).toUpperCase()}</span>
    </div>
    <div className="student-overview">
     <article className="student-metric"><span>📝</span><b>{num(rows.length)}</b><small>{t('নিবন্ধিত পরীক্ষা','Registered exams')}</small></article>
     <article className="student-metric"><span>📍</span><b>{num(assigned)}</b><small>{t('আসন বরাদ্দ হয়েছে','Seats assigned')}</small></article>
     <article className="student-metric"><span>⏳</span><b>{num(rows.length-assigned)}</b><small>{t('আসন অপেক্ষমাণ','Seat pending')}</small></article>
    </div>
    <div className="student-quick-grid">
     <a className="student-quick-card" href="#exams"><span>∑</span><strong>{t('অলিম্পিয়াড ও পরীক্ষা','Olympiads & Exams')}</strong><small>{t('চলমান ও আসন্ন পরীক্ষা দেখুন','Explore current and upcoming exams')}</small><b>↗</b></a>
     <a className="student-quick-card" href="#results"><span>🏅</span><strong>{t('ফলাফল','Results')}</strong><small>{t('প্রকাশিত ফলাফল যাচাই করুন','Check published results')}</small><b>↗</b></a>
     <a className="student-quick-card" href="#mock"><span>✎</span><strong>{t('মক টেস্ট','Mock tests')}</strong><small>{t('নিজেকে অনুশীলনে যাচাই করুন','Practice and assess your skills')}</small><b>↗</b></a>
     <a className="student-quick-card" href="#articles"><span>▤</span><strong>{t('আর্টিকেল ও রিসোর্স','Articles & Resources')}</strong><small>{t('গণিত ও যুক্তির লেখা পড়ুন','Read about mathematics and logic')}</small><b>↗</b></a>
    </div>
   </>}
   <div className="student-section-head"><div><span className="eyebrow">{t('MY ACTIVITY','MY ACTIVITY')}</span><h2>{t('আমার নিবন্ধন ও আসন পরিকল্পনা','My registrations & seat plans')}</h2></div><span className="student-count">{num(rows.length)} {t('টি পরীক্ষা','exams')}</span></div>
   {!user?<div className="card pad student-empty"><span>🔐</span><strong>{t('ব্যক্তিগত তথ্য দেখতে লগইন করুন','Sign in to view your personal information')}</strong><p>{t('শিক্ষার্থী অ্যাকাউন্টে প্রবেশ করলে আপনার নিবন্ধিত পরীক্ষাগুলো এখানে দেখা যাবে।','Your registered exams will appear here after you sign in.')}</p><button className="btn ghost" onClick={()=>go('register')}>{t('লগইন পেজে যান','Go to sign in')}</button></div>:busy?<p className="muted">{t('তথ্য লোড হচ্ছে…','Loading your information…')}</p>:error?<p className="error" role="alert">{error}</p>:!rows.length?<div className="card pad student-empty"><span>📚</span><strong>{t('আপনার কোনো নিবন্ধিত পরীক্ষা পাওয়া যায়নি।','No registered exams were found for your account.')}</strong><p>{t('অলিম্পিয়াড ও পরীক্ষা পেজ থেকে চলমান আয়োজনগুলো দেখতে পারেন।','Explore available competitions from the Olympiads & Exams page.')}</p><a className="btn ghost" href="#exams">{t('পরীক্ষা দেখুন','Explore exams')}</a></div>:<div className="student-registration-list">{rows.map((r:any)=><article className="card pad student-registration" key={r.id}><div className="student-registration-top"><div><span className="eyebrow">{t('REGISTRATION','REGISTRATION')}</span><h3>{r.examTitle||r.examId}</h3><p className="muted">{r.roll} · {r.school}</p></div><span className={r.seat?'pill pill-open':'pill pill-upcoming'}>{r.seat?t('আসন বরাদ্দ','Seat assigned'):t('অপেক্ষমাণ','Pending')}</span></div><div className="seat-result"><div><small>{t('কক্ষ নম্বর','Room')}</small><strong>{r.seat?.room||t('এখনো নির্ধারিত নয়','Not assigned yet')}</strong></div><div><small>{t('পরীক্ষাকেন্দ্র','Centre')}</small><strong>{r.seat?.center||t('নির্ধারিত নয়','Not assigned')}</strong></div></div></article>)}</div>}
  </div>
 </>;
}
