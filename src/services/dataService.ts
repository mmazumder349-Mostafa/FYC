/**
 * Single data layer for the whole app. UI code never touches localStorage directly.
 *
 * To move to Firebase: keep the types and the exported `dataService` method names,
 * replace `load` / `commit` with Firestore reads and writes (collections match the
 * keys of `Database`), make the mutating methods async, and enforce admin access and
 * roll-number uniqueness with security rules / a transaction.
 */

export type L = { bn: string; en: string };
export const L = (bn: string, en: string): L => ({ bn, en });

export type Subject = 'math' | 'iq' | 'science' | 'english' | 'general';
export type Category = 'primary' | 'junior' | 'secondary' | 'higher';

export interface Exam {
  id: string;
  title: L;
  summary: L;
  subjects: Subject[];
  level: 'district' | 'upazila';
  classMin: number;
  classMax: number;
  regDeadline: string; // YYYY-MM-DD
  examDate: string;
  time: string; // HH:mm
  durationMin: number;
  fee: number;
  totalMarks: number;
  syllabus: L[];
  rules: L[];
  includes: L[];
  published: boolean; // results are public
  publishAt?: string | null; // scheduled release (browser demo only)
}

export interface Registration {
  roll: string;
  examId: string;
  nameBn: string;
  nameEn: string;
  cls: number;
  school: string;
  upazila: string;
  center: string;
  mobile: string;
  photo: string; // data URL, may be empty
  txn: string;
  verified: boolean;
  marks: number | null;
  createdAt: string;
  source?: 'online' | 'offline' | 'sample';
}

export type NoticeCategory = 'routine' | 'seat' | 'result' | 'general';
export interface Notice { id: string; category: NoticeCategory; title: L; body: L; date: string }
export interface BankItem { id: string; kind: 'paper' | 'syllabus'; subject: Subject; title: L; classes: string; year: number; content: string }
export interface SeatPlan { id: string; examId: string; center: string; room: string; from: number; to: number }
export interface EventItem { id: string; title: L; date: string; time: string; venue: L; upazila: string; overview: L; highlights: L[]; flagship: boolean }
export interface GalleryItem { id: string; caption: L; image: string }
export interface MockQuestion { q: L; options: L[]; answer: number; why: L }
export interface MockSet { id: string; subject: Subject; title: L; minutes: number; questions: MockQuestion[] }
export interface Score { setId: string; name: string; score: number; total: number; seconds: number }
export interface EventRsvp { eventId: string; name: string; mobile: string; upazila: string }

export interface Database {
  exams: Exam[];
  registrations: Registration[];
  notices: Notice[];
  bank: BankItem[];
  seats: SeatPlan[];
  events: EventItem[];
  gallery: GalleryItem[];
  scores: Score[];
  rsvps: EventRsvp[];
}

export const UPAZILAS: { id: string; name: L }[] = [
  { id: 'sadar', name: L('ফেনী সদর', 'Feni Sadar') },
  { id: 'fulgazi', name: L('ফুলগাজী', 'Fulgazi') },
  { id: 'parshuram', name: L('পরশুরাম', 'Parshuram') },
  { id: 'chhagalnaiya', name: L('ছাগলনাইয়া', 'Chhagalnaiya') },
  { id: 'daganbhuiyan', name: L('দাগনভূঞা', 'Daganbhuiyan') },
  { id: 'sonagazi', name: L('সোনাগাজী', 'Sonagazi') },
];

/** Sample centre names. Replace with the real venues once confirmed. */
export const CENTERS: { id: string; upazila: string; name: L }[] = [
  { id: 'c-sadar-1', upazila: 'sadar', name: L('ফেনী সদর কেন্দ্র–১', 'Feni Sadar Centre 1') },
  { id: 'c-sadar-2', upazila: 'sadar', name: L('ফেনী সদর কেন্দ্র–২', 'Feni Sadar Centre 2') },
  { id: 'c-fulgazi', upazila: 'fulgazi', name: L('ফুলগাজী কেন্দ্র', 'Fulgazi Centre') },
  { id: 'c-parshuram', upazila: 'parshuram', name: L('পরশুরাম কেন্দ্র', 'Parshuram Centre') },
  { id: 'c-chhagalnaiya', upazila: 'chhagalnaiya', name: L('ছাগলনাইয়া কেন্দ্র', 'Chhagalnaiya Centre') },
  { id: 'c-daganbhuiyan', upazila: 'daganbhuiyan', name: L('দাগনভূঞা কেন্দ্র', 'Daganbhuiyan Centre') },
  { id: 'c-sonagazi', upazila: 'sonagazi', name: L('সোনাগাজী কেন্দ্র', 'Sonagazi Centre') },
];

export const SUBJECTS: Record<Subject, L> = {
  math: L('গণিত', 'Mathematics'),
  iq: L('আইকিউ ও লজিক', 'IQ & Logic'),
  science: L('বিজ্ঞান ও STEM', 'Science & STEM'),
  english: L('ইংরেজি ও ভাষা', 'English & Language'),
  general: L('বৃত্তি ও সাধারণ', 'Scholarship & General'),
};

