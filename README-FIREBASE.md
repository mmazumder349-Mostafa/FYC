# FYC Firebase setup

Configured Firebase project: `fycfeni-98f8d`.

## Web app configuration
The repository includes the Firebase Web configuration as client-side defaults and in `.env.example`. These values are public client configuration, not service-account credentials. They can also be overridden in Vercel Project Settings → Environment Variables:

- `VITE_FIREBASE_API_KEY` — copy the Web API key from Firebase Console; do not paste service-account credentials here.
- `VITE_FIREBASE_AUTH_DOMAIN=fycfeni-98f8d.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID=fycfeni-98f8d`
- `VITE_FIREBASE_STORAGE_BUCKET=fycfeni-98f8d.firebasestorage.app`
- `VITE_FIREBASE_MESSAGING_SENDER_ID=197328119691`
- `VITE_FIREBASE_APP_ID=1:197328119691:web:4d870b792772dce10b318e`
- `VITE_FIREBASE_MEASUREMENT_ID=G-70CJ27ES89`

Then redeploy the Vercel project.

## Firebase services
1. Enable Authentication → Email/Password. Phone Auth can be enabled separately if OTP login is added later.
2. Create Cloud Firestore and enable Storage.
3. Install Firebase CLI and deploy rules/functions: `firebase deploy --only firestore:rules,storage,functions`.
4. Set admin custom claims only from a trusted Admin SDK environment. Never put service-account credentials in the browser or repository.

## Firestore collections
- `users/{uid}` stores a student's profile and current class.
- `exams/{examId}` stores public exam metadata and eligible class range.
- `examContents/{examId}` stores question content; direct client reads are denied.
- `registrations/{examId_uid}` stores one application per student per exam.
- `paymentRequests/{examId_uid}` stores the manual payment claim and admin review status.
- `paymentTransactions/{sha256}` reserves each transaction ID so it cannot be reused.
- `examAccess/{examId_uid}` is created only after admin approval.
- `examAttempts/{examId_uid}` stores the server-timed attempt and server-graded result.
- `counters/roll_YYYY` allocates year-wide unique roll numbers using a Firestore transaction.
- `settings/payments` contains the public bKash/Nagad receiving numbers.

The scheduled result publisher processes approved registrations in pages of 300. Public result records remain Admin-only until a safe result lookup endpoint is added.

## Important status and limitations
The student application/login flow, payment review queue, admin-created exam catalogue, paid exam access, timed online attempt and homepage featured initiative now use Firebase. The older local demo data service still powers some legacy content such as notices, gallery, mock practice and older admin tools. Public result lookup and seat-plan lookup remain disabled on production until their Firestore migrations and privacy checks are complete. Do not collect real applications until Firestore rules and Cloud Functions have been deployed and the first admin custom claim plus receiving numbers have been configured. Scheduled Functions and callable Functions may require the Blaze billing plan. Analytics is not enabled.

## Student accounts, payments and capacity
- Students use their mobile number as the login ID with a password. The client maps this login ID to a Firebase Email/Password identity (`mobile@students.fyc.invalid`); this flow does not use SMS OTP or email-based password reset. Account recovery must be handled by an admin until a verified recovery channel is added.
- A student application creates a user profile, one registration per exam, and a payment request. A Firestore transaction allocates a year-wide unique roll number and reserves the transaction ID, so the app never scans all 5,000–10,000 applicants to assign rolls.
- Admin approval is performed by a callable Cloud Function. Only then is an `examAccess` record granted. `getMyExam` checks both payment approval and the student's saved class before returning question content.
- bKash and Nagad receiving numbers remain blank until an admin sets them. The system records a manual payment claim; it does not automatically verify a bank transaction or collect money.
- Create the first admin account in Firebase Authentication (Email/Password), copy its Auth UID, then run `gcloud auth application-default login`, then `cd functions && npm install && GOOGLE_CLOUD_PROJECT=fycfeni-98f8d npm run set-admin -- YOUR_AUTH_UID` in a trusted environment. The script uses Application Default Credentials. Never add service-account JSON to GitHub. The script preserves existing custom claims and adds `admin: true`.
- The admin panel can create exams with class ranges, fees, deadlines and question JSON, review pending payments, set receiving numbers, and publish the next homepage initiative.
- Firestore rules deny direct client writes to registrations, payments, access grants and exam content. These operations go through callable Functions.

## Deploy
Run `firebase deploy --only firestore:rules,functions` after reviewing the rules and confirming the Firebase project. Cloud Functions and scheduled publishing may require the Blaze billing plan. The supplied public Firebase Web config is already included as a client fallback; restrict the API key to Firebase APIs and keep all Admin SDK credentials private.
