import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, useApp, useRoute } from './lib/app';
import { ORG } from './config';
import { UPAZILAS } from './services/dataService';
import Home from './pages/Home';
import Exams, { ExamDetail } from './pages/Exams';
import Apply from './pages/Apply';
import AdminPortal from './pages/AdminPortal';
import Mock from './pages/Mock';
import Results from './pages/Results';
import SeatPlan from './pages/SeatPlan';
import Events from './pages/Events';
import Gallery from './pages/Gallery';
import Info from './pages/Info';
import Articles from './pages/Articles';
import './styles.css';
import './styles-refinement.css';
import './styles-motion-dash.css';
import './styles-fyc-theme.css';
import './styles-overhaul.css';
import './styles-pages.css';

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
    { id: 'exams', label: t('পরীক্ষা', 'Exams'), icon: 'exams' },
    { id: 'register', label: t('রেজিস্ট্রেশন', 'Registration'), icon: 'results' },
    { id: 'gallery', label: t('গ্যালারি', 'Gallery'), icon: 'gallery' },
  ];
  const isGallery = current === 'gallery' || current === 'about' || current === 'community';
  return <nav className="mobile-dock no-print" aria-label="মোবাইল নেভিগেশন">{items.map(item => <a key={item.id} href={`#${item.id}`} className={current === item.id || (item.id === 'gallery' && isGallery) ? 'active' : ''} aria-current={current === item.id ? 'page' : undefined}><span className="dock-icon"><Icon name={item.icon}/></span><span>{item.label}</span></a>)}</nav>;
}
/** Elements that gently fade and slide up as they enter the viewport. Never hides content if JS or motion is off. */
const REVEAL_SELECTOR = ['.page-head', '.section-head', '.card', '.feature-tile', '.exam-card', '.event', '.dash-stat', '.gallery figure', '.gallery-item', '.stats > div', '.grid > *', '.list > li', '.about-grid > *', '.perks > *', '.steps', '.details > *', '.hero-copy', '.hero-visual', '.article-card', '.article-detail > *', '.empty-state', '.reg-card', '.status-card', '.admin-gallery-item', '.news-card'].join(',');
function useScrollReveal(page: string, param: string) {
  useEffect(() => {
    const root = document.getElementById('main');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!root || reduce || typeof IntersectionObserver === 'undefined') return;
    const html = document.documentElement;
    let observer: IntersectionObserver;
    try {
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('rv-in');
        observer.unobserve(entry.target);
      }), { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    } catch { return; }
    html.classList.add('rv-ready');
    const seen = new WeakSet<Element>();
    let frame = 0;
    const scan = () => {
      root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el, index) => {
        if (seen.has(el) || el.closest('.quiz-bar') || el.closest('.mobile-dock')) return;
        seen.add(el);
        const rect = el.getBoundingClientRect();
        const step = Math.min(5, Math.max(0, Math.round(rect.top / 160)));
        el.style.setProperty('--rv-delay', `${step * 55}ms`);
        el.classList.add('rv');
        observer.observe(el);
        void index;
      });
    };
    scan();
    const mutations = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(scan); });
    mutations.observe(root, { childList: true, subtree: true });
    // Safety net: anything already on screen is shown even if the observer never fires.
    const failsafe = window.setTimeout(() => {
      root.querySelectorAll<HTMLElement>('.rv:not(.rv-in)').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('rv-in');
      });
    }, 1500);
    const showAll = () => root.querySelectorAll<HTMLElement>('.rv').forEach(el => el.classList.add('rv-in'));
    window.addEventListener('beforeprint', showAll);
    return () => {
      mutations.disconnect();
      observer.disconnect();
      window.clearTimeout(failsafe);
      cancelAnimationFrame(frame);
      window.removeEventListener('beforeprint', showAll);
    };
  }, [page, param]);
}
function App() {
  const { t, l, lang, setLang } = useApp(); const { page, param } = useRoute(); const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [page, param]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useScrollReveal(page, param);
  const nav: [string, string][] = [['home', t('হোম', 'Home')], ['exams', t('অলিম্পিয়াড', 'Olympiads')], ['results', t('ফলাফল', 'Results')], ['mock', t('মক টেস্ট', 'Mock Tests')], ['register', t('রেজিস্ট্রেশন', 'Registration')], ['articles', t('আর্টিকেল', 'Articles')], ['events', t('ইভেন্ট ও নোটিশ', 'Events & Notices')], ['gallery', t('গ্যালারি', 'Gallery')]];
  const isGallery = page === 'gallery' || page === 'about' || page === 'community';
  const current = page === 'exam' ? 'exams' : page === 'about' || page === 'community' ? 'gallery' : page;
  return <>
    <a className="skip-link no-print" href="#main">{t('মূল অংশে যান', 'Skip to content')}</a>
    <header className="top no-print"><div className="wrap top-row"><Logo/><nav id="site-nav" className={menu ? 'open' : ''} aria-label="Main">{nav.map(([id,label])=><a key={id} href={`#${id}`} aria-current={current===id?'page':undefined}>{label}</a>)}<a key="login" className="nav-login" href="#staff-portal" aria-current={page==='staff-portal'?'page':undefined}><span className="nav-login-mark" aria-hidden="true">↪</span>{t('লগইন','Log in')}</a></nav><div className="row gap"><div className="lang" role="group" aria-label="Language"><button className={lang==='bn'?'on':''} aria-pressed={lang==='bn'} onClick={()=>setLang('bn')}>বাংলা</button><button className={lang==='en'?'on':''} aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button></div><button className="burger" aria-expanded={menu} aria-controls="site-nav" aria-label={t('মেনু','Menu')} onClick={()=>setMenu(!menu)}>{menu?'✕':'☰'}</button></div></div></header>
    <main id="main" tabIndex={-1}>{page==='exams'?<Exams/>:page==='exam'?<ExamDetail key={param} id={param}/>:page==='register'?<Apply/>:page==='mock'?<Mock/>:page==='seatplan'?<SeatPlan/>:page==='results'?<Results/>:page==='events'?<Events key={param} param={param}/>:page==='articles'?<Articles key={param} param={param}/>:page==='staff-portal'?<AdminPortal/>:isGallery?<Gallery/>:page==='faq'||page==='privacy'||page==='terms'||page==='contact'?<Info page={page}/>:<Home/>}</main>
    <footer className="no-print"><div className="wrap foot"><div><Logo/><p>{t('শিক্ষা, সমাজসেবা ও যুব উন্নয়নে একসাথে।','Together for education, community service and youth development.')}</p><p className="muted">{UPAZILAS.map(u=>l(u.name)).join(' · ')}</p></div><div><h4>{t('দ্রুত লিংক','Quick links')}</h4><a href="#articles">{t('আর্টিকেল', 'Articles')}</a><a href="#register">{t('শিক্ষার্থী রেজিস্ট্রেশন', 'Student registration')}</a><a href="#seatplan">{t('শিক্ষার্থী পোর্টাল', 'Student portal')}</a><a href="#faq">FAQ</a><a href="#privacy">{t('গোপনীয়তা নীতি','Privacy Policy')}</a><a href="#terms">{t('শর্তাবলি','Terms')}</a><a href="#contact">{t('যোগাযোগ','Contact')}</a></div><div><h4>{t('যোগাযোগ','Contact')}</h4><span>{l(ORG.address)}</span><a href="https://wa.me/8801328791850" target="_blank" rel="noreferrer">WhatsApp: {ORG.phone}</a><a href="mailto:official.fyc2021@gmail.com">Email: {ORG.email}</a></div></div><div className="wrap copy">© 2026 Feni Youth Club (FYC). {t('সর্বস্বত্ব সংরক্ষিত।','All rights reserved.')}</div></footer>
    <BottomNav current={current} t={t}/>
  </>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><AppProvider><App/></AppProvider></StrictMode>);
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>undefined);});