export const CATEGORIES: { id: Category; min: number; max: number; name: L }[] = [
  { id: 'primary', min: 3, max: 5, name: L('প্রাথমিক (৩য়–৫ম)', 'Primary (Class 3–5)') },
  { id: 'junior', min: 6, max: 8, name: L('জুনিয়র (৬ষ্ঠ–৮ম)', 'Junior (Class 6–8)') },
  { id: 'secondary', min: 9, max: 10, name: L('মাধ্যমিক (৯ম–১০ম)', 'Secondary (Class 9–10)') },
  { id: 'higher', min: 11, max: 12, name: L('উচ্চ মাধ্যমিক (১১–১২)', 'Higher Secondary (11–12)') },
];
export const categoryOf = (cls: number) => CATEGORIES.find((c) => cls >= c.min && cls <= c.max) ?? CATEGORIES[0];

/* ---------------------------------- seed ---------------------------------- */

const rules: L[] = [
  L('পরীক্ষা শুরুর ৩০ মিনিট আগে কেন্দ্রে উপস্থিত থাকতে হবে।', 'Reach the centre 30 minutes before the exam.'),
  L('প্রিন্ট করা প্রবেশপত্র ও কালো/নীল বলপয়েন্ট কলম সঙ্গে আনতে হবে।', 'Bring the printed admit card and a black or blue ballpoint pen.'),
  L('ক্যালকুলেটর, মোবাইল ফোন ও স্মার্টওয়াচ নিষিদ্ধ।', 'Calculators, mobile phones and smartwatches are not allowed.'),
  L('OMR শিটে রোল নম্বর সঠিকভাবে পূরণ করতে হবে।', 'Fill in your roll number correctly on the OMR sheet.'),
];
const includes: L[] = [
  L('প্রবেশপত্র', 'Admit card'),
  L('অনলাইন মক প্র্যাকটিস', 'Online mock practice'),
  L('স্টাডি কিট ও সিলেবাস', 'Study kit and syllabus'),
  L('সনদ ও পুরস্কার', 'Certificate and awards'),
];
const exam = (e: Omit<Exam, 'rules' | 'includes'>): Exam => ({ ...e, rules, includes });

const seedExams: Exam[] = [
  exam({
    id: 'math-festival-s4', title: L('FYC গণিত উৎসব — সিজন ০৪', 'FYC Math Festival — Season 04'),
    summary: L('ফেনী জেলার ৬ উপজেলার শিক্ষার্থীদের জন্য বার্ষিক গণিত উৎসব: অলিম্পিয়াড, ধাঁধা ও প্রশ্নোত্তর পর্ব।', 'The annual maths festival for students of all six upazilas of Feni: olympiad paper, puzzles and an open Q&A.'),
    subjects: ['math', 'iq'], level: 'district', classMin: 3, classMax: 12, regDeadline: '2026-12-31', examDate: '2027-01-15', time: '10:00', durationMin: 75, fee: 150, totalMarks: 100, published: false,
    syllabus: [L('সংখ্যাতত্ত্ব ও পাটিগণিত', 'Number theory and arithmetic'), L('বীজগণিত (শ্রেণি অনুযায়ী)', 'Algebra (by class level)'), L('জ্যামিতি ও পরিমাপ', 'Geometry and mensuration'), L('গণনাতত্ত্ব ও যুক্তি', 'Counting and reasoning')],
  }),
  exam({
    id: 'merit-iq', title: L('ফেনী জেলা মেধা ও আইকিউ অলিম্পিয়াড', 'Feni District Merit & IQ Olympiad'),
    summary: L('পাঠ্যবইয়ের বাইরের যুক্তি, বিশ্লেষণ ও সাধারণ মেধা যাচাই।', 'Tests reasoning, analysis and general merit beyond the textbook.'),
    subjects: ['iq', 'general'], level: 'district', classMin: 5, classMax: 10, regDeadline: '2027-01-10', examDate: '2027-01-29', time: '10:00', durationMin: 60, fee: 120, totalMarks: 100, published: false,
    syllabus: [L('সিরিজ ও প্যাটার্ন', 'Series and patterns'), L('সম্পর্ক ও দিক নির্ণয়', 'Relations and directions'), L('সাধারণ জ্ঞান', 'General knowledge')],
  }),
  exam({
    id: 'mental-math', title: L('মেন্টাল ম্যাথ ও স্পিড চ্যালেঞ্জ', 'Mental Math & Speed Challenge'),
    summary: L('কাগজ-কলম কম, গতি বেশি। দ্রুত ও নির্ভুল হিসাবের প্রতিযোগিতা।', 'Little paper, lots of speed. A contest of fast and accurate calculation.'),
    subjects: ['math'], level: 'upazila', classMin: 3, classMax: 8, regDeadline: '2026-12-18', examDate: '2026-12-26', time: '15:00', durationMin: 30, fee: 80, totalMarks: 50, published: false,
    syllabus: [L('যোগ, বিয়োগ, গুণ, ভাগ', 'Four operations'), L('বর্গ, ঘন ও শতকরা', 'Squares, cubes and percentages')],
  }),
  exam({
    id: 'junior-stem', title: L('জুনিয়র বিজ্ঞান ও STEM অলিম্পিয়াড', 'Junior Science & STEM Olympiad'),
    summary: L('পর্যবেক্ষণ, পরীক্ষণ ও বৈজ্ঞানিক চিন্তার অলিম্পিয়াড।', 'An olympiad of observation, experiment and scientific thinking.'),
    subjects: ['science'], level: 'district', classMin: 6, classMax: 10, regDeadline: '2027-01-20', examDate: '2027-02-12', time: '10:30', durationMin: 60, fee: 130, totalMarks: 100, published: false,
    syllabus: [L('পদার্থ ও শক্তি', 'Matter and energy'), L('জীবজগৎ ও পরিবেশ', 'Life and environment'), L('প্রযুক্তি ও কম্পিউটার', 'Technology and computing')],
  }),
  exam({
    id: 'english-lang', title: L('FYC ইংরেজি ও ভাষা অলিম্পিয়াড', 'FYC English & Language Olympiad'),
    summary: L('শব্দভান্ডার, ব্যাকরণ ও বোধগম্যতা।', 'Vocabulary, grammar and comprehension.'),
    subjects: ['english'], level: 'upazila', classMin: 4, classMax: 10, regDeadline: '2026-11-30', examDate: '2026-12-19', time: '10:00', durationMin: 60, fee: 100, totalMarks: 100, published: false,
    syllabus: [L('শব্দভান্ডার', 'Vocabulary'), L('ব্যাকরণ', 'Grammar'), L('অনুচ্ছেদ বোঝা', 'Reading comprehension')],
  }),
  exam({
    id: 'scholarship-2026', title: L('FYC মেধাবৃত্তি পরীক্ষা ২০২৬', 'FYC Merit Scholarship Exam 2026'),
    summary: L('বাংলা, ইংরেজি, গণিত ও বিজ্ঞান মিলিয়ে সমন্বিত বৃত্তি পরীক্ষা।', 'A combined scholarship paper covering Bangla, English, maths and science.'),
    subjects: ['general', 'math', 'english'], level: 'district', classMin: 3, classMax: 10, regDeadline: '2026-10-20', examDate: '2026-11-13', time: '10:00', durationMin: 90, fee: 200, totalMarks: 100, published: true,
    syllabus: [L('বাংলা ২৫ নম্বর', 'Bangla, 25 marks'), L('ইংরেজি ২৫ নম্বর', 'English, 25 marks'), L('গণিত ৩০ নম্বর', 'Mathematics, 30 marks'), L('বিজ্ঞান ও সাধারণ জ্ঞান ২০ নম্বর', 'Science and general knowledge, 20 marks')],
  }),
];

