const { onSchedule } = require('firebase-functions/v2/scheduler');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
initializeApp();
const db = getFirestore();
exports.publishScheduledResults = onSchedule({ schedule: 'every 1 minutes', timeZone: 'Asia/Dhaka', region: 'asia-south1' }, async () => {
  const now = Timestamp.now();
  const due = await db.collection('exams').where('published', '==', false).where('publishAt', '<=', now).get();
  if (due.empty) return;
  const batch = db.batch();
  for (const doc of due.docs) {
    batch.update(doc.ref, { published: true, publishedAt: now, publishAt: null });
    batch.set(db.collection('publicExams').doc(doc.id), { published: true, publishedAt: now }, { merge: true });
  }
  await batch.commit();
});
