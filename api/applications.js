import { readItems, writeItem, verifyToken, parseBody, cleanMobile, makeId, serverReady, todayDhaka } from './_lib.js';

/**
 * Student applications. Stored in Edge Config item "applications" (array).
 * Public actions: apply, status lookup (roll + mobile, or mobile list for the dashboard).
 * Admin actions: list, review (approved/rejected), delete.
 */
export default async function handler(req, res) {
  if (!serverReady) { res.status(503).json({ error: 'সার্ভার এখনো প্রস্তুত নয়।' }); return; }
  try {
    if (req.method === 'GET') {
      const items = await readItems();
      const applications = Array.isArray(items.applications) ? items.applications : [];
      const roll = String(req.query.roll || '').trim().toUpperCase();
      const mobile = cleanMobile(req.query.mobile);
      if (roll) {
        if (!mobile) { res.status(400).json({ error: 'মোবাইল নম্বর দিন।' }); return; }
        const found = applications.find((a) => String(a.roll).toUpperCase() === roll && a.mobile === mobile);
        if (!found) { res.status(404).json({ error: 'এই রোল ও মোবাইল নম্বরে কোনো আবেদন পাওয়া যায়নি।' }); return; }
        res.status(200).json({ application: found });
        return;
      }
      if (mobile) {
        res.status(200).json({ applications: applications.filter((a) => a.mobile === mobile) });
        return;
      }
      res.status(400).json({ error: 'রোল নম্বর ও মোবাইল নম্বর দিন।' });
      return;
    }

    if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
    const body = parseBody(req);
    const action = body.action;
    const items = await readItems();
    const applications = Array.isArray(items.applications) ? items.applications : [];

    if (action === 'apply') {
      const registration = items.registration || { open: true };
      if (registration.open === false) { res.status(403).json({ error: 'রেজিস্ট্রেশন এখন বন্ধ আছে। পরে আবার চেষ্টা করুন।' }); return; }
      const examId = String(body.examId || '').trim();
      const exams = Array.isArray(items.exams) ? items.exams : [];
      const exam = exams.find((e) => e && e.id === examId);
      if (!exam) { res.status(400).json({ error: 'পরীক্ষা পাওয়া যায়নি। পাতাটি রিফ্রেশ করে আবার চেষ্টা করুন।' }); return; }
      const name = String(body.name || '').trim().slice(0, 80);
      const cls = Number(body.cls);
      const school = String(body.school || '').trim().slice(0, 120);
      const upazila = String(body.upazila || '').trim().slice(0, 40);
      const mobile = cleanMobile(body.mobile);
      if (name.length < 2) { res.status(400).json({ error: 'শিক্ষার্থীর পূর্ণ নাম লিখুন।' }); return; }
      if (!Number.isFinite(cls) || cls < (exam.classMin || 1) || cls > (exam.classMax || 12)) { res.status(400).json({ error: 'এই পরীক্ষার জন্য শ্রেণি সঠিক নয়।' }); return; }
      if (school.length < 2) { res.status(400).json({ error: 'বিদ্যালয়ের নাম লিখুন।' }); return; }
      if (!upazila) { res.status(400).json({ error: 'উপজেলা বাছুন।' }); return; }
      if (!/^01[3-9]\d{8}$/.test(mobile)) { res.status(400).json({ error: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।' }); return; }
      if (applications.some((a) => a.mobile === mobile && a.examId === examId)) { res.status(409).json({ error: 'এই মোবাইল নম্বর দিয়ে এই পরীক্ষায় আগেই আবেদন করা হয়েছে। “অবস্থা দেখুন” থেকে দেখুন।' }); return; }
      const year = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 4);
      const prefix = `FYC-${year}-`;
      const highest = applications.reduce((max, a) => { const m = String(a.roll || '').match(/^FYC-\d{4}-(\d+)$/); return m ? Math.max(max, Number(m[1])) : max; }, 1000);
      const application = {
        id: makeId('app'),
        roll: prefix + String(highest + 1).padStart(4, '0'),
        examId,
        examTitle: (exam.title && (exam.title.bn || exam.title.en)) || exam.id,
        examDate: exam.examDate || '',
        name, cls, school, upazila, mobile,
        provider: String(body.provider || '').slice(0, 20),
        fee: Number(exam.fee) || 0,
        status: 'pending',
        createdAt: todayDhaka(),
      };
      applications.unshift(application);
      await writeItem('applications', applications);
      res.status(200).json({ application });
      return;
    }

    if (!verifyToken(body.token)) { res.status(401).json({ error: 'অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।' }); return; }

    if (action === 'list') { res.status(200).json({ applications }); return; }

    if (action === 'review') {
      const index = applications.findIndex((a) => a.id === body.id);
      if (index < 0) { res.status(404).json({ error: 'আবেদনটি পাওয়া যায়নি।' }); return; }
      const decision = body.decision === 'rejected' ? 'rejected' : 'approved';
      applications[index] = { ...applications[index], status: decision, reviewedAt: todayDhaka() };
      await writeItem('applications', applications);
      res.status(200).json({ applications });
      return;
    }

    if (action === 'delete') {
      const next = applications.filter((a) => a.id !== body.id);
      await writeItem('applications', next);
      res.status(200).json({ applications: next });
      return;
    }

    res.status(400).json({ error: 'Unknown action' });
  } catch (error) {
    res.status(500).json({ error: error.message || 'সার্ভারে সমস্যা হয়েছে।' });
  }
}