type Seed = [string, string, string, string, number, string, string, number | null];
const seedStudents: Seed[] = [
  // examId, nameBn, nameEn, school, class, upazila, centre, marks
  ['scholarship-2026', 'আরিফা সুলতানা', 'Arifa Sultana', 'Sample High School, Feni', 8, 'sadar', 'c-sadar-1', 91],
  ['scholarship-2026', 'তানভীর হাসান', 'Tanvir Hasan', 'Sample High School, Fulgazi', 8, 'fulgazi', 'c-fulgazi', 84],
  ['scholarship-2026', 'নুসরাত জাহান', 'Nusrat Jahan', 'Sample Girls School, Parshuram', 7, 'parshuram', 'c-parshuram', 78],
  ['scholarship-2026', 'সাকিব আল মাহমুদ', 'Sakib Al Mahmud', 'Sample Madrasa, Sonagazi', 6, 'sonagazi', 'c-sonagazi', 66],
  ['scholarship-2026', 'মাহিন চৌধুরী', 'Mahin Chowdhury', 'Sample School, Daganbhuiyan', 5, 'daganbhuiyan', 'c-daganbhuiyan', 88],
  ['scholarship-2026', 'ফাতিমা রহমান', 'Fatima Rahman', 'Sample School, Chhagalnaiya', 8, 'chhagalnaiya', 'c-chhagalnaiya', 73],
  ['math-festival-s4', 'রাইয়ান করিম', 'Raiyan Karim', 'Sample High School, Feni', 9, 'sadar', 'c-sadar-2', null],
  ['math-festival-s4', 'সুমাইয়া আক্তার', 'Sumaiya Akter', 'Sample School, Daganbhuiyan', 6, 'daganbhuiyan', 'c-daganbhuiyan', null],
  ['mental-math', 'ইমরান হোসেন', 'Imran Hossain', 'Sample Primary School, Fulgazi', 4, 'fulgazi', 'c-fulgazi', null],
];

const seedRegistrations: Registration[] = seedStudents.map(([examId, nameBn, nameEn, school, cls, upazila, center, marks], i) => ({
  roll: `FYC-2026-${1001 + i}`, examId, nameBn, nameEn, school, cls, upazila, center,
  mobile: `0170000000${i + 1}`, photo: '', txn: `SAMPLE-TXN-${1001 + i}`, verified: true, marks,
  createdAt: '2026-10-05',
}));

