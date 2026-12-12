import { useApp } from '../lib/app';
import { PageHead } from '../components/ui';
import { ORG } from '../config';

export default function Info({ page }: { page: 'faq' | 'privacy' | 'terms' | 'contact' }) {
  const { t, l } = useApp();
  const todo = t('যোগ করা হবে', 'to be added');
  const faq = [
    [t('কে অংশ নিতে পারবে?', 'Who can take part?'), t('প্রতিটি পরীক্ষার কার্ডে উল্লেখিত শ্রেণির ফেনী জেলার শিক্ষার্থীরা।', 'Students of Feni district in the classes listed on each exam.')],
    [t('প্রবেশপত্র কীভাবে পাব?', 'How do I get my admit card?'), t('“নিবন্ধন ও প্রবেশপত্র” পাতায় রোল বা অভিভাবকের মোবাইল দিয়ে খুঁজুন।', 'Search by roll or guardian mobile on the Register & Admit Card page.')],
    [t('রোল নম্বর ভুলে গেলে?', 'I forgot my roll number.'), t('নিবন্ধনে দেওয়া মোবাইল নম্বর দিয়ে খুঁজুন।', 'Search with the mobile number used at registration.')],
    [t('সনদ কীভাবে যাচাই করব?', 'How are certificates verified?'), t('ফলাফল পাতার “সনদ যাচাই” ট্যাবে কোডটি দিন।', 'Enter the code under Verify certificate on the Results page.')],
  ];
  const title = { faq: t('সাধারণ জিজ্ঞাসা', 'FAQ'), privacy: t('গোপনীয়তা নীতি', 'Privacy Policy'), terms: t('সেবার শর্তাবলি', 'Terms of Service'), contact: t('যোগাযোগ', 'Contact') }[page];
  return (
    <>
      <PageHead title={title} />
      <div className="wrap section narrow stack">
        {page === 'faq' && faq.map(([q, a]) => <details key={q} className="card pad"><summary>{q}</summary><p>{a}</p></details>)}
        {page === 'privacy' && <div className="card pad">
          <p>{t('নিবন্ধনের জন্য শিক্ষার্থীর নাম, প্রতিষ্ঠান, শ্রেণি, ছবি, অভিভাবকের মোবাইল ও পেমেন্ট রেফারেন্স নেওয়া হয়।', 'Registration collects the student’s name, school, class, photo, guardian mobile and payment reference.')}</p>
          <p>{t('এই তথ্য শুধু পরীক্ষা পরিচালনা, প্রবেশপত্র, ফলাফল ও সনদের কাজে ব্যবহার হবে। বিক্রি বা বিজ্ঞাপনে ব্যবহার করা হবে না।', 'It is used only to run exams and issue admit cards, results and certificates. It is not sold or used for advertising.')}</p>
          <p>{t('বর্তমান সংস্করণে তথ্য আপনার ব্রাউজারেই থাকে। তথ্য সংশোধন বা মুছতে FYC-এর সাথে যোগাযোগ করুন।', 'In this version, data stays in your browser. Contact FYC to correct or remove it.')}</p>
        </div>}
        {page === 'terms' && <div className="card pad">
          <ul className="checks">
            <li>{t('নিবন্ধনে সঠিক তথ্য দিতে হবে।', 'Registration details must be accurate.')}</li>
            <li>{t('ফি যাচাইয়ের পরেই নিবন্ধন চূড়ান্ত হবে।', 'Registration is final once the fee is verified.')}</li>
            <li>{t('অসদুপায় অবলম্বন করলে ফল বাতিল হবে।', 'Unfair means cancels the result.')}</li>
            <li>{t('ফলাফল বিষয়ে পরীক্ষা কমিটির সিদ্ধান্ত চূড়ান্ত।', 'The exam committee’s decision on results is final.')}</li>
          </ul>
        </div>}
        {page === 'contact' && <div className="card pad">
          <p><strong>{ORG.name}</strong><br />{l(ORG.address)}</p>
          <p>{t('ফোন', 'Phone')}: {ORG.phone || todo}<br />{t('ইমেইল', 'Email')}: {ORG.email || todo}<br />Facebook: {ORG.facebook || todo}</p>
        </div>}
      </div>
    </>
  );
}
