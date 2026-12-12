
import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useCloudExams } from '../lib/cloudExams';
import { useApp, useData, go, statusOf, today } from '../lib/app';
import { ExamCard, Tabs } from '../components/ui';
import { SUBJECTS, UPAZILAS, type Subject, type Exam } from '../services/dataService';

export function SubjectFilter({value,onChange}:{value:Subject|'all';onChange:(v:Subject|'all')=>void}) {
 const {t,l}=useApp(); return <Tabs value={value} onChange={onChange} items={ [['all',t('সব','All')],...(Object.keys(SUBJECTS) as Subject[]).map(s=>[s,l(SUBJECTS[s])] as [Subject,string])] }/>;
}
const order={open:0,closed:1,upcoming:2,results:3};
export const sortExams=(list:Exam[])=>[...list].sort((a,b)=>order[statusOf(a)]-order[statusOf(b)]||a.regDeadline.localeCompare(b.regDeadline));
export function FlagshipEvent(){
 const {t,l,date,time}=useApp(); const ev=useData().events.find(e=>e.flagship); if(!ev)return null;
 return <section className="spotlight"><div className="wrap spot-grid"><div><span className="pill pill-gold">{t('বিশেষ আয়োজন','Featured event')}</span><h2>{l(ev.title)}</h2><p>{l(ev.overview)}</p><ul className="checks">{ev.highlights.map(h=><li key={h.en}>{l(h)}</li>)}</ul></div><aside className="card ticket"><dl><div><dt>{t('তারিখ','Date')}</dt><dd>{date(ev.date)}</dd></div><div><dt>{t('সময়','Time')}</dt><dd>{time(ev.time)}</dd></div><div><dt>{t('স্থান','Venue')}</dt><dd>{l(ev.venue)}</dd></div></dl><button className="btn block" disabled={ev.date<today()} onClick={()=>go(`events.${ev.id}`)}>{t('বিস্তারিত দেখুন','Explore event')} →</button></aside></div></section>;
}
function NextInitiative(){
 const [event,setEvent]=useState<any>(null);
 useEffect(()=>{
  if(!db)return;
  return onSnapshot(query(collection(db,'events'),where('flagship','==',true),where('active','==',true),limit(1)),snap=>setEvent(snap.empty?null:{id:snap.docs[0].id,...snap.docs[0].data()}));
 },[]);
 const title=event?.title?.bn||event?.title?.en||'পরবর্তী উদ্যোগ শীঘ্রই ঘোষণা করা হবে';
 const description=event?.overview?.bn||event?.overview?.en||'Feni Youth Club-এর পরবর্তী অলিম্পিয়াড, বৃত্তি পরীক্ষা ও সামাজিক কার্যক্রমের আপডেট এখানে প্রকাশ করা হবে।';
 return <section className="initiative-hero"><div className="initiative-glow glow-a"/><div className="initiative-glow glow-b"/><div className="wrap initiative-content"><span className="initiative-kicker">FYC · NEXT INITIATIVE</span><span className="initiative-label">পরবর্তী উদ্যোগ</span><h1>{title}</h1><p>{description}</p><div className="initiative-meta">{event?.date&&<span>📅 {event.date}</span>}{event?.time&&<span>◷ {event.time}</span>}{event?.venue?.bn&&<span>⌖ {event.venue.bn}</span>}</div><div className="hero-actions"><button className="btn lg" onClick={()=>{location.hash=event?.id?'events.'+event.id:'events';}}>বিস্তারিত দেখুন ↗</button><button className="btn lg initiative-ghost" onClick={()=>{location.hash='register';}}>শিক্ষার্থী নিবন্ধন</button></div></div><div className="initiative-orbit orbit-a"/><div className="initiative-orbit orbit-b"/><div className="initiative-index">01 <span>/ FYC</span></div></section>;
}

