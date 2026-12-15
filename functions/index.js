const { onSchedule } = require('firebase-functions/v2/scheduler');
const { createHash } = require('node:crypto');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { FieldPath, FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();
const REGION = 'asia-south1';
const PAGE_SIZE = 300;
const PUBLIC_EXAM_FIELDS = ['title','summary','subjects','level','classMin','classMax','regDeadline','examDate','time','durationMin','fee','totalMarks','syllabus','rules','includes','active','featured'];

function requireUser(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in first.');
  return request.auth.uid;
}
function requireAdmin(request) {
  const uid = requireUser(request);
  if (request.auth.token.admin !== true) throw new HttpsError('permission-denied', 'Admin access required.');
  return uid;
}
function cleanText(value, max = 160) {
  if (typeof value !== 'string') throw new HttpsError('invalid-argument', 'Invalid text field.');
  const text = value.trim();
  if (!text || text.length > max) throw new HttpsError('invalid-argument', 'A required text field is empty or too long.');
  return text;
}
function validMobile(value) { return typeof value === 'string' && /^01[3-9][0-9]{8}$/.test(value); }
function pickPublicExam(exam) {
  return Object.fromEntries(PUBLIC_EXAM_FIELDS.filter((key) => Object.prototype.hasOwnProperty.call(exam, key)).map((key) => [key, exam[key]]));
}


/**
 * Creates student Auth accounts only while the Firestore registration switch is open.
 * The client never receives permission to create accounts directly.
 */
exports.createStudentAccount = onCall({ region: REGION, enforceAppCheck: false }, async (request) => {
  const mobile = String(request.data?.mobile || '').replace(/\\D/g, '');
  const password = request.data?.password;
  if (!/^01[3-9][0-9]{8}$/.test(mobile)) throw new HttpsError('invalid-argument', 'Enter a valid Bangladeshi mobile number.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new HttpsError('invalid-argument', 'Password must be between 8 and 128 characters.');
  const registrationSnap = await db.collection('settings').doc('registration').get();
  if (!registrationSnap.exists || registrationSnap.data().open !== true) {
    throw new HttpsError('failed-precondition', 'Registration is closed right now.');
  }
  const email = `${mobile}@students.fyc.invalid`;
  try {
    const user = await getAuth().createUser({ email, password, disabled: false });
    const customToken = await getAuth().createCustomToken(user.uid);
    return { customToken, uid: user.uid };
  } catch (error) {
    if (error.code === 'auth/email-already-exists') throw new HttpsError('already-exists', 'An account with this mobile number already exists. Please sign in.');
    throw new HttpsError('internal', 'Could not create the student account.');
  }
});

exports.submitApplication = onCall({ region: REGION, enforceAppCheck: false }, async (request) => {
  const uid = requireUser(request);
  const d = request.data || {};
  // Students can apply only while an admin has registration switched on.
  const registrationSnap = await db.collection('settings').doc('registration').get();
  if (!registrationSnap.exists || registrationSnap.data().open !== true) {
    throw new HttpsError('failed-precondition', 'Registration is closed right now.');
  }
  const examId = cleanText(d.examId, 100);
  const name = cleanText(d.name, 120);
  const school = cleanText(d.school, 200);
  const upazila = cleanText(d.upazila, 60);
  const cls = Number(d.currentClass);
  const mobile = String(d.mobile || '').replace(/\D/g, '');
  if (request.auth.token.email !== `${mobile}@students.fyc.invalid`) throw new HttpsError('permission-denied', 'Sign in with the same mobile number used as your Login ID.');
  const payerName = cleanText(d.payerName, 120);
  const provider = d.provider;
  const senderMobile = String(d.senderMobile || '').replace(/\D/g, '');
  const transactionId = cleanText(d.transactionId, 100).toUpperCase();
  if (!Number.isInteger(cls) || cls < 3 || cls > 12 || !validMobile(mobile) || !validMobile(senderMobile)) {
    throw new HttpsError('invalid-argument', 'Check the class and both mobile numbers.');
  }
  if (!['bkash', 'nagad'].includes(provider)) throw new HttpsError('invalid-argument', 'Choose bKash or Nagad.');

  const examRef = db.collection('exams').doc(examId);
  const userRef = db.collection('users').doc(uid);
  const regRef = db.collection('registrations').doc(`${examId}_${uid}`);
  const paymentRef = db.collection('paymentRequests').doc(`${examId}_${uid}`);
  const transactionKey = createHash('sha256').update(transactionId.toUpperCase()).digest('hex');
  const txnRef = db.collection('paymentTransactions').doc(transactionKey);

  return db.runTransaction(async (tx) => {
    const [examSnap, userSnap, regSnap, paymentSnap, txnSnap] = await Promise.all([
      tx.get(examRef), tx.get(userRef), tx.get(regRef), tx.get(paymentRef), tx.get(txnRef),
    ]);
    if (!examSnap.exists) throw new HttpsError('not-found', 'This exam is no longer available.');
    const exam = examSnap.data();
    const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    if (exam.active !== true || now > exam.regDeadline) throw new HttpsError('failed-precondition', 'Registration is closed.');
    if (cls < Number(exam.classMin) || cls > Number(exam.classMax)) throw new HttpsError('permission-denied', 'This exam is not available for your current class.');
    const retryRejected = regSnap.exists && paymentSnap.exists && paymentSnap.data().status === 'rejected';
    if ((regSnap.exists || paymentSnap.exists) && !retryRejected) throw new HttpsError('already-exists', 'You have already applied for this exam.');
    if (txnSnap.exists) throw new HttpsError('already-exists', 'This transaction ID has already been submitted.');
    if (userSnap.exists && userSnap.data().mobile !== mobile) throw new HttpsError('failed-precondition', 'This account is already linked to another mobile number.');

    const settingsSnap = await tx.get(db.collection('settings').doc('payments'));
    const settings = settingsSnap.exists ? settingsSnap.data() : {};
    const receiverNumber = settings[provider];
    if (!validMobile(String(receiverNumber || ''))) throw new HttpsError('failed-precondition', 'The selected payment method is not configured yet.');
    const year = /^20\d{2}/.exec(String(exam.examDate || ''))?.[0] || String(new Date().getFullYear());
    let roll;
    if (retryRejected) {
      roll = paymentSnap.data().roll;
    } else {
      const counterRef = db.collection('counters').doc(`roll_${year}`);
      const counterSnap = await tx.get(counterRef);
      const sequence = Number(counterSnap.exists ? counterSnap.data().value : 1000) + 1;
      roll = `FYC-${year}-${sequence}`;
      tx.set(counterRef, { value: sequence, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    const fee = Number(exam.fee);
    if (!Number.isFinite(fee) || fee < 0) throw new HttpsError('failed-precondition', 'Invalid exam fee.');

    tx.set(userRef, {
      uid, name, mobile, currentClass: cls, school, upazila,
      createdAt: userSnap.exists ? userSnap.data().createdAt : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    const registrationData = {
      uid, examId, roll, name, currentClass: cls, school, upazila, mobile,
      status: 'payment_pending', paymentApproved: false, updatedAt: FieldValue.serverTimestamp(),
    };
    const paymentData = {
      uid, examId, registrationId: regRef.id, roll, studentName: name, currentClass: cls,
      fee, provider, receiverNumber, payerName, senderMobile, transactionId,
      status: 'pending', createdAt: FieldValue.serverTimestamp(),
      reviewedBy: FieldValue.delete(), reviewedAt: FieldValue.delete(), reviewNote: FieldValue.delete(),
    };
    if (retryRejected) {
      tx.update(regRef, registrationData);
      tx.update(paymentRef, paymentData);
    } else {
      tx.create(regRef, { ...registrationData, createdAt: FieldValue.serverTimestamp() });
      tx.create(paymentRef, paymentData);
    }
    tx.create(txnRef, { uid, paymentId: paymentRef.id, createdAt: FieldValue.serverTimestamp() });
    return { roll, paymentId: paymentRef.id, fee, status: 'pending' };
  });
});

exports.reviewPayment = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const paymentId = cleanText(request.data?.paymentId, 200);
  const decision = request.data?.decision;
  const note = typeof request.data?.note === 'string' ? request.data.note.slice(0, 300) : '';
  if (!['approved', 'rejected'].includes(decision)) throw new HttpsError('invalid-argument', 'Invalid decision.');
  const paymentRef = db.collection('paymentRequests').doc(paymentId);
  return db.runTransaction(async (tx) => {
    const paymentSnap = await tx.get(paymentRef);
    if (!paymentSnap.exists) throw new HttpsError('not-found', 'Payment request not found.');
    const payment = paymentSnap.data();
    if (payment.status !== 'pending') throw new HttpsError('failed-precondition', 'This payment has already been reviewed.');
    const regRef = db.collection('registrations').doc(payment.registrationId);
    const accessRef = db.collection('examAccess').doc(`${payment.examId}_${payment.uid}`);
    tx.update(paymentRef, { status: decision, reviewedBy: request.auth.uid, reviewedAt: FieldValue.serverTimestamp(), reviewNote: note });
    tx.update(regRef, { status: decision === 'approved' ? 'approved' : 'payment_rejected', paymentApproved: decision === 'approved' });
    if (decision === 'approved') {
      tx.set(accessRef, { uid: payment.uid, examId: payment.examId, registrationId: payment.registrationId, roll: payment.roll, class: payment.currentClass, active: true, grantedAt: FieldValue.serverTimestamp() });
    } else {
      tx.delete(accessRef);
    }
    return { status: decision, roll: payment.roll };
  });
});

exports.saveExam = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const d = request.data || {};
  const id = cleanText(d.id || `exam_${Date.now()}`, 100).replace(/[^a-zA-Z0-9_-]/g, '-');
  const title = cleanText(d.title, 140);
  const classMin = Number(d.classMin), classMax = Number(d.classMax), fee = Number(d.fee);
  if (!Number.isInteger(classMin) || !Number.isInteger(classMax) || classMin < 3 || classMax > 12 || classMin > classMax || !Number.isFinite(fee) || fee < 0) {
    throw new HttpsError('invalid-argument', 'Check class range and fee.');
  }
  const examDate = cleanText(d.examDate, 10), regDeadline = cleanText(d.regDeadline, 10);
  const questions = Array.isArray(d.questions) ? d.questions.slice(0, 300) : [];
  if (!questions.length) throw new HttpsError('invalid-argument', 'Add at least one multiple-choice question.');
  if (questions.some((q) => !q || typeof q.question !== 'string' || !Array.isArray(q.options) || q.options.length < 2 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length)) {
    throw new HttpsError('invalid-argument', 'Question JSON format is invalid.');
  }
  const ref = db.collection('exams').doc(id);
  const batch = db.batch();
  batch.set(ref, {
    id, title: { bn: title, en: title }, summary: { bn: String(d.summary || ''), en: String(d.summary || '') },
    classMin, classMax, fee, examDate, regDeadline, time: String(d.time || '10:00'),
    subjects: ['general'], level: 'district', syllabus: [], rules: [], includes: [],
    durationMin: Math.min(300, Math.max(10, Number(d.durationMin) || 60)),
    totalMarks: Number(d.totalMarks) || questions.length, active: d.active !== false,
    published: false, publishAt: d.publishAt ? Timestamp.fromDate(new Date(d.publishAt)) : null,
    meritListLimit: Math.min(500, Math.max(1, Number(d.meritListLimit) || 10)),
    questionCount: questions.length, createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  batch.set(db.collection('examContents').doc(id), { questions, updatedAt: FieldValue.serverTimestamp() });
  await batch.commit();
  return { id };
});

exports.saveFeaturedEvent = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const d = request.data || {};
  const id = cleanText(d.id || `event_${Date.now()}`, 100).replace(/[^a-zA-Z0-9_-]/g, '-');
  const title = cleanText(d.title, 160);
  const description = cleanText(d.description, 1200);
  const date = cleanText(d.date, 10);
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(db.collection('events').where('flagship', '==', true));
    existing.docs.forEach((doc) => tx.update(doc.ref, { flagship: false }));
    tx.set(db.collection('events').doc(id), {
      id, title: { bn: title, en: title }, overview: { bn: description, en: description },
      date, time: String(d.time || '10:00'), venue: { bn: String(d.venue || 'ফেনী'), en: String(d.venue || 'Feni') },
      highlights: [], flagship: true, active: true, updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  });
  return { id };
});

exports.savePaymentSettings = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const bkash = String(request.data?.bkash || '').replace(/\D/g, '');
  const nagad = String(request.data?.nagad || '').replace(/\D/g, '');
  if ((bkash && !/^01[3-9][0-9]{8}$/.test(bkash)) || (nagad && !/^01[3-9][0-9]{8}$/.test(nagad))) {
    throw new HttpsError('invalid-argument', 'Enter valid Bangladeshi mobile numbers.');
  }
  await db.collection('settings').doc('payments').set({ bkash, nagad, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { saved: true };
});

exports.getMyExam = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request);
  const examId = cleanText(request.data?.examId, 100);
  const [userSnap, accessSnap, examSnap, contentSnap] = await Promise.all([
    db.collection('users').doc(uid).get(),
    db.collection('examAccess').doc(`${examId}_${uid}`).get(),
    db.collection('exams').doc(examId).get(),
    db.collection('examContents').doc(examId).get(),
  ]);
  if (!userSnap.exists || !accessSnap.exists || accessSnap.data().active !== true || !examSnap.exists) {
    throw new HttpsError('permission-denied', 'Payment approval is required for this exam.');
  }
  const cls = Number(accessSnap.data().class);
  const exam = examSnap.data();
  if (cls < Number(exam.classMin) || cls > Number(exam.classMax) || exam.active !== true) {
    throw new HttpsError('permission-denied', 'This exam is not available for your current class.');
  }
  const questions = contentSnap.exists && Array.isArray(contentSnap.data().questions) ? contentSnap.data().questions : [];
  if (!questions.length) throw new HttpsError('failed-precondition', 'The exam questions have not been added yet.');
  const attemptRef = db.collection('examAttempts').doc(`${examId}_${uid}`);
  const attemptSnap = await attemptRef.get();
  if (attemptSnap.exists && attemptSnap.data().status === 'submitted') {
    throw new HttpsError('already-exists', 'This exam has already been submitted.');
  }
  let expiresAt;
  if (!attemptSnap.exists) {
    const startedAt = Timestamp.now();
    expiresAt = Timestamp.fromMillis(startedAt.toMillis() + Math.max(10, Number(exam.durationMin) || 60) * 60000);
    await attemptRef.create({
      uid, examId, registrationId: accessSnap.data().registrationId,
      status: 'started', startedAt, expiresAt,
    });
  } else {
    expiresAt = attemptSnap.data().expiresAt;
    if (!expiresAt || expiresAt.toMillis() < Date.now()) {
      throw new HttpsError('deadline-exceeded', 'The exam time has expired.');
    }
  }
  const safeQuestions = questions.map((item, index) => ({
    index, question: String(item.question || ''), options: Array.isArray(item.options) ? item.options.map(String) : [],
  }));
  return { exam: pickPublicExam(exam), questions: safeQuestions, expiresAt: expiresAt.toDate().toISOString() };
});

