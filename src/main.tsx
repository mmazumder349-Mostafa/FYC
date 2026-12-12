import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, useApp, useRoute } from './lib/app';
import { ORG } from './config';
import { UPAZILAS } from './services/dataService';
import Home from './pages/Home';
import Exams, { ExamDetail } from './pages/Exams';
import Register from './pages/Register';
import Mock from './pages/Mock';
import Results from './pages/Results';
import Events from './pages/Events';
import Admin from './pages/Admin';
import Info from './pages/Info';
import Community from './pages/Community';
import './styles.css';

function Logo() {
  return (
    <a href="#home" className="logo">
      <span aria-hidden="true">FYC</span>
      <div><strong>Feni Youth Club</strong><small>ফেনী ইয়ুথ ক্লাব</small></div>
    </a>
  );
}

function App() {
  const { t, l, lang, setLang } = useApp();
  const { page, param } = useRoute();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [page, param]);
  const nav: [string, string][] = [
    ['home', t('হোম', 'Home')], ['exams', t('অলিম্পিয়াড', 'Olympiads')], ['register', t('নিবন্ধন ও প্রবেশপত্র', 'Register & Admit')],
    ['mock', t('মক টেস্ট', 'Mock Test')], ['results', t('ফলাফল', 'Results')], ['events', t('ইভেন্ট ও নোটিশ', 'Events & Notices')], ['community', t('সমাজসেবা', 'Community')], ['admin', t('অ্যাডমিন', 'Admin')],
  ];
  const current = page === 'exam' ? 'exams' : page;
  return (
    <>
      <header className="top no-print">
        <div className="wrap top-row">
          <Logo />
          <nav className={menu ? 'open' : ''} aria-label="Main">
            {nav.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={current === id ? 'page' : undefined}>{label}</a>)}
          </nav>
          <div className="row gap">
            <div className="lang" role="group" aria-label="Language">
              <button className={lang === 'bn' ? 'on' : ''} aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>বাংলা</button>
              <button className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
            </div>
            <button className="burger" aria-expanded={menu} aria-label={t('মেনু', 'Menu')} onClick={() => setMenu(!menu)}>{menu ? '✕' : '☰'}</button>
          </div>
        </div>
      </header>
      <main>
        {page === 'exams' ? <Exams />
          : page === 'exam' ? <ExamDetail key={param} id={param} />
          : page === 'register' ? <Register param={param} />
          : page === 'mock' ? <Mock />
          : page === 'results' ? <Results />
          : page === 'events' ? <Events key={param} param={param} />
          : page === 'community' ? <Community />
          : page === 'admin' ? <Admin />
          : page === 'faq' || page === 'privacy' || page === 'terms' || page === 'contact' ? <Info page={page} />
          : <Home />}
      </main>
      <footer className="no-print">
        <div className="wrap foot">
          <div>
            <Logo />
            <p>{t('ফেনী জেলার শিক্ষার্থীদের জন্য অলিম্পিয়াড, মেধা পরীক্ষা ও যুব কার্যক্রম।', 'Olympiads, merit exams and youth activities for the students of Feni district.')}</p>
            <p className="muted">{UPAZILAS.map((u) => l(u.name)).join(' · ')}</p>
          </div>
          <div><h4>{t('দ্রুত লিংক', 'Quick links')}</h4><a href="#faq">FAQ</a><a href="#privacy">{t('গোপনীয়তা নীতি', 'Privacy Policy')}</a><a href="#terms">{t('সেবার শর্তাবলি', 'Terms of Service')}</a><a href="#contact">{t('যোগাযোগ', 'Contact')}</a></div>
          <div><h4>{t('যোগাযোগ', 'Contact')}</h4><span>{l(ORG.address)}</span><span>{t('ফোন', 'Phone')}: {ORG.phone || t('যোগ করা হবে', 'to be added')}</span><span>{t('ইমেইল', 'Email')}: {ORG.email || t('যোগ করা হবে', 'to be added')}</span></div>
        </div>
        <div className="wrap copy">© 2026 Feni Youth Club (FYC). {t('সর্বস্বত্ব সংরক্ষিত।', 'All rights reserved.')} · {t('প্রদর্শিত শিক্ষার্থী, তারিখ ও ফি নমুনা তথ্য।', 'Students, dates and fees shown are sample data.')}</div>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><AppProvider><App /></AppProvider></StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => undefined); });
}
