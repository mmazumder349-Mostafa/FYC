# FYC Firebase setup

Configured Firebase project: `fycfeni-98f8d`.

## Web app configuration
The repository includes the non-secret project identifiers in `.env.example`. Add the following environment variables in Vercel Project Settings → Environment Variables (and in local `.env.local` when developing):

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
