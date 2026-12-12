# FYC Firebase setup

Expected Firebase Project ID: `fycfeni` (confirm the exact ID in Console; project IDs are lowercase).

1. Open Firebase Console and select the project.
2. Register a Web App and copy its Firebase config.
3. Enable Authentication providers: Email/Password and Phone.
4. Create Cloud Firestore and enable Storage.
5. In Vercel Project Settings → Environment Variables, add every `VITE_FIREBASE_*` variable from `.env.example`, then redeploy.
6. Install Firebase CLI and deploy rules/functions: `firebase deploy --only firestore:rules,storage,functions`.
7. Set admin custom claims only from a trusted Admin SDK environment. Never put service-account credentials in the browser or repository.

## Important
Firebase client bootstrap is included, but the existing app data service is still browser-local until Firestore repository migration is completed and verified. Do not enter real student data yet. The scheduled function expects exam documents in `exams` with boolean `published` and Timestamp `publishAt` fields. Scheduled Functions may require the Blaze billing plan and Cloud Scheduler billing. Phone auth also needs authorized domains and SMS configuration.
