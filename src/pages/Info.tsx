import { useApp } from '../lib/app';
import { PageHead } from '../components/ui';
import { ORG } from '../config';

export default function Info({ page }: { page: 'faq' | 'privacy' | 'terms' | 'contact' }) {
  const { t, l } = useApp();
  const todo = t('যোগ করা হবে', 'to be added');
  const faq = [
    [t('কে অংশ নিতে পারবে?', 'Who can take part?'), t('প্রতিটি পরীক্ষার কার্ডে উল্লেখিত শ্রেণির ফেনী জেলার শিক্ষার্থীরা।', 'Students of Feni district in the classes listed on each exam.')],
    [t('পরীক্ষায় কীভাবে আবেদন করব?', 'How do I apply for an exam?'), t('পরীক্ষা নির্বাচন করে শিক্ষার্থীর তথ্য, মোবাইল Login ID ও পাসওয়ার্ড দিন। এরপর বিকাশ বা নগদের মাধ্যমে ফি পাঠিয়ে Transaction ID জমা দিন।', 'Choose an exam, enter student details, create a mobile-based login and submit your bKash/Nagad transaction details.')],
    [t('পেমেন্ট দেওয়ার পর পরীক্ষা কখন খুলবে?', 'When can I access the exam after payment?'), t('অ্যাডমিন পেমেন্ট যাচাই করে অনুমোদন দিলে আপনার অ্যাকাউন্টে পরীক্ষা চালু হবে।', 'The exam becomes available in your account after an administrator verifies and approves the payment.')],
    [t('আমার বর্তমান শ্রেণির পরীক্ষা কীভাবে দেখব?', 'How do I find exams for my class?'), t('পরীক্ষার তালিকায় শ্রেণি অনুযায়ী ফিল্টার করুন। শুধু আপনার শ্রেণির জন্য উন্মুক্ত পরীক্ষায় আবেদন করা যাবে।', 'Filter the exam catalogue by class. You can apply only to exams that include your current class.')],
  ];
  const title = { faq: t('সাধারণ জিজ্ঞাসা', 'FAQ'), privacy: t('গোপনীয়তা নীতি', 'Privacy Policy'), terms: t('সেবার শর্তাবলি', 'Terms of Service'), contact: t('যোগাযোগ', 'Contact') }[page];
  return (
    <>
      <PageHead title={title} />
      <div className="wrap section narrow stack">
        {page === 'faq' && faq.map(([q, a]) => <details key={q} className="card pad"><summary>{q}</summary><p>{a}</p></details>)}
        {page === 'privacy' && <div className="card pad">
          <p>{t('এই পোর্টাল Firebase Authentication ও Cloud Firestore ব্যবহার করে। আবেদন করার সময় শিক্ষার্থীর নাম, শ্রেণি, বিদ্যালয়, উপজেলা, মোবাইল নম্বর এবং পেমেন্টকারীর নাম, পেমেন্ট নম্বর ও Transaction ID সংরক্ষিত হয়।', 'This portal uses Firebase Authentication and Cloud Firestore. Applications store the student name, class, school, upazila, mobile number, payer name, sender number and transaction ID.')}</p>
          <p>{t('তথ্য পরীক্ষা পরিচালনা, পেমেন্ট যাচাই, শিক্ষার্থী অ্যাকাউন্ট, পরীক্ষা ও ফলাফল ব্যবস্থাপনার জন্য ব্যবহৃত হয়। পেমেন্ট অনুমোদন এবং প্রশাসনিক কাজ কেবল অনুমোদিত অ্যাডমিন করতে পারেন।', 'Information is used for exam administration, payment verification, student accounts, exams and results. Payment approval and administrative actions are restricted to authorised administrators.')}</p>
          <p>{t('আবেদন ও পরীক্ষাসংক্রান্ত তথ্য Firebase-এ কেন্দ্রীয়ভাবে সংরক্ষিত হয়। তথ্য সংশোধন বা অ্যাকাউন্ট-সংক্রান্ত সহায়তার জন্য FYC-এর সাথে যোগাযোগ করুন।', 'Application and exam records are stored centrally in Firebase. Contact FYC for corrections or account assistance.')}</p>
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