const seed = (): Database => ({
  exams: seedExams,
  registrations: seedRegistrations,
  notices: [
    { id: 'n1', category: 'routine', date: '2026-12-10', title: L('মেন্টাল ম্যাথ চ্যালেঞ্জের রুটিন', 'Routine: Mental Math Challenge'), body: L('২৬ ডিসেম্বর বিকাল ৩টায় নিজ নিজ উপজেলা কেন্দ্রে পরীক্ষা অনুষ্ঠিত হবে।', 'The exam is on 26 December at 3:00 PM at your upazila centre.') },
    { id: 'n2', category: 'seat', date: '2026-12-08', title: L('ইংরেজি অলিম্পিয়াডের আসন বিন্যাস', 'Seat plan: English Olympiad'), body: L('আসন বিন্যাস প্রবেশপত্রে দেখা যাবে। কেন্দ্রে নোটিশ বোর্ডেও টাঙানো থাকবে।', 'Your room appears on the admit card and will also be posted at the centre.') },
    { id: 'n3', category: 'result', date: '2026-11-28', title: L('মেধাবৃত্তি ২০২৬ এর ফল প্রকাশিত', 'Scholarship 2026 results are live'), body: L('রোল নম্বর দিয়ে ফলাফল দেখুন ও সনদ ডাউনলোড করুন।', 'Search by roll number to see your result and download the certificate.') },
    { id: 'n4', category: 'general', date: '2026-12-01', title: L('গণিত উৎসব সিজন ০৪ এর নিবন্ধন চলছে', 'Math Festival Season 04 registration is open'), body: L('নিবন্ধনের শেষ তারিখ ৩১ ডিসেম্বর।', 'Registration closes on 31 December.') },
  ],
  bank: [
    { id: 'b1', kind: 'paper', subject: 'math', classes: '6–8', year: 2025, title: L('গণিত উৎসব নমুনা প্রশ্ন (জুনিয়র)', 'Math Festival sample paper (Junior)'), content: '1. Find the sum of all two-digit multiples of 9.\n2. A rectangle has perimeter 40 cm. What is its largest possible area?\n3. How many 3-digit numbers have all digits different?\n4. The average of 5 consecutive even numbers is 24. Find the largest.\n5. In how many ways can 4 students stand in a line?' },
    { id: 'b2', kind: 'paper', subject: 'iq', classes: '5–10', year: 2025, title: L('আইকিউ অলিম্পিয়াড নমুনা প্রশ্ন', 'IQ Olympiad sample paper'), content: '1. 2, 6, 12, 20, 30, ?\n2. If CAT is coded as DBU, how is DOG coded?\n3. A man walks 3 km north, then 4 km east. How far is he from the start?\n4. Which does not belong: square, circle, triangle, cube?' },
    { id: 'b3', kind: 'syllabus', subject: 'science', classes: '6–10', year: 2026, title: L('জুনিয়র STEM সিলেবাস গাইড', 'Junior STEM syllabus guide'), content: 'Matter and energy: states of matter, force, motion, light, electricity.\nLife and environment: cells, food chains, human body, climate.\nTechnology: computer basics, simple algorithms, internet safety.' },
    { id: 'b4', kind: 'paper', subject: 'english', classes: '4–7', year: 2025, title: L('ইংরেজি অলিম্পিয়াড নমুনা প্রশ্ন', 'English Olympiad sample paper'), content: '1. Write the plural of: child, leaf, mouse.\n2. Choose the synonym of "rapid".\n3. Fill in: She ___ to school every day. (go)\n4. Rewrite in past tense: I eat rice.' },
  ],
  seats: [
    { id: 's1', examId: 'scholarship-2026', center: 'c-sadar-1', room: '101', from: 1001, to: 1001 },
    { id: 's2', examId: 'math-festival-s4', center: 'c-sadar-2', room: '204', from: 1007, to: 1040 },
  ],
  events: [
    { id: 'award-2026', flagship: true, title: L('FYC কৃতী শিক্ষার্থী সংবর্ধনা ও পুরস্কার বিতরণ ২০২৬', 'FYC Merit Reception & Grand Award Ceremony 2026'), date: '2027-01-08', time: '09:30', upazila: 'sadar', venue: L('ফেনী সদর (ভেন্যু পরে জানানো হবে)', 'Feni Sadar (venue to be announced)'), overview: L('মেধাবৃত্তি ২০২৬ এর কৃতী শিক্ষার্থী, তাদের অভিভাবক ও শিক্ষকদের নিয়ে দিনব্যাপী আয়োজন।', 'A day-long ceremony for Scholarship 2026 achievers, their guardians and teachers.'), highlights: [L('ক্রেস্ট, সনদ ও বই পুরস্কার', 'Crests, certificates and book prizes'), L('ক্যারিয়ার ও উচ্চশিক্ষা বিষয়ক আলোচনা', 'Career and higher-study talk'), L('সাংস্কৃতিক পরিবেশনা', 'Cultural performances'), L('সেরা শিক্ষা প্রতিষ্ঠান সম্মাননা', 'Recognition for leading institutions')] },
    { id: 'workshop-math', flagship: false, title: L('গণিত অলিম্পিয়াড প্রস্তুতি কর্মশালা', 'Math Olympiad preparation workshop'), date: '2027-01-02', time: '14:00', upazila: 'daganbhuiyan', venue: L('দাগনভূঞা', 'Daganbhuiyan'), overview: L('সমস্যা সমাধানের কৌশল নিয়ে হাতে-কলমে ক্লাস।', 'A hands-on class on problem-solving strategies.'), highlights: [] },
  ],
  gallery: [
    { id: 'g1', caption: L('গণিত উৎসব', 'Math festival'), image: '' },
    { id: 'g2', caption: L('পুরস্কার বিতরণী', 'Prize giving'), image: '' },
    { id: 'g3', caption: L('বিজ্ঞান কর্মশালা', 'Science workshop'), image: '' },
    { id: 'g4', caption: L('বৃত্তি পরীক্ষা কেন্দ্র', 'Scholarship exam centre'), image: '' },
  ],
  scores: [
    { setId: 'mock-math', name: 'Arifa (sample)', score: 6, total: 6, seconds: 142 },
    { setId: 'mock-math', name: 'Raiyan (sample)', score: 5, total: 6, seconds: 165 },
    { setId: 'mock-iq', name: 'Nusrat (sample)', score: 5, total: 6, seconds: 130 },
  ],
  rsvps: [],
});

