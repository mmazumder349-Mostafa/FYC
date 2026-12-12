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

## Important status and limitations
Firebase client initialization is configured for this project, but the existing app data service is still browser-local until Firestore repository migration is completed and verified. Do not enter real student data yet. The scheduled function expects exam documents in `exams` with boolean `published` and Timestamp `publishAt` fields. Scheduled Functions may require the Blaze billing plan and Cloud Scheduler billing. Phone auth also needs authorized domains and SMS configuration. Analytics is identified in the config, but no Analytics reporting code is enabled yet.