exports.submitExam = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request);
  const examId = cleanText(request.data?.examId, 100);
  const answers = request.data?.answers;
  if (!Array.isArray(answers) || answers.length > 300) throw new HttpsError('invalid-argument', 'Invalid answer sheet.');
  const attemptRef = db.collection('examAttempts').doc(`${examId}_${uid}`);
  const accessRef = db.collection('examAccess').doc(`${examId}_${uid}`);
  const contentRef = db.collection('examContents').doc(examId);
  const [attemptSnap, accessSnap, contentSnap, examSnap] = await Promise.all([
    attemptRef.get(), accessRef.get(), contentRef.get(), db.collection('exams').doc(examId).get(),
  ]);
  if (!attemptSnap.exists || attemptSnap.data().status !== 'started' || !accessSnap.exists || accessSnap.data().active !== true || !contentSnap.exists || !examSnap.exists) {
    throw new HttpsError('failed-precondition', 'No active exam attempt was found.');
  }
  const attempt = attemptSnap.data();
  if (!attempt.expiresAt || attempt.expiresAt.toMillis() < Date.now()) {
    await attemptRef.update({ status: 'expired', submittedAt: FieldValue.serverTimestamp() });
    throw new HttpsError('deadline-exceeded', 'The exam time has expired.');
  }
  const questions = contentSnap.data().questions || [];
  if (answers.length !== questions.length || answers.some((answer, index) => !Number.isInteger(Number(answer)) || Number(answer) < -1 || Number(answer) >= (questions[index]?.options?.length || 0))) {
    throw new HttpsError('invalid-argument', 'One or more answers are invalid.');
  }
  let correct = 0;
  questions.forEach((question, index) => {
    if (Number(answers[index]) === Number(question.answer)) correct += 1;
  });
  const totalMarks = Number(examSnap.data().totalMarks) || questions.length;
  const marks = questions.length ? Math.round((correct / questions.length) * totalMarks * 100) / 100 : 0;
  const registrationRef = db.collection('registrations').doc(attempt.registrationId);
  await db.runTransaction(async (tx) => {
    const latest = await tx.get(attemptRef);
    if (!latest.exists || latest.data().status !== 'started') throw new HttpsError('already-exists', 'This exam has already been submitted.');
    if (!latest.data().expiresAt || latest.data().expiresAt.toMillis() < Date.now()) throw new HttpsError('deadline-exceeded', 'The exam time has expired.');
    tx.update(attemptRef, { status: 'submitted', answers: answers.map(Number), correct, marks, totalMarks, submittedAt: FieldValue.serverTimestamp() });
    tx.update(registrationRef, { marks, totalMarks, submittedAt: FieldValue.serverTimestamp() });
  });
  return { correct, total: questions.length, marks, totalMarks };
});