/* ------------------------------- mock tests ------------------------------- */

const q = (bn: string, en: string, opts: (string | L)[], answer: number, whyBn: string, whyEn: string): MockQuestion => ({
  q: L(bn, en), options: opts.map((o) => (typeof o === 'string' ? L(o, o) : o)), answer, why: L(whyBn, whyEn),
});

export const MOCK_SETS: MockSet[] = [
  {
    id: 'mock-math', subject: 'math', minutes: 6, title: L('গণিত অনুশীলন', 'Mathematics practice'),
    questions: [
      q('১ থেকে ২০ পর্যন্ত সংখ্যার যোগফল কত?', 'What is the sum of the numbers 1 to 20?', ['200', '210', '220', '190'], 1, 'n(n+1)/2 = 20×21/2 = 210', 'n(n+1)/2 = 20×21/2 = 210'),
      q('৪৮ ও ৬০ এর গ.সা.গু কত?', 'What is the HCF of 48 and 60?', ['6', '8', '12', '24'], 2, '48 = 12×4, 60 = 12×5', '48 = 12×4 and 60 = 12×5'),
      q('৮০ এর ১৫% কত?', 'What is 15% of 80?', ['10', '12', '15', '18'], 1, '১০% = ৮ এবং ৫% = ৪, মোট ১২', '10% is 8 and 5% is 4, total 12'),
      q('একটি ত্রিভুজের দুটি কোণ ৫০° ও ৬০° হলে তৃতীয়টি কত?', 'Two angles of a triangle are 50° and 60°. What is the third?', ['60°', '70°', '80°', '90°'], 1, 'তিন কোণের যোগফল ১৮০°', 'The three angles add to 180°'),
      q('3x + 7 = 25 হলে x = ?', 'If 3x + 7 = 25, then x = ?', ['4', '5', '6', '7'], 2, '3x = 18, তাই x = 6', '3x = 18, so x = 6'),
      q('১০০ এর চেয়ে ছোট সবচেয়ে বড় মৌলিক সংখ্যা কোনটি?', 'What is the largest prime below 100?', ['91', '93', '97', '99'], 2, '91 = 7×13, 93 = 3×31, 99 = 9×11', '91 = 7×13, 93 = 3×31, 99 = 9×11'),
    ],
  },
  {
    id: 'mock-iq', subject: 'iq', minutes: 6, title: L('আইকিউ ও যুক্তি', 'IQ & logic'),
    questions: [
      q('২, ৬, ১২, ২০, ৩০, ?', '2, 6, 12, 20, 30, ?', ['36', '40', '42', '44'], 2, 'পার্থক্য ৪, ৬, ৮, ১০, ১২', 'The gaps are 4, 6, 8, 10, 12'),
      q('CAT = DBU হলে DOG = ?', 'If CAT is coded DBU, DOG is coded?', ['EPH', 'CNF', 'EPG', 'FQI'], 0, 'প্রতিটি অক্ষর এক ঘর সামনে', 'Each letter moves one step forward'),
      q('৩ কিমি উত্তরে, তারপর ৪ কিমি পূর্বে গেলে শুরু থেকে দূরত্ব?', 'Walk 3 km north, then 4 km east. Distance from the start?', ['5 km', '6 km', '7 km', '12 km'], 0, '√(9+16) = 5', '√(9+16) = 5'),
      q('কোনটি আলাদা?', 'Which one does not belong?', [L('বর্গ', 'Square'), L('বৃত্ত', 'Circle'), L('ত্রিভুজ', 'Triangle'), L('ঘনক', 'Cube')], 3, 'ঘনক ত্রিমাত্রিক, বাকিগুলো দ্বিমাত্রিক', 'A cube is solid; the others are flat'),
      q('আজ শনিবার হলে ১০০ দিন পর কী বার?', 'If today is Saturday, what day is it after 100 days?', [L('রবিবার', 'Sunday'), L('সোমবার', 'Monday'), L('মঙ্গলবার', 'Tuesday'), L('বুধবার', 'Wednesday')], 1, '১০০ ÷ ৭ এর ভাগশেষ ২', '100 leaves remainder 2 when divided by 7'),
      q('বই : পড়া :: কলম : ?', 'Book : read :: pen : ?', [L('কাগজ', 'Paper'), L('লেখা', 'Write'), L('কালি', 'Ink'), L('আঁকড়ে ধরা', 'Grip')], 1, 'বস্তু ও তার কাজ', 'An object and what you do with it'),
    ],
  },
  {
    id: 'mock-science', subject: 'science', minutes: 5, title: L('বিজ্ঞান ও STEM', 'Science & STEM'),
    questions: [
      q('পানির রাসায়নিক সংকেত কোনটি?', 'What is the chemical formula of water?', ['CO2', 'H2O', 'O2', 'NaCl'], 1, 'দুটি হাইড্রোজেন ও একটি অক্সিজেন', 'Two hydrogen atoms and one oxygen'),
      q('বলের SI একক কী?', 'What is the SI unit of force?', ['Joule', 'Newton', 'Watt', 'Pascal'], 1, 'বল = ভর × ত্বরণ, একক নিউটন', 'Force = mass × acceleration, in newtons'),
      q('সালোকসংশ্লেষণে উদ্ভিদ কোন গ্যাস গ্রহণ করে?', 'Which gas do plants take in for photosynthesis?', [L('অক্সিজেন', 'Oxygen'), L('নাইট্রোজেন', 'Nitrogen'), L('কার্বন ডাই-অক্সাইড', 'Carbon dioxide'), L('হাইড্রোজেন', 'Hydrogen')], 2, 'CO2 ও পানি থেকে খাদ্য তৈরি হয়', 'Food is made from CO2 and water'),
      q('সূর্যের সবচেয়ে কাছের গ্রহ?', 'Which planet is closest to the Sun?', [L('শুক্র', 'Venus'), L('বুধ', 'Mercury'), L('মঙ্গল', 'Mars'), L('পৃথিবী', 'Earth')], 1, 'বুধ প্রথম গ্রহ', 'Mercury is the first planet'),
      q('কম্পিউটারের অস্থায়ী মেমোরি কোনটি?', 'Which is a computer’s temporary memory?', ['ROM', 'RAM', 'SSD', 'DVD'], 1, 'বিদ্যুৎ গেলে RAM মুছে যায়', 'RAM is cleared when power is off'),
    ],
  },
  {
    id: 'mock-english', subject: 'english', minutes: 5, title: L('ইংরেজি অনুশীলন', 'English practice'),
    questions: [
      q('"rapid" এর সমার্থক শব্দ?', 'Synonym of "rapid"?', ['slow', 'quick', 'weak', 'late'], 1, 'rapid = quick', 'Rapid means quick'),
      q('She ___ to school every day.', 'She ___ to school every day.', ['go', 'goes', 'going', 'gone'], 1, 'Third person singular এ goes', 'Third person singular takes "goes"'),
      q('"child" এর plural?', 'Plural of "child"?', ['childs', 'childes', 'children', 'childrens'], 2, 'অনিয়মিত plural', 'An irregular plural'),
      q('"ancient" এর বিপরীত শব্দ?', 'Antonym of "ancient"?', ['old', 'modern', 'historic', 'past'], 1, 'ancient ↔ modern', 'Ancient is the opposite of modern'),
      q('He is ___ honest man.', 'He is ___ honest man.', ['a', 'an', 'the', 'no article'], 1, '"honest" স্বরধ্বনি দিয়ে শুরু', '"Honest" starts with a vowel sound'),
    ],
  },
  {
    id: 'mock-general', subject: 'general', minutes: 5, title: L('সাধারণ জ্ঞান', 'General knowledge'),
    questions: [
      q('বাংলাদেশের স্বাধীনতা দিবস কবে?', 'When is Bangladesh’s Independence Day?', [L('২৬ মার্চ', '26 March'), L('১৬ ডিসেম্বর', '16 December'), L('২১ ফেব্রুয়ারি', '21 February'), L('১৪ এপ্রিল', '14 April')], 0, '২৬ মার্চ স্বাধীনতা দিবস, ১৬ ডিসেম্বর বিজয় দিবস', '26 March is Independence Day; 16 December is Victory Day'),
      q('ফেনী জেলায় কয়টি উপজেলা?', 'How many upazilas does Feni district have?', ['4', '5', '6', '7'], 2, 'সদর, ফুলগাজী, পরশুরাম, ছাগলনাইয়া, দাগনভূঞা, সোনাগাজী', 'Sadar, Fulgazi, Parshuram, Chhagalnaiya, Daganbhuiyan, Sonagazi'),
      q('ফেনী কোন বিভাগে?', 'Which division is Feni in?', [L('ঢাকা', 'Dhaka'), L('চট্টগ্রাম', 'Chattogram'), L('সিলেট', 'Sylhet'), L('বরিশাল', 'Barishal')], 1, 'ফেনী চট্টগ্রাম বিভাগে', 'Feni is in Chattogram Division'),
      q('বাংলাদেশের জাতীয় ফুল?', 'National flower of Bangladesh?', [L('গোলাপ', 'Rose'), L('শাপলা', 'Water lily'), L('পদ্ম', 'Lotus'), L('বেলি', 'Jasmine')], 1, 'শাপলা জাতীয় ফুল', 'The water lily (shapla)'),
    ],
  },
];

