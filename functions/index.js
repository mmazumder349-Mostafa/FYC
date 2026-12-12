const { onSchedule } = require('firebase-functions/v2/scheduler');
const { initializeApp } = require('firebase-admin/app');
const { FieldPath, getFirestore, Timestamp } = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();
const PAGE_SIZE = 300;
const PUBLIC_EXAM_FIELDS = [
  'title', 'summary', 'subjects', 'level', 'classMin', 'classMax',
  'regDeadline', 'examDate', 'time', 'durationMin', 'fee', 'totalMarks',
  'syllabus', 'rules', 'includes',
];

function pickPublicExamFields(exam) {
  return Object.fromEntries(
    PUBLIC_EXAM_FIELDS
      .filter((key) => Object.prototype.hasOwnProperty.call(exam, key))
      .map((key) => [key, exam[key]])
  );
}

/**
 * Publishes verified, scored candidates only. Contact numbers, payment IDs and
 * uploaded photos are deliberately excluded from the public result documents.
 */
async function publishExam(examDoc, publishedAt) {
  const exam = examDoc.data();
  const totalMarks = Number(exam.totalMarks);
  const writer = db.bulkWriter();
  let lastDocument = null;

  while (true) {
    let query = db.collection('registrations')
      .where('examId', '==', examDoc.id)
      .orderBy(FieldPath.documentId())
      .limit(PAGE_SIZE);

    if (lastDocument) query = query.startAfter(lastDocument);

    const page = await query.get();
    for (const registrationDoc of page.docs) {
      const registration = registrationDoc.data();
      const marks = Number(registration.marks);

      const roll = typeof registration.roll === 'string' ? registration.roll.trim() : '';
      const nameBn = typeof registration.nameBn === 'string' ? registration.nameBn.trim() : '';
      const nameEn = typeof registration.nameEn === 'string' ? registration.nameEn.trim() : '';
      const cls = Number(registration.cls);

      if (
        registration.verified !== true ||
        registration.marks === null ||
        registration.marks === undefined ||
        !Number.isFinite(marks) ||
        !Number.isFinite(totalMarks) ||
        totalMarks <= 0 ||
        marks < 0 ||
        marks > totalMarks ||
        !roll ||
        (!nameBn && !nameEn) ||
        !Number.isSafeInteger(cls) ||
        cls < 3 ||
        cls > 12
      ) continue;

      writer.set(db.collection('publicResults').doc(registrationDoc.id), {
        published: true,
        examId: examDoc.id,
        roll,
        nameBn,
        nameEn,
        cls,
        school: String(registration.school || ''),
        upazila: String(registration.upazila || ''),
        marks,
        totalMarks,
        publishedAt,
      });
    }

    if (page.empty || page.size < PAGE_SIZE) break;
    lastDocument = page.docs[page.docs.length - 1];
  }

  // Wait for all result documents before making the exam publicly visible.
  await writer.close();

  const batch = db.batch();
  batch.update(examDoc.ref, {
    published: true,
    publishedAt,
    publishAt: null,
  });
  batch.set(db.collection('publicExams').doc(examDoc.id), {
    ...pickPublicExamFields(exam),
    published: true,
    publishedAt,
  }, { merge: true });
  await batch.commit();
}

exports.publishScheduledResults = onSchedule({
  schedule: 'every 1 minutes',
  timeZone: 'Asia/Dhaka',
  region: 'asia-south1',
  timeoutSeconds: 540,
  memory: '512MiB',
  maxInstances: 1,
}, async () => {
  const now = Timestamp.now();

  // A single-field query avoids an unnecessary composite-index dependency.
  const dueExams = await db.collection('exams')
    .where('publishAt', '<=', now)
    .get();

  for (const examDoc of dueExams.docs) {
    if (examDoc.get('published') !== false) continue;
    await publishExam(examDoc, now);
  }
});
