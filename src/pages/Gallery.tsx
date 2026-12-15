import { useEffect, useState } from 'react';
import { useApp, useData, go } from '../lib/app';
import { PageHead, EmptyState } from '../components/ui';
import { ORG } from '../config';
import { useContent, type GalleryEntry } from '../lib/content';

/** Gallery page. It also holds the About content that used to sit on its own page. */
export default function Gallery() {
  const { t, l, date } = useApp();
  const events = useData().events;
  const legacy = useData().gallery;
  const content = useContent();
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(null);

  const serverItems: GalleryEntry[] = content.gallery;
  const legacyItems: GalleryEntry[] = legacy.map((g) => ({
    id: g.id,
    title: '',
    caption: g.caption?.bn || g.caption?.en || '',
    date: '',
    images: g.image ? [g.image] : [],
    slots: 1,
  }));
  const gallery = [...serverItems, ...legacyItems];

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreview(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  return <>
    <PageHead title={t('গ্যালারি', 'Gallery')} sub={t('FYC-এর স্মরণীয় মুহূর্ত, কার্যক্রম ও আমাদের সম্পর্কে।', 'Moments from FYC, our work and who we are.')} />
    <section className="wrap section">
      <div className="section-head"><div><span className="eyebrow">{t('ছবি','PHOTOS')}</span><h2>{t('আমাদের গ্যালারি','Our gallery')}</h2></div><span className="muted">{t('FYC পোর্টাল','FYC Portal')}</span></div>
      {!content.loaded && !gallery.length && <p className="loading-line">{t('গ্যালারি লোড হচ্ছে…', 'Loading the gallery…')}</p>}
      <div className="gallery">
        {gallery.map((g) => {
          const slots = Math.max(1, Math.min(4, g.slots || 1));
          const wide = slots > 1 || g.event;
          return (
            <figure key={g.id} className={`gallery-item ${wide ? 'wide' : ''}`}>
              <div className="gallery-item-head">
                {g.title && <h3>{g.title}</h3>}
                {g.date && <span className="chip">{date(g.date)}</span>}
              </div>
              <div className={`gallery-photos ${g.images.length > 1 || wide ? 'grid' : 'single'}`}>
                {g.images.map((url, index) => (
                  <button key={url} type="button" className="gallery-photo" onClick={() => setPreview({ url, title: g.title || g.caption })} aria-label={`${t('ছবি বড় করে দেখুন', 'View larger photo')} ${index + 1}`}>
                    <img src={url} alt={`${g.title || g.caption || t('FYC গ্যালারির ছবি', 'FYC gallery photo')} — ${index + 1}`} loading="lazy" decoding="async" />
                  </button>
                ))}
                {Array.from({ length: Math.max(0, slots - g.images.length) }).map((_, index) => (
                  <div className="gallery-slot" key={`slot-${index}`}>
                    <span aria-hidden="true">📷</span>
                    <small>{t(`ছবি ${g.images.length + index + 1} শীঘ্রই যোগ হবে`, `Photo ${g.images.length + index + 1} coming soon`)}</small>
                  </div>
                ))}
              </div>
              {g.caption && <figcaption>{g.caption}</figcaption>}
            </figure>
          );
        })}
        {!gallery.length && content.loaded && (
          <div className="wide-empty">
            <EmptyState icon="🖼️" title={t('এখনো কোনো ছবি প্রকাশ করা হয়নি', 'No photos have been published yet')} text={t('অ্যাডমিন গ্যালারিতে ছবি যোগ করলে এখানে দেখা যাবে।', 'Photos added by the admin will appear here.')}>
              <button className="btn ghost" onClick={() => go('articles')}>{t('সংবাদ ও আর্টিকেল দেখুন', 'Read news & articles')}</button>
            </EmptyState>
          </div>
        )}
      </div>
    </section>

    {preview && (
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={preview.title || t('গ্যালারির ছবি', 'Gallery photo')} onClick={() => setPreview(null)}>
        <button className="lightbox-close" onClick={() => setPreview(null)} aria-label={t('বন্ধ করুন', 'Close')}>✕</button>
        <img src={preview.url} alt={preview.title || t('গ্যালারির ছবি', 'FYC gallery photo')} onClick={(e) => e.stopPropagation()} />
        {preview.title && <p>{preview.title}</p>}
      </div>
    )}

    <section className="wrap section" id="about">
      <div className="card pad community-intro">
        <span className="eyebrow">FENI YOUTH CLUB</span>
        <h2>{t('তারুণ্যের শক্তি, মানুষের কল্যাণে', 'Youth power, in service of people')}</h2>
        <p>{t('FYC-এর অনুমোদিত উদ্যোগ, কর্মসূচি ও স্বেচ্ছাসেবামূলক কার্যক্রমের তথ্য এখানে প্রকাশ করা হবে।', 'Official FYC initiatives, programmes and volunteering activities are published here.')}</p>
      </div>
      <div className="about-grid">
        <article className="card pad about-card"><span className="about-icon" aria-hidden="true">✦</span><h3>{t('আমরা কারা','Who we are')}</h3><p>{t('ফেনী জেলার শিক্ষার্থী ও তরুণদের জন্য শিক্ষা, মেধা বিকাশ ও সমাজসেবার একটি স্বেচ্ছাসেবী উদ্যোগ।','A volunteer-led initiative for students and young people in Feni district.')}</p></article>
        <article className="card pad about-card"><span className="about-icon" aria-hidden="true">📚</span><h3>{t('আমরা কী করি','What we do')}</h3><p>{t('অলিম্পিয়াড, মক টেস্ট, কর্মশালা ও কমিউনিটি কার্যক্রমের আয়োজন করি।','We run olympiads, mock tests, workshops and community programmes.')}</p></article>
        <article className="card pad about-card"><span className="about-icon" aria-hidden="true">⌖</span><h3>{t('আমরা কোথায়','Where we work')}</h3><p>{t('ফেনী সদর, ফুলগাজী, পরশুরাম, ছাগলনাইয়া, দাগনভূঞা ও সোনাগাজী উপজেলায়।','Feni Sadar, Fulgazi, Parshuram, Chhagalnaiya, Daganbhuiyan and Sonagazi.')}</p></article>
      </div>
      <div className="section-head"><h2>{t('প্রকাশিত কার্যক্রম', 'Published initiatives')}</h2></div>
      <div className="grid two">
        {events.map(ev => <article className="card pad community-card" key={ev.id}><span className="chip">{date(ev.date)}</span><h3>{l(ev.title)}</h3><p>{l(ev.overview)}</p><button className="btn ghost" onClick={() => go('events.' + ev.id)}>{t('বিস্তারিত', 'Details')} ↗</button></article>)}
      </div>
      {!events.length && <EmptyState icon="📅" title={t('এখনো কোনো অনুমোদিত কার্যক্রম প্রকাশ হয়নি', 'No approved initiatives yet')} text={t('নতুন কার্যক্রমের ঘোষণা শীঘ্রই এখানে দেখা যাবে।', 'New initiative announcements will appear here soon.')} />}
      <div className="card pad about-contact">
        <h3>{t('যোগাযোগ', 'Contact')}</h3>
        <p>{t('ফেনী, বাংলাদেশ', 'Feni, Bangladesh')}</p>
        <div className="row gap">
          <a className="btn ghost sm" href={`https://wa.me/${ORG.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn ghost sm" href={`mailto:${ORG.email}`}>{ORG.email}</a>
          <button className="btn sm" onClick={() => go('contact')}>{t('যোগাযোগ পাতা', 'Contact page')}</button>
        </div>
      </div>
    </section>
  </>;
}
