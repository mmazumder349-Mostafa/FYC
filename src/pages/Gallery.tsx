import { useApp, useData, go } from '../lib/app';
import { PageHead } from '../components/ui';
import { ORG } from '../config';

/** Gallery page. It also holds the About content that used to sit on its own page. */
export default function Gallery() {
  const { t, l, date } = useApp();
  const events = useData().events;
  const gallery = useData().gallery;
  return <>
    <PageHead title={t('গ্যালারি', 'Gallery')} sub={t('FYC-এর স্মরণীয় মুহূর্ত, কার্যক্রম ও আমাদের সম্পর্কে।', 'Moments from FYC, our work and who we are.')} />
    <section className="wrap section">
      <div className="section-head"><div><span className="eyebrow">{t('ছবি','PHOTOS')}</span><h2>{t('আমাদের গ্যালারি','Our gallery')}</h2></div><span className="muted">{t('FYC পোর্টাল','FYC Portal')}</span></div>
      <div className="gallery">
        {gallery.map((g, i) => (
          <figure key={g.id}>
            {g.image ? <img src={g.image} alt={l(g.caption) || t('FYC গ্যালারির ছবি', 'FYC gallery photo')} loading="lazy" decoding="async" /> : <div className={`ph ph-${i % 4}`}><span>{t('ছবি যোগ হবে', 'Photo coming')}</span></div>}
            <figcaption>{l(g.caption)}</figcaption>
          </figure>
        ))}
      </div>
      {!gallery.length && <p className="empty">{t('এখনো কোনো ছবি প্রকাশ করা হয়নি।','No photos have been published yet.')}</p>}
    </section>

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
      {!events.length && <p className="empty">{t('এখনো কোনো অনুমোদিত কার্যক্রম প্রকাশ করা হয়নি।', 'No approved initiatives have been published yet.')}</p>}
      <div className="card pad about-contact">
        <h3>{t('যোগাযোগ', 'Contact')}</h3>
        <p>{t('ফেনী, বাংলাদেশ', 'Feni, Bangladesh')}</p>
        <div className="row gap">
          <a className="btn ghost sm" href={`https://wa.me/${ORG.phone.replace(/\\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn ghost sm" href={`mailto:${ORG.email}`}>{ORG.email}</a>
          <button className="btn sm" onClick={() => go('contact')}>{t('যোগাযোগ পাতা', 'Contact page')}</button>
        </div>
      </div>
    </section>
  </>;
}
