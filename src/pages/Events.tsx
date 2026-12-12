import { useEffect, useState, type FormEvent } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useApp, useData, today } from '../lib/app';
import { Field, PageHead, Tabs } from '../components/ui';
import { dataService, normalizeMobile, UPAZILAS, type EventItem, type NoticeCategory } from '../services/dataService';

export const NOTICE_CATEGORIES: Record<NoticeCategory, [string, string]> = {
  routine: ['পরীক্ষার রুটিন', 'Exam Routine'],
  seat: ['আসন বিন্যাস', 'Seat Plan'],
  result: ['ফলাফল', 'Result Alert'],
  general: ['নোটিশ', 'Notice'],
};

function EventCard({ ev, expanded }: { ev: EventItem; expanded: boolean }) {
  const { t, l, date, time } = useApp();
  const [open, setOpen] = useState(expanded);
  const [done, setDone] = useState(false);
  const [f, setF] = useState({ name: '', mobile: '', upazila: '' });
  const [error, setError] = useState('');
  const past = ev.date < today();
  const localPreview = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mobile = normalizeMobile(f.mobile);
    if (mobile.length !== 11) return setError(t('সঠিক মোবাইল নম্বর দিন।', 'Enter a valid mobile number.'));
    dataService.rsvp({ eventId: ev.id, name: f.name.trim(), mobile, upazila: f.upazila });
    setDone(true);
  };
  return (
    <article className="card pad event">
      <div className="row between gap"><span className={`pill ${past ? 'pill-closed' : 'pill-open'}`}>{past ? t('সম্পন্ন', 'Completed') : t('আসছে', 'Upcoming')}</span><span className="muted">{date(ev.date)} · {time(ev.time)}</span></div>
      <h3>{l(ev.title)}</h3>
      <p><strong>{t('স্থান', 'Venue')}:</strong> {l(ev.venue)}</p>
      <p>{l(ev.overview)}</p>
      {!!ev.highlights.length && <ul className="checks">{ev.highlights.map((h) => <li key={h.en}>{l(h)}</li>)}</ul>}
      {done ? <p className="notice-ok" role="status">{t('আপনার অংশগ্রহণ নথিভুক্ত হয়েছে।', 'Your attendance is recorded.')}</p>
        : !past && !open ? <button className="btn" onClick={() => setOpen(true)}>{t('অংশ নিতে নিবন্ধন', 'Register to attend')}</button>
        : !past && !localPreview ? <p className="notice-warn">{t('অনলাইন RSVP এই ডেমো সংস্করণে চালু নেই। FYC-এর আনুষ্ঠানিক যোগাযোগমাধ্যমে নিশ্চিত করুন।', 'Online RSVP is unavailable in this demo. Please confirm through FYC’s official contact channels.')}</p>
        : !past && (
          <form className="form" onSubmit={submit}>
            <Field label={t('নাম', 'Name')}><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label={t('মোবাইল', 'Mobile')}><input required type="tel" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} /></Field>
            <Field label={t('উপজেলা', 'Upazila')}>
              <select required value={f.upazila} onChange={(e) => setF({ ...f, upazila: e.target.value })}>
                <option value="">{t('বাছাই করুন', 'Select')}</option>
                {UPAZILAS.map((u) => <option key={u.id} value={u.id}>{l(u.name)}</option>)}
              </select>
            </Field>
            {error && <p className="error wide" role="alert">{error}</p>}
            <div className="wide"><button className="btn">{t('নিশ্চিত করুন', 'Confirm')}</button></div>
          </form>
        )}
    </article>
  );
}

export default function Events({ param }: { param: string }) {
  const { t, l, date } = useApp();
  const data = useData();
  const [cloudEvents,setCloudEvents] = useState<EventItem[]>([]);
  useEffect(()=>{
    if(!db)return;
    return onSnapshot(query(collection(db,'events'),where('active','==',true)),snap=>setCloudEvents(snap.docs.map(d=>({id:d.id,...d.data()} as EventItem))));
  },[]);
  const events = db ? cloudEvents : data.events;
  const [cat, setCat] = useState<NoticeCategory | 'all'>('all');
  const notices = data.notices.filter((n) => cat === 'all' || n.category === cat);
  return (
    <>
      <PageHead title={t('ইভেন্ট ও নোটিশ', 'Events & Notices')} sub={t('অনুষ্ঠান, কর্মশালা, নোটিশ ও গ্যালারি।', 'Ceremonies, workshops, notices and gallery.')} />
      <div className="wrap section">
        <h2>{t('অনুষ্ঠান ও কর্মশালা', 'Ceremonies & workshops')}</h2>
        <div className="grid two">{events.map((e) => <EventCard key={e.id} ev={e} expanded={param === e.id} />)}</div>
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
          {!notices.length && <li className="muted">{t('কোনো নোটিশ নেই।', 'No notices here.')}</li>}
        </ul>
        <h2>{t('গ্যালারি', 'Gallery')}</h2>
        <div className="gallery">
          {data.gallery.map((g, i) => (
            <figure key={g.id}>
              {g.image ? <img src={g.image} alt={l(g.caption)} /> : <div className={`ph ph-${i % 4}`}><span>{t('ছবি যোগ হবে', 'Photo coming')}</span></div>}
              <figcaption>{l(g.caption)}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </>
  );
}
