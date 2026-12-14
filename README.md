# Feni Youth Club — Firebase Portal

FYC is a Firebase-backed React portal. Vercel builds and deploys the website; Firebase provides the backend services: Authentication, Cloud Firestore, Cloud Storage and Cloud Functions. There is no seeded/sample student, exam, result, payment, notice, gallery or event data. Browser localStorage/sessionStorage are not used for persistent application data.

## Firebase project
- Project ID: `fycfeni-98f8d`
- Production website: https://fycfeni.vercel.app
- Firebase Web configuration is in `src/firebase.ts` as public client configuration; it is not an Admin SDK key.
- Vercel serves the Vite production build from `dist/`.
- Firestore and Storage security rules are versioned in this repository.

## Hosting and storage responsibilities
- **Vercel:** frontend build, deployment and website hosting.
- **Firebase Storage:** uploaded student photos, PDFs, documents and other files.
- **Cloud Firestore:** structured application data, student records, payments, exams and results.
- **Firebase Authentication:** student and administrator sign-in.
- **Cloud Functions:** trusted server-side operations and scheduled result publication.

Files must be uploaded to Firebase Storage, with their storage paths/download URLs and metadata referenced from Firestore. Do not use Vercel deployment files, browser localStorage or Firestore documents as permanent file storage.

## Local development
```bash
npm install
npm run dev
```

## First-time Firebase setup
1. In Firebase Console, enable Email/Password Authentication. Phone/SMS sign-in is not currently used by the student login form.
2. Create the Firestore database and enable Cloud Storage.
3. Set up Firebase Functions. Callable and scheduled functions may require the Blaze billing plan; review billing before enabling.
4. Create an administrator using Firebase Authentication. Copy the Auth UID.
5. From a trusted environment with Application Default Credentials, run:
   `cd functions && npm install && npm run set-admin -- YOUR_AUTH_UID`
   Never commit a service-account JSON file, private key, OTP or password.
6. Sign in to the admin portal and configure bKash and Nagad receiving numbers before accepting applications.
7. Deploy Firestore rules, Storage rules and Functions using the GitHub Actions workflow or Firebase CLI. The website itself deploys through Vercel.

## Firestore collections
- `exams`: active public exam metadata; admin creates records and question content.
- `examContents`: answer-key protected question bank; clients cannot read directly.
- `users`: student profile, readable by the student and admin.
- `registrations`: server-created student exam registration and allocated roll.
- `paymentRequests`: payment claims, readable by the student and admin.
- `paymentTransactions`: hashed transaction IDs prevent reuse.
- `examAccess`: created only after admin approval.
- `examAttempts`: server-timed attempts and server-graded results.
- `events`, `notices`, `questionBank`, `mockSets`, `gallery`, `seatPlans`: published portal content.
- `publicResults`: records made public only by scheduled result publication.
- `settings/payments`: public receiving numbers configured by an admin.
- `settings/registration`: public on/off flag. Students can submit an application only while an admin sets `open: true`.
- `counters/roll_YYYY`: transactional year-wide roll allocation.

## Scale and security
- Payment review queue is filtered to pending records and paginated in pages of 100.
- Scheduled result publication processes candidates in bounded pages with BulkWriter.
- Roll numbers are allocated in a Firestore transaction; transaction IDs are globally reserved by SHA-256.
- Question answers are never sent to the browser; grading runs on Cloud Functions.
- Firestore rules deny direct client writes to payment, registration, access, attempt and result collections.
- Public pages show empty states until FYC administrators publish verified content.

## Important
The Firebase backend deployment requires a fresh service-account secret and a successful GitHub Actions run. Do not collect real applications until rules/functions are deployed, the first admin custom claim is set, and payment receiving numbers are configured. Confirm that every file-upload flow writes to Firebase Storage before public launch. Vercel's deployment output is only the website bundle, not the permanent file store.
