import { useApp, go } from '../lib/app';
import { PageHead, EmptyState } from '../components/ui';
import { useContent } from '../lib/content';

/** News & articles list and detail view (#articles and #articles.<id>). */
export default function Articles({ param }: { param: string }) {
  const { t, date } = useApp();
  const content = useContent();
  const articles = content.articles;
  const active = param ? articles.find((a) => a.id === param) : null;

  if (param) {
    if (!content.loaded) return <><PageHead title={t('সংবাদ ও আর্টিকেল', 'News & articles')} /><div className="wrap section narrow"><p className="loading-line">{t('লেখাটি লোড হচ্ছে…', 'Loading the article…')}</p></div></>;
    if (!active) return (
      <>
        <PageHead title={t('সংবাদ ও আর্টিকেল', 'News & articles')} />
        <div className="wrap section narrow">
          <EmptyState icon="📰" title={t('লেখাটি পাওয়া যায়নি', 'Article not found')} text={t('লেখাটি সরানো হয়েছে অথবা লিংকটি ভুল।', 'The article was removed or the link is wrong.')}>
            <button className="btn" onClick={() => go('articles')}>{t('সব সংবাদ দেখুন', 'All articles')}</button>
          </EmptyState>
        </div>
      </>
    );
    const galleryItem = active.galleryId ? content.gallery.find((g) => g.id === active.galleryId) : null;
    const photos = galleryItem?.images || [];
    const more = articles.filter((a) => a.id !== active.id).slice(0, 3);
    return (
      <>
        <PageHead title={t('সংবাদ ও আর্টিকেল', 'News & articles')} sub={t('FYC-এর সর্বশেষ খবর, গাইড ও পরামর্শ।', 'Latest FYC news, guides and tips.')}>
          <button className="btn ghost sm article-back" onClick={() => go('articles')}>← {t('সব সংবাদ', 'All articles')}</button>
        </PageHead>
        <article className="wrap section narrow article-detail">
          <div className="article-meta">
            <span className="chip">{active.category || t('সংবাদ', 'News')}</span>
            {active.date && <span className="muted">{date(active.date)}</span>}
          </div>
          <h1>{active.title}</h1>
          {active.titleEn && <p className="article-sub">{active.titleEn}</p>}
          <p className="article-lead">{active.summary}</p>
          <div className="article-body">
            {active.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          {galleryItem && (
            <section className="card pad article-gallery">
              <div className="dash-list-head"><h2>{t('অনুষ্ঠানের ছবি', 'Event photos')}</h2><span className="dash-count">{galleryItem.images.length}/{galleryItem.slots || 4}</span></div>
              {photos.length ? (
                <div className="gallery-photos four">
                  {photos.map((url, index) => <img key={url} src={url} alt={`${active.title} — ${index + 1}`} loading="lazy" decoding="async" />)}
                </div>
              ) : (
                <p className="muted">{t('অনুষ্ঠানের ছবিগুলো শীঘ্রই গ্যালারিতে যোগ করা হবে।', 'Event photos will be added to the gallery soon.')}</p>
              )}
              <button className="btn ghost sm" onClick={() => go('gallery')}>{t('গ্যালারি দেখুন', 'View the gallery')} →</button>
            </section>
          )}
          {!!more.length && (
            <section className="article-more">
              <h2>{t('আরও পড়ুন', 'Read more')}</h2>
              <div className="article-grid">
                {more.map((item) => (
                  <button key={item.id} className="article-card" onClick={() => go(`articles.${item.id}`)}>
                    <span className="article-card-top"><span className="chip">{item.category || t('সংবাদ', 'News')}</span>{item.date && <span className="muted">{date(item.date)}</span>}</span>
                    <strong>{item.title}</strong>
                    <small>{item.summary}</small>
                    <i>{t('পড়ুন', 'Read')} →</i>
                  </button>
                ))}
              </div>
            </section>
          )}
        </article>
      </>
    );
  }

  return (
    <>
      <PageHead title={t('সংবাদ ও আর্টিকেল', 'News & articles')} sub={t('FYC-এর কার্যক্রম, নোটিশ, গাইড ও পরামর্শ এক জায়গায়।', 'FYC activities, notices, guides and tips in one place.')} />
      <div className="wrap section">
        {!content.loaded && <p className="loading-line">{t('সংবাদ লোড হচ্ছে…', 'Loading articles…')}</p>}
        {content.loaded && !articles.length && (
          <EmptyState icon="📰" title={t('এখনো কোনো লেখা প্রকাশ হয়নি', 'No articles yet')} text={t('অ্যাডমিন সংবাদ বা আর্টিকেল যোগ করলে এখানে দেখা যাবে।', 'Articles added by an admin will appear here.')}>
            <button className="btn" onClick={() => go('gallery')}>{t('গ্যালারি দেখুন', 'View the gallery')}</button>
          </EmptyState>
        )}
        {!!articles.length && (
          <div className="article-grid">
            {articles.map((article) => (
              <button key={article.id} className="article-card" onClick={() => go(`articles.${article.id}`)}>
                <span className="article-card-top"><span className="chip">{article.category || t('সংবাদ', 'News')}</span>{article.date && <span className="muted">{date(article.date)}</span>}</span>
                <strong>{article.title}</strong>
                <small>{article.summary}</small>
                <i>{t('সম্পূর্ণ পড়ুন', 'Read article')} →</i>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