export default function Home(){
 const {t,l,num,date}=useApp(); const data=useData(); const cloudExams=useCloudExams(); const [subject,setSubject]=useState<Subject|'all'>('all');
 const cloudIds=new Set(cloudExams.map(e=>e.id)); const allExams=[...data.exams.filter(e=>!cloudIds.has(e.id)),...cloudExams];
 const exams=sortExams(allExams).filter(e=>subject==='all'||e.subjects.includes(subject)); const openCount=allExams.filter(e=>statusOf(e)==='open').length;
 return <><NextInitiative/>
  <section className="hero"><div className="wrap hero-grid"><div className="hero-copy"><span className="eyebrow">FENI YOUTH CLUB · FYC</span><h1>{t('শিখি। সেবা করি। একসাথে এগিয়ে যাই।','Learn. Serve. Grow. Together.')}</h1><p>{t('শিক্ষা, মেধা বিকাশ, স্বেচ্ছাসেবা ও সমাজের ইতিবাচক পরিবর্তনে তরুণদের একসাথে কাজ করার একটি উদ্যোগ।','A youth-led space for education, personal growth, volunteering and positive community change.')}</p><div className="hero-actions"><button className="btn lg" onClick={()=>go('community')}>{t('আমাদের কার্যক্রম','Explore our work')} →</button><button className="btn lg alt" onClick={()=>go('exams')}>{t('পরীক্ষা দেখুন','Explore exams')}</button></div><div className="hero-trust"><span>✦ {t('শিক্ষা','Education')}</span><span>✦ {t('সমাজসেবা','Social service')}</span><span>✦ {t('যুব নেতৃত্ব','Youth leadership')}</span></div></div><div className="hero-visual"><div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div><div className="hero-visual-mark">FYC<span>✦</span></div><div className="hero-visual-caption">{t('For Your Community','For Your Community')}</div><div className="hero-floating f-one">📚 <span>{t('শিক্ষা','Learn')}</span></div><div className="hero-floating f-two">🤝 <span>{t('সেবা','Serve')}</span></div><div className="hero-floating f-three">🌱 <span>{t('উন্নয়ন','Grow')}</span></div></div></div><div className="wrap hero-location"><span>{t('ফেনী, বাংলাদেশ','Feni, Bangladesh')}</span><span>{UPAZILAS.map(u=>l(u.name)).join(' · ')}</span></div></section>
  <section className="wrap section dashboard-section"><div className="section-head"><div><span className="eyebrow">{t('এক নজরে','AT A GLANCE')}</span><h2>{t('একসাথে শেখা, একসাথে এগোনো','A community that learns together')}</h2></div><span className="muted">{t('FYC পোর্টাল','FYC Portal')}</span></div><div className="stats dashboard-stats"><div><span className="stat-icon">📘</span><b>{num(allExams.length)}</b><small>{t('পরীক্ষা ও আয়োজন','Exams & programmes')}</small></div><div><span className="stat-icon">📅</span><b>{num(data.events.length)}</b><small>{t('ইভেন্ট ও কার্যক্রম','Events & activities')}</small></div><div><span className="stat-icon">🧭</span><b>০৪</b><small>{t('কর্মসূচির ক্ষেত্র','Programme areas')}</small></div><div><span className="stat-icon">🌿</span><b>{num(openCount)}</b><small>{t('নিবন্ধন খোলা','Open registrations')}</small></div></div></section>
  <section className="wrap section"><div className="section-head"><div><span className="eyebrow">{t('শিখুন ও দক্ষতা বাড়ান','LEARN & DEVELOP')}</span><h2>{t('আপনার জন্য যা আছে','Explore the portal')}</h2></div></div><div className="feature-grid"><button className="feature-tile" onClick={()=>go('exams')}><span>📝</span><b>{t('পরীক্ষা ও অলিম্পিয়াড','Exams & Olympiads')}</b><small>{t('মেধা যাচাই ও অনুশীলন','Challenges and practice')}</small><i>↗</i></button><button className="feature-tile" onClick={()=>go('mock')}><span>⏱️</span><b>{t('সময় ধরে মক টেস্ট','Timed mock tests')}</b><small>{t('নিজেকে যাচাই করুন','Test your knowledge')}</small><i>↗</i></button><button className="feature-tile" onClick={()=>go('community')}><span>🤝</span><b>{t('সমাজসেবা ও কমিউনিটি','Community & service')}</b><small>{t('মানুষের পাশে দাঁড়ান','Make a difference')}</small><i>↗</i></button><button className="feature-tile" onClick={()=>go('events')}><span>🌱</span><b>{t('ইভেন্ট ও ক্যাম্প','Events & camps')}</b><small>{t('একসাথে অংশ নিন','Take part together')}</small><i>↗</i></button></div></section>
  <section className="wrap section"><div className="section-head"><div><span className="eyebrow">{t('পরীক্ষার তালিকা','EXAM CENTRE')}</span><h2>{t('অলিম্পিয়াড ও পরীক্ষা','Olympiads & exams')}</h2></div><a href="#exams">{t('সব দেখুন','View all')} →</a></div><SubjectFilter value={subject} onChange={setSubject}/><div className="grid">{exams.slice(0,3).map(e=><ExamCard key={e.id} exam={e}/>)}</div>{!exams.length&&<p className="empty">{t('এই বিভাগে এখন কোনো পরীক্ষা নেই।','No exams in this category yet.')}</p>}</section>
  <FlagshipEvent/>
  <section className="wrap section"><div className="section-head"><div><span className="eyebrow">{t('সর্বশেষ আপডেট','LATEST UPDATES')}</span><h2>{t('নোটিশ বোর্ড','Notice board')}</h2></div><a href="#events">{t('সব নোটিশ','All notices')} →</a></div><ul className="list card">{data.notices.slice(0,4).map(n=><li key={n.id}><a href="#events"><span className="muted">{date(n.date)}</span><strong>{l(n.title)}</strong></a></li>)}</ul></section>
 </>;
}