/* --------------------------------- service -------------------------------- */

const KEY = 'fyc-db-v1';
let cache: Database | null = null;
const listeners = new Set<() => void>();
let version = 0;
let persistError = false;

function load(): Database {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Database> | null;
      const defaults = seed();
      // A damaged or older browser record must not replace required arrays with null/objects.
      cache = {
        ...defaults,
        exams: Array.isArray(saved?.exams) ? saved.exams : defaults.exams,
        registrations: Array.isArray(saved?.registrations) ? saved.registrations : defaults.registrations,
        notices: Array.isArray(saved?.notices) ? saved.notices : defaults.notices,
        bank: Array.isArray(saved?.bank) ? saved.bank : defaults.bank,
        seats: Array.isArray(saved?.seats) ? saved.seats : defaults.seats,
        events: Array.isArray(saved?.events) ? saved.events : defaults.events,
        gallery: Array.isArray(saved?.gallery) ? saved.gallery : defaults.gallery,
        scores: Array.isArray(saved?.scores) ? saved.scores : defaults.scores,
        rsvps: Array.isArray(saved?.rsvps) ? saved.rsvps : defaults.rsvps,
      };
    }
  } catch {
    // Storage may be blocked or contain invalid JSON; keep the app usable with sample data.
    cache = null;
  }
  return (cache ??= seed());
}

