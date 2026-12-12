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
1. Enable Authentication providers: Email/Password and Phone.
2. Create Cloud Firestore and enable Storage.
3. Install Firebase CLI and deploy rules/functions: `firebase deploy --only firestore:rules,storage,functions`.
4. Set admin custom claims only from a trusted Admin SDK environment. Never put service-account credentials in the browser or repository.

## Expected Firestore data shape for scheduled results
- `exams/{examId}`: must include `published: false`, a Firestore Timestamp in `publishAt`, and the public exam fields such as `title`, `examDate`, and `totalMarks`.
- `registrations/{registrationId}`: must include `examId`, `verified`, `roll`, `nameBn`, `nameEn`, `cls`, `school`, `upazila`, and numeric `marks`.
- The scheduled function copies only verified candidates with valid marks into `publicResults`. It intentionally excludes mobile numbers, payment transaction IDs, and photos. These documents still contain student names and marks, so Firestore rules keep them admin-only. A secure, rate-limited result-lookup endpoint must be implemented before public result search is enabled.

## Important status and limitations
Firebase client initialization and security/deployment scaffolding are configured for this project, but the existing app data service is still browser-local; registration, marks entry, login, admin operations and public result pages have not yet been migrated to Firestore. The public registration, result and seat-plan routes remain disabled in production to avoid presenting local demo data as live records. Do not enter real student data yet. Scheduled Functions may require the Blaze billing plan and Cloud Scheduler billing. Phone auth also needs authorized domains and SMS configuration. Analytics is identified in the config, but no Analytics reporting code is enabled yet.

## Student accounts, payments and capacity
- Students use their mobile number as the login ID with a password. The client maps this login ID to a Firebase Email/Password identity (`mobile@students.fyc.invalid`); this flow does not use SMS OTP or email-based password reset. Account recovery must be handled by an admin until a verified recovery channel is added.
- A student application creates a user profile, one registration per exam, and a payment request. A Firestore transaction allocates a per-exam roll number and reserves the transaction ID, so the app never scans all 5,000–10,000 applicants to assign rolls.
- Admin approval is performed by a callable Cloud Function. Only then is an `examAccess` record granted. `getMyExam` checks both payment approval and the student's saved class before returning question content.
- bKash and Nagad receiving numbers remain blank until an admin sets them. The system records a manual payment claim; it does not automatically verify a bank transaction or collect money.
- Create the first admin account in Firebase Authentication (Email/Password), copy its Auth UID, then run `cd functions && npm install && npm run set-admin -- YOUR_AUTH_UID` in a trusted environment with Application Default Credentials. Never add service-account JSON to GitHub. The script preserves existing custom claims and adds `admin: true`.
- The admin panel can create exams with class ranges, fees, deadlines and question JSON, review pending payments, set receiving numbers, and publish the next homepage initiative.
- Firestore rules deny direct client writes to registrations, payments, access grants and exam content. These operations go through callable Functions.

## Deploy
Run `firebase deploy --only firestore:rules,functions` after reviewing the rules and confirming the Firebase project. Cloud Functions and scheduled publishing may require the Blaze billing plan. Add the Vercel environment variables from `.env.example` before enabling the public application form.
