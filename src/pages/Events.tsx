import { useState } from 'react';
import { useApp, useData, today, go } from '../lib/app';
import { PageHead, Tabs, EmptyState } from '../components/ui';
import { useContent } from '../lib/content';
import type { EventItem, NoticeCategory } from '../services/dataService';

export const NOTICE_CATEGORIES: Record<NoticeCategory, [string, string]> = {
  routine: ['পরীক্ষার রুটিন', 'Exam Routine'],
  seat: ['রেজিস্ট্রেশন', 'Registration'],
  result: ['ফলাফল', 'Result Alert'],
  general: ['নোটিশ', 'Notice'],
};

function EventCard({ ev, expanded }: { ev: EventItem; expanded: boolean }) {
 const {t,l,date,time}=useApp(); const [open,setOpen]=useState(expanded); const past=ev.date<today();
 return <article className="card pad event">
  <div className="row between gap"><span className={`pill ${past?'pill-closed':'pill-open'}`}>{past?t('সম্পন্ন','Completed'):t('আসছে','Upcoming')}</span><span className="muted">{date(ev.date)} · {time(ev.time)}</span></div>
  <h3>{l(ev.title)}</h3><p><strong>{t('স্থান','Venue')}:</strong> {l(ev.venue)}</p><p>{l(ev.overview)}</p>
  {!!ev.highlights?.length&&<ul className="checks">{ev.highlights.map(h=><li key={h.en}>{l(h)}</li>)}</ul>}
  {!past&&<button className="btn ghost" onClick={()=>setOpen(v=>!v)}>{open?t('সংক্ষিপ্ত করুন','Collapse'):t('বিস্তারিত','Details')}</button>}
  {open&&<p className="muted">{t('অংশগ্রহণ সংক্রান্ত তথ্য প্রকাশিত হলে এখানে জানানো হবে।','Participation information will be published here when confirmed.')}</p>}
 </article>;
}
export default function Events({ param }: { param: string }) {
  const { t, l, date } = useApp();
  const data = useData();
  const content = useContent();
  const events = data.events;
  const [cat, setCat] = useState<NoticeCategory | 'all'>('all');
  const notices = data.notices.filter((n) => cat === 'all' || n.category === cat);
  const news = content.articles.slice(0, 3);
  return (
    <>
      <PageHead title={t('ইভেন্ট ও নোটিশ', 'Events & Notices')} sub={t('অনুষ্ঠান, কর্মশালা, নোটিশ ও সংবাদ।', 'Ceremonies, workshops, notices and news.')} />
      <div className="wrap section">
        <h2>{t('অনুষ্ঠান ও কর্মশালা', 'Ceremonies & workshops')}</h2>
        <div className="grid two">{events.map((e) => <EventCard key={e.id} ev={e} expanded={param === e.id} />)}</div>
        {!events.length && (
          <EmptyState icon="📅" title={t('এখনো কোনো অনুষ্ঠান প্রকাশ হয়নি', 'No events published yet')} text={t('আসন্ন অনুষ্ঠান ও কর্মশালার ঘোষণা এখানে প্রকাশিত হবে।', 'Upcoming ceremonies and workshops will be announced here.')}>
            <button className="btn ghost sm" onClick={() => go('gallery')}>{t('গ্যালারি দেখুন', 'View the gallery')}</button>
          </EmptyState>
        )}

        <div className="section-head"><div><span className="eyebrow">{t('সর্বশেষ', 'LATEST')}</span><h2>{t('সংবাদ ও আর্টিকেল', 'News & articles')}</h2></div><a href="#articles">{t('সব দেখুন', 'View all')} →</a></div>
        {!!news.length && (
          <div className="article-grid three">
            {news.map((article) => (
              <button key={article.id} className="article-card news-card" onClick={() => go(`articles.${article.id}`)}>
                <span className="article-card-top"><span className="chip">{article.category || t('সংবাদ', 'News')}</span>{article.date && <span className="muted">{date(article.date)}</span>}</span>
                <strong>{article.title}</strong>
                <small>{article.summary}</small>
                <i>{t('সম্পূর্ণ পড়ুন', 'Read article')} →</i>
              </button>
            ))}
          </div>
        )}

        <h2>{t('নোটিশ বোর্ড', 'Notice board')}</h2>
        <Tabs value={cat} onChange={setCat} items={[['all', t('সব', 'All')], ...(Object.entries(NOTICE_CATEGORIES) as [NoticeCategory, [string, string]][]).map(([k, v]) => [k, t(...v)] as [NoticeCategory, string])]} />
        <ul className="list card">
          {notices.map((n) => (
            <li key={n.id}>
              <span className={`pill tag-${n.category}`}>{t(...NOTICE_CATEGORIES[n.category])}</span> <span className="muted">{date(n.date)}</span>
              <h4>{l(n.title)}</h4>
              <p>{l(n.body)}</p>
            </li>
          ))}
          {!notices.length && <li className="notice-empty">{t('এই বিভাগে কোনো নোটিশ নেই।', 'No notices in this category.')}</li>}
        </ul>
        <a className="btn ghost" href="#gallery">{t('গ্যালারি দেখুন', 'View the gallery')} →</a>
      </div>
    </>
  );
}