function commit(patch: Partial<Database>) {
  cache = { ...load(), ...patch };
  version++;
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
    persistError = false;
  } catch {
    persistError = true;
  }
  listeners.forEach((f) => f());
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const rollNumber = (roll: string) => {
  const match = /(?:^|-)(\d+)$/.exec(String(roll ?? '').trim());
  const value = match ? Number(match[1]) : NaN;
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
};

/** Accepts "FYC-2026-1001", "fyc 1001", "১০০১" and so on. */
function currentBangladeshYear(): string {
  return new Intl.DateTimeFormat('en', { timeZone: 'Asia/Dhaka', year: 'numeric' }).format(new Date());
}

function rollYearForExam(examId: string): string {
  const exam = load().exams.find((item) => item.id === examId);
  const match = exam?.examDate.match(/^(20\d{2})-/);
  return match?.[1] ?? currentBangladeshYear();
}

function currentBangladeshDate(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Accepts FYC-2027-1001, FYC 1001, FYC2027-1001 and Bengali digits. */
export function normalizeRoll(input: string): string {
  const ascii = input.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const compact = ascii.toUpperCase().replace(/\s+/g, '');
  const match = compact.match(/^(?:FYC-?)?(?:(20\d{2})-?)?(\d{4,6})$/);
  return match ? `FYC-${match[1] ?? currentBangladeshYear()}-${match[2]}` : ascii.trim().toUpperCase();
}
export const normalizeMobile = (m: string) =>
  m.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[^\d]/g, '').replace(/^88/, '');

