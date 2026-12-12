
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, useApp, useRoute } from './lib/app';
import { ORG } from './config';
import { UPAZILAS, dataService } from './services/dataService';
import Home from './pages/Home';
import Exams, { ExamDetail } from './pages/Exams';
import Register from './pages/Register';
import Apply from './pages/Apply';
import AdminPortal from './pages/AdminPortal';
import Mock from './pages/Mock';
import Results from './pages/Results';
import SeatPlan from './pages/SeatPlan';
import Events from './pages/Events';
import Admin from './pages/Admin';
import Info from './pages/Info';
import Community from './pages/Community';
import './styles.css';

function Logo() {
  return <a href="#home" className="logo"><span className="logo-mark" aria-hidden="true">✦</span><div><strong>FYC</strong><small>For Your Community</small></div></a>;
}
function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
    results: 'M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5',
    about: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 11v6 M12 7h.01',
    gallery: 'M3 5h18v14H3z M7 15l3-3 3 3 3-5 3 5',
    exams: 'M8 3h8l3 3v15H5V3z M8 11h8 M8 15h8',
    community: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name] || paths.home} /></svg>;
}
function BottomNav({ current, t }: { current: string; t: (bn: string, en: string) => string }) {
  const items = [
    { id: 'home', label: t('হোম', 'Home'), icon: 'home' },
    { id: 'results', label: t('ফলাফল', 'Results'), icon: 'results' },
    { id: 'seatplan', label: t('আসন', 'Seats'), icon: 'exams' },
    { id: 'community', label: t('সম্পর্কে', 'About'), icon: 'about' },
    { id: 'events', label: t('গ্যালারি', 'Gallery'), icon: 'gallery' },
  ];
  return <nav className="mobile-dock no-print" aria-label="মোবাইল নেভিগেশন">{items.map(item => <a key={item.id} href={`#${item.id}`} className={current === item.id || (item.id === 'community' && current === 'contact') || (item.id === 'events' && current.startsWith('event')) ? 'active' : ''} aria-current={current === item.id ? 'page' : undefined}><span className="dock-icon"><Icon name={item.icon}/></span><span>{item.label}</span></a>)}</nav>;
}
function ProductionNotice({ kind }: { kind: 'registration' | 'results' | 'seatplan' }) {
  const { t } = useApp();
  const title = kind === 'registration'
    ? t('অনলাইন নিবন্ধন সাময়িক বন্ধ', 'Online registration is temporarily disabled')
    : kind === 'results'
      ? t('ফলাফল যাচাই সাময়িক বন্ধ', 'Public result lookup is temporarily disabled')
      : t('আসন বিন্যাস সাময়িক বন্ধ', 'Public seat-plan lookup is temporarily disabled');
  return <section className="wrap section narrow"><div className="card pad stack"><span className="pill pill-gold">{t('ডেমো সংস্করণ', 'Demo version')}</span><h2>{title}</h2><p>{t('এই প্রোটোটাইপে তথ্য শুধু আপনার নিজের ব্রাউজারে থাকে; FYC আয়োজকদের কাছে পৌঁছায় না। নিরাপদ কেন্দ্রীয় ডেটাবেস ও অনুমোদিত লগইন তৈরি না হওয়া পর্যন্ত সুবিধাটি বন্ধ।', 'This prototype stores data only in your browser; it does not reach FYC organisers. This feature remains disabled until secure shared storage and authorised login are implemented.')}</p><a className="btn ghost" href="#home">{t('হোমে ফিরে যান', 'Back to home')}</a></div></section>;
}
function App() {
  const { t, l, lang, setLang } = useApp(); const { page, param } = useRoute(); const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [page, param]);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nodes = document.querySelectorAll<HTMLElement>('.section, .spotlight, .feature-tile, .exam-card, .event');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: '0px 0px -28px 0px' });
    nodes.forEach(node => { node.classList.add('scroll-reveal'); observer.observe(node); });
    return () => observer.disconnect();
  }, [page, param]);
  useEffect(() => {
    const timer = window.setInterval(() => dataService.publishDueExams(), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const nav: [string, string][] = [['home', t('হোম', 'Home')], ['exams', t('পরীক্ষা', 'Exams')], ['mock', t('মক টেস্ট', 'Mock Test')], ['seatplan', t('আসন বিন্যাস', 'Seat plan')], ['events', t('ইভেন্ট', 'Events')], ['community', t('সমাজসেবা', 'Community')], ['admin', t('অ্যাডমিন', 'Admin')]];
  const current = page === 'exam' ? 'exams' : page;
  return <>
    <header className="top no-print"><div className="wrap top-row"><Logo/><nav className={menu ? 'open' : ''} aria-label="Main">{nav.map(([id,label])=><a key={id} href={`#${id}`} aria-current={current===id?'page':undefined}>{label}</a>)}</nav><div className="row gap"><div className="lang" role="group" aria-label="Language"><button className={lang==='bn'?'on':''} aria-pressed={lang==='bn'} onClick={()=>setLang('bn')}>বাংলা</button><button className={lang==='en'?'on':''} aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button></div><button className="burger" aria-expanded={menu} aria-label={t('মেনু','Menu')} onClick={()=>setMenu(!menu)}>{menu?'✕':'☰'}</button></div></div></header>
    <main>{page==='exams'?<Exams/>:page==='exam'?<ExamDetail key={param} id={param}/>:page==='register'?<Apply/>:page==='mock'?<Mock/>:page==='seatplan'?((location.hostname==='localhost'||location.hostname==='127.0.0.1')?<SeatPlan/>:<ProductionNotice kind="seatplan"/>):page==='results'?((location.hostname==='localhost'||location.hostname==='127.0.0.1')?<Results/>:<ProductionNotice kind="results"/>):page==='events'?<Events key={param} param={param}/>:page==='community'?<Community/>:page==='admin'?<AdminPortal/>:page==='faq'||page==='privacy'||page==='terms'||page==='contact'?<Info page={page}/>:<Home/>}</main>
    <footer className="no-print"><div className="wrap foot"><div><Logo/><p>{t('শিক্ষা, সমাজসেবা ও যুব উন্নয়নে একসাথে।','Together for education, community service and youth development.')}</p><p className="muted">{UPAZILAS.map(u=>l(u.name)).join(' · ')}</p></div><div><h4>{t('দ্রুত লিংক','Quick links')}</h4><a href="#faq">FAQ</a><a href="#privacy">{t('গোপনীয়তা নীতি','Privacy Policy')}</a><a href="#terms">{t('শর্তাবলি','Terms')}</a><a href="#contact">{t('যোগাযোগ','Contact')}</a></div><div><h4>{t('যোগাযোগ','Contact')}</h4><span>{l(ORG.address)}</span><a href="https://wa.me/8801328791850" target="_blank" rel="noreferrer">WhatsApp: {ORG.phone}</a><a href="mailto:official.fyc2021@gmail.com">Email: {ORG.email}</a></div></div><div className="wrap copy">© 2026 Feni Youth Club (FYC). {t('সর্বস্বত্ব সংরক্ষিত।','All rights reserved.')} · {t('প্রদর্শিত তথ্য নমুনা।','Displayed information is sample content.')}</div></footer>
    <BottomNav current={current} t={t}/>
  </>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><AppProvider><App/></AppProvider></StrictMode>);
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>undefined);});
