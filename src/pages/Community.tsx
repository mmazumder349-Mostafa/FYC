import { useApp } from '../lib/app';
import { PageHead } from '../components/ui';

const programmes = [
  { icon: '📚', title: ['শিক্ষা ও মেধা বিকাশ', 'Education & Academic Growth'], body: ['অলিম্পিয়াড, গণিত উৎসব, মেধা যাচাই ও শিক্ষার্থীদের যুক্তিনির্ভর চিন্তার চর্চা।', 'Olympiads, maths festivals, merit challenges and activities that build students’ reasoning skills.'], tag: ['শিক্ষা', 'Education'] },
  { icon: '🤝', title: ['স্বেচ্ছাসেবা ও সমাজকল্যাণ', 'Volunteering & Community Welfare'], body: ['মানুষের পাশে দাঁড়ানো, স্থানীয় প্রয়োজন চিহ্নিত করা এবং দায়িত্বশীল স্বেচ্ছাসেবক দল গড়ে তোলার জন্য একটি সংগঠিত প্ল্যাটফর্ম।', 'A structured platform for community support, identifying local needs and building responsible volunteer teams.'], tag: ['সমাজসেবা', 'Social welfare'] },
  { icon: '🌱', title: ['সচেতনতা ও পরিবেশ', 'Awareness & Environment'], body: ['পরিবেশ, পরিচ্ছন্নতা, স্বাস্থ্য ও নাগরিক দায়িত্ব নিয়ে সচেতনতামূলক উদ্যোগের জায়গা।', 'A space for awareness initiatives around the environment, cleanliness, health and civic responsibility.'], tag: ['সচেতনতা', 'Awareness'] },
  { icon: '🧭', title: ['যুব নেতৃত্ব ও দক্ষতা', 'Youth Leadership & Skills'], body: ['তরুণদের নেতৃত্ব, দলগত কাজ, যোগাযোগ, আয়োজন পরিচালনা ও সমস্যা সমাধানের দক্ষতা বিকাশ।', 'Developing youth leadership, teamwork, communication, event coordination and problem-solving.'], tag: ['যুব উন্নয়ন', 'Youth development'] },
];

export default function Community() {
  const { t } = useApp();
  return (
    <>
      <PageHead title={t('সমাজসেবা ও যুব কার্যক্রম', 'Community Service & Youth Programmes')} sub={t('শেখা, স্বেচ্ছাসেবা এবং স্থানীয় কমিউনিটির জন্য একসাথে কাজ।', 'Learning, volunteering and working together for the local community.')} />
      <section className="wrap section">
        <div className="card pad community-intro">
          <span className="eyebrow">LEARN • THINK • GAIN</span>
          <h2>{t('তারুণ্যের শক্তি, মানুষের কল্যাণে', 'Youth power, in service of people')}</h2>
          <p>{t('ফেনী ইয়ুথ ক্লাবের এই পোর্টাল শিক্ষা ও পরীক্ষার পাশাপাশি সমাজসেবামূলক উদ্যোগ, স্বেচ্ছাসেবক কার্যক্রম, সচেতনতা এবং যুব নেতৃত্বের তথ্য এক জায়গায় তুলে ধরার জন্য তৈরি।', 'This portal brings together Feni Youth Club’s educational activities and a place to present community-service initiatives, volunteering, awareness and youth leadership.')}</p>
        </div>
        <div className="section-head"><h2>{t('কর্মসূচির ক্ষেত্র', 'Programme areas')}</h2></div>
        <div className="grid two">
          {programmes.map((p) => <article className="card pad community-card" key={p.tag[1]}>
            <div className="community-icon" aria-hidden="true">{p.icon}</div>
            <span className="chip">{t(p.tag[0], p.tag[1])}</span>
            <h3>{t(p.title[0], p.title[1])}</h3>
            <p>{t(p.body[0], p.body[1])}</p>
          </article>)}
        </div>
        <div className="card pad">
          <div className="row between gap"><h2>{t('প্রকাশিত কার্যক্রমের ঝলক', 'Highlights from published activities')}</h2><span className="pill pill-results">{t('অনলাইন পোস্টে পাওয়া তথ্য', 'From public posts')}</span></div>
          <div className="timeline">
            <article><time>১০ অক্টোবর ২০২৬</time><h3>{t('ম্যাথ ফেস্টিভ্যাল — সিজন ০৩', 'Math Festival — Season 03')}</h3><p>{t('ফেনী সদর উপজেলার বিভিন্ন শিক্ষাপ্রতিষ্ঠানের শিক্ষার্থীদের অংশগ্রহণে আয়োজনটি সম্পন্ন হয়। প্রকাশিত পোস্টে গণিতভীতি দূর করা, গণিতের প্রতি আগ্রহ এবং যৌক্তিক চিন্তার বিকাশকে লক্ষ্য হিসেবে উল্লেখ করা হয়েছে।', 'The event was reported as completed with students from institutions across Feni Sadar. The public post highlights reducing maths anxiety, encouraging interest in mathematics and developing logical thinking.')}</p></article>
            <article><time>১৪ অক্টোবর ২০২৬</time><h3>{t('জাতীয় যুব দিবস ২০২৬-এর প্রস্তুতিমূলক সভা', 'Preparatory meeting for National Youth Day 2026')}</h3><p>{t('ফেনী জেলা প্রশাসনের সভায় FYC প্রতিনিধির অংশগ্রহণ এবং বিতর্ক, উপস্থিত বক্তৃতা, রচনা প্রতিযোগিতা ও সেমিনারের প্রস্তাবের কথা প্রকাশিত হয়েছে।', 'A public post reports FYC representation at a Feni District Administration planning meeting, with proposals for debate, public speaking, essay competitions and seminars.')}</p></article>
          </div>
        </div>
        <p className="muted">{t('নোট: কর্মসূচির ক্ষেত্রগুলো পোর্টালের প্রস্তাবিত বিভাগ; কোনো নির্দিষ্ট সেবা বা অনুদান কার্যক্রম চালু আছে—এমন দাবি নয়। নতুন কার্যক্রম প্রকাশের আগে FYC কর্তৃপক্ষের অনুমোদন প্রয়োজন।', 'Note: programme areas are proposed portal categories, not claims that a specific service or donation campaign is currently active. New activities should be approved by FYC before publication.')}</p>
      </section>
    </>
  );
}