/** Local, deterministic check code. With a backend, issue and sign these server-side. */
export function certificateCode(r: Registration): string {
  let h = 2166136261;
  for (const ch of `${r.roll}|${r.examId}|${r.marks}|FYC`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const year = /^FYC-(20\d{2})-/.exec(r.roll)?.[1] ?? currentBangladeshYear();
  return `FYC-C${year.slice(-2)}-${h.toString(36).toUpperCase().padStart(7, '0')}`;
}

export interface Result {
  reg: Registration;
  exam: Exam;
  percent: number;
  districtRank: number;
  upazilaRank: number;
  participants: number;
  merit: boolean;
  code: string;
}

export const dataService = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  getVersion: () => version,
  hasPersistError: () => persistError,
  get: load,
  reset() { cache = seed(); commit({}); },

  exam: (id: string) => load().exams.find((e) => e.id === id),
  saveExam(e: Exam) {
    const list = load().exams;
    commit({ exams: list.some((x) => x.id === e.id) ? list.map((x) => (x.id === e.id ? e : x)) : [...list, e] });
  },

  register(input: Omit<Registration, 'roll' | 'verified' | 'marks' | 'createdAt'>): Registration {
    const list = load().registrations;
    const dup = list.find((r) => r.examId === input.examId && r.mobile === input.mobile && r.nameEn.toLowerCase() === input.nameEn.toLowerCase());
    if (dup) return dup;
    const next = list.reduce((max, r) => Math.max(max, rollNumber(r.roll)), 1000) + 1;
    const year = rollYearForExam(input.examId);
    const reg: Registration = { ...input, roll: `FYC-${year}-${next}`, verified: false, marks: null, createdAt: currentBangladeshDate(), source: 'online' };
    commit({ registrations: [...list, reg] });
    return reg;
  },
  findRegistrations(term: string): Registration[] {
    const mobile = normalizeMobile(term);
    const roll = normalizeRoll(term);
    return load().registrations.filter((r) => r.roll === roll || (mobile.length === 11 && r.mobile === mobile));
  },
  updateRegistration(roll: string, patch: Partial<Registration>) {
    commit({ registrations: load().registrations.map((r) => (r.roll === roll ? { ...r, ...patch, roll: r.roll } : r)) });
  },
  /** Validate and persist a marks import in one write, so a failure cannot leave a half-imported file. */
  updateMarks(updates: { roll: string; marks: number }[], examId: string, totalMarks: number) {
    if (!updates.length || !Number.isFinite(totalMarks) || totalMarks <= 0) {
      throw new Error('No valid marks were supplied.');
    }
    const registrations = load().registrations;
    const seen = new Set<string>();
    const marksByRoll = new Map<string, number>();
    for (const item of updates) {
      if (seen.has(item.roll)) throw new Error('Duplicate roll number in marks import.');
      const student = registrations.find((r) => r.roll === item.roll && r.examId === examId);
      if (!student || !student.verified) throw new Error('Student not found or registration is not verified.');
      if (!Number.isFinite(item.marks) || item.marks < 0 || item.marks > totalMarks) {
        throw new Error('Marks are outside the allowed range.');
      }
      seen.add(item.roll);
      marksByRoll.set(item.roll, item.marks);
    }
    commit({
      registrations: registrations.map((r) =>
        marksByRoll.has(r.roll) && r.examId === examId ? { ...r, marks: marksByRoll.get(r.roll)! } : r
      ),
    });
  },
  deleteRegistration(roll: string) { commit({ registrations: load().registrations.filter((r) => r.roll !== roll) }); },

  seatFor(r: Registration): SeatPlan | undefined {
    const n = rollNumber(r.roll);
    return load().seats.find((s) => s.examId === r.examId && s.center === r.center && n >= s.from && n <= s.to);
  },
  addSeat(s: Omit<SeatPlan, 'id'>) { commit({ seats: [...load().seats, { ...s, id: uid() }] }); },
  deleteSeat(id: string) { commit({ seats: load().seats.filter((s) => s.id !== id) }); },

  setPublished(examId: string, published: boolean) {
    commit({ exams: load().exams.map((e) => (e.id === examId ? { ...e, published, publishAt: published ? null : e.publishAt } : e)) });
  },
  setPublishAt(examId: string, publishAt: string | null) {
    commit({ exams: load().exams.map((e) => (e.id === examId ? { ...e, publishAt, published: false } : e)) });
  },
  publishDueExams(now = Date.now()) {
    const due = load().exams.filter((e) => !e.published && e.publishAt && Date.parse(e.publishAt) <= now);
    if (due.length) commit({ exams: load().exams.map((e) => due.some((d) => d.id === e.id) ? { ...e, published: true, publishAt: null } : e) });
    return due.length;
  },
  addManualRegistration(input: Omit<Registration, 'roll' | 'verified' | 'marks' | 'createdAt' | 'source'>): Registration {
    const list = load().registrations;
    const next = list.reduce((max, r) => Math.max(max, rollNumber(r.roll)), 1000) + 1;
    const year = rollYearForExam(input.examId);
    const reg: Registration = { ...input, roll: `FYC-${year}-${next}`, verified: true, marks: null, createdAt: currentBangladeshDate(), source: 'offline' };
    commit({ registrations: [...list, reg] });
    return reg;
  },
  /** Ranks are within the same exam and class category. Ties share a rank. */
  result(roll: string): Result | null {
    const reg = load().registrations.find((r) => r.roll === normalizeRoll(roll));
    if (!reg || !reg.verified || reg.marks === null || !Number.isFinite(reg.marks)) return null;
    const ex = this.exam(reg.examId);
    if (!ex || !ex.published || !Number.isFinite(ex.totalMarks) || ex.totalMarks <= 0 || reg.marks < 0 || reg.marks > ex.totalMarks) return null;
    const cat = categoryOf(reg.cls).id;
    const peers = load().registrations.filter((r) =>
      r.examId === reg.examId && r.verified && r.marks !== null && Number.isFinite(r.marks) &&
      r.marks >= 0 && r.marks <= ex.totalMarks && categoryOf(r.cls).id === cat
    );
    const rank = (set: Registration[]) => 1 + set.filter((r) => r.marks! > reg.marks!).length;
    const percent = Math.round((reg.marks / ex.totalMarks) * 100);
    return {
      reg, exam: ex, percent,
      districtRank: rank(peers),
      upazilaRank: rank(peers.filter((r) => r.upazila === reg.upazila)),
      participants: peers.length,
      merit: percent >= 80,
      code: certificateCode(reg),
    };
  },
  verifyCertificate(code: string): Result | null {
    const want = code.trim().toUpperCase();
    for (const r of load().registrations) {
      if (r.marks !== null && certificateCode(r) === want) return this.result(r.roll);
    }
    return null;
  },

  addNotice(n: Omit<Notice, 'id'>) { commit({ notices: [{ ...n, id: uid() }, ...load().notices] }); },
  deleteNotice(id: string) { commit({ notices: load().notices.filter((n) => n.id !== id) }); },
  addBankItem(b: Omit<BankItem, 'id'>) { commit({ bank: [{ ...b, id: uid() }, ...load().bank] }); },
  deleteBankItem(id: string) { commit({ bank: load().bank.filter((b) => b.id !== id) }); },
  addGallery(g: Omit<GalleryItem, 'id'>) { commit({ gallery: [...load().gallery, { ...g, id: uid() }] }); },
  deleteGallery(id: string) { commit({ gallery: load().gallery.filter((g) => g.id !== id) }); },
  addScore(s: Score) { commit({ scores: [...load().scores, s].slice(-200) }); },
  topScores(setId: string) {
    return load().scores.filter((s) => s.setId === setId).sort((a, b) => b.score - a.score || a.seconds - b.seconds).slice(0, 8);
  },
  rsvp(r: EventRsvp) {
    const rest = load().rsvps.filter((x) => !(x.eventId === r.eventId && x.mobile === r.mobile));
    commit({ rsvps: [...rest, r] });
  },
};