/** Scheduled result publisher uses bounded pages; never loads every candidate into memory. */
async function publishExam(examDoc, publishedAt) {
  const exam = examDoc.data();
  const totalMarks = Number(exam.totalMarks);
  const meritLimit = Math.min(500, Math.max(1, Number(exam.meritListLimit) || 10));
  const meritByClass = new Map();
  const writer = db.bulkWriter();
  let lastDocument = null;
  while (true) {
    let query = db.collection('registrations').where('examId', '==', examDoc.id).orderBy(FieldPath.documentId()).limit(PAGE_SIZE);
    if (lastDocument) query = query.startAfter(lastDocument);
    const page = await query.get();
    for (const registrationDoc of page.docs) {
      const registration = registrationDoc.data();
      const marks = Number(registration.marks);
      if (registration.status !== 'approved' || registration.paymentApproved !== true ||
          registration.marks === null || registration.marks === undefined ||
          !Number.isFinite(marks) || !Number.isFinite(totalMarks) || totalMarks <= 0 || marks < 0 || marks > totalMarks) continue;
      writer.set(db.collection('publicResults').doc(registrationDoc.id), {
        examId: examDoc.id, roll: registration.roll, name: registration.name,
        currentClass: registration.currentClass, school: registration.school,
        marks, totalMarks, published: true, publishedAt,
      });
      const classKey = String(registration.currentClass);
      const ranked = meritByClass.get(classKey) || [];
      ranked.push({ roll: registration.roll, name: registration.name, school: registration.school || '', currentClass: registration.currentClass, marks, totalMarks, percentage: Math.round((marks / totalMarks) * 10000) / 100 });
      ranked.sort((x, y) => y.marks - x.marks || String(x.roll).localeCompare(String(y.roll), 'en'));
      if (ranked.length > meritLimit) ranked.length = meritLimit;
      meritByClass.set(classKey, ranked);
    }
    if (page.empty || page.size < PAGE_SIZE) break;
    lastDocument = page.docs[page.docs.length - 1];
  }
  for (const [classKey, students] of meritByClass.entries()) {
    await db.collection('publicMeritLists').doc(`${examDoc.id}_${classKey}`).set({
      examId: examDoc.id, examTitle: exam.title, currentClass: Number(classKey),
      selectedCount: students.length, limit: meritLimit, students: students.map((student, index) => ({ ...student, rank: index + 1 })),
      published: true, publishedAt,
    });
  }
  await writer.close();
  await examDoc.ref.update({ published: true, publishedAt, publishAt: null, meritListsPublished: true });
}
exports.publishScheduledResults = onSchedule({
  schedule: 'every 5 minutes', timeZone: 'Asia/Dhaka', region: REGION,
  timeoutSeconds: 540, memory: '512MiB', maxInstances: 1,
}, async () => {
  const now = Timestamp.now();
  const due = await db.collection('exams').where('publishAt', '<=', now).get();
  for (const doc of due.docs) if (doc.get('published') === false) await publishExam(doc, now);
});
