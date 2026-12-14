# FYC Firebase backend setup

Configured Firebase project: `fycfeni-98f8d`.

## Architecture
- **Vercel** hosts and deploys the website from the Vite `dist/` output.
- **Firebase Storage** is the primary permanent file store for student photos, uploaded PDFs, documents and other binary assets.
- **Cloud Firestore** stores structured records and Storage object paths/metadata, not file bytes.
- **Firebase Authentication** handles student and administrator identity.
- **Cloud Functions** run trusted server-side operations and scheduled result publication.

The app initializes Firebase Storage in `src/firebase.ts`. Use `uploadStudentPhoto` and `uploadStudentDocument` from `src/lib/storage.ts` for authenticated uploads. These return a Storage path and download URL; persist only the path/metadata in Firestore. Do not store file bytes/data URLs in Firestore, localStorage, sessionStorage, IndexedDB or the Vercel deployment. The UI language choice is session-only; no browser persistence is used for it.

## Firebase Web configuration
The Firebase Web configuration is included as a client-side default in `src/firebase.ts`. These values identify the Firebase web app; they are not Admin SDK credentials. They may also be overridden with Vercel build-time environment variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN=fycfeni-98f8d.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID=fycfeni-98f8d`
- `VITE_FIREBASE_STORAGE_BUCKET=fycfeni-98f8d.firebasestorage.app`
- `VITE_FIREBASE_MESSAGING_SENDER_ID=197328119691`
- `VITE_FIREBASE_APP_ID=1:197328119691:web:4d870b792772dce10b318e`
- `VITE_FIREBASE_MEASUREMENT_ID=G-70CJ27ES89`

The Firebase Authentication Email/Password provider must be enabled. Students sign in using their Bangladeshi mobile number mapped internally to `mobile@students.fyc.invalid`.

## Provision the first Admin account
The hidden staff portal is routed at `#staff-portal`; it is intentionally omitted from public navigation. The default Admin login ID is `4405430`. The Admin password must never be committed to this public repository or embedded in browser JavaScript.

The provisioning script creates (or updates) the Firebase Authentication account and assigns the `admin: true` custom claim in one operation. Run it from a trusted computer with Node.js, Firebase CLI / Google Cloud CLI and project Owner or Firebase Authentication Admin permissions:

```bash
cd functions
npm ci
gcloud auth application-default login
export GOOGLE_CLOUD_PROJECT=fycfeni-98f8d
export ADMIN_LOGIN_ID=4405430
read -s ADMIN_PASSWORD
export ADMIN_PASSWORD
npm run set-admin
unset ADMIN_PASSWORD
```

Use a new, unique password of at least 12 characters. The script does not print or store the password in Git. It creates `4405430@admins.fyc.invalid` if it does not exist, updates the password if it does, and sets the Admin custom claim. After provisioning, sign in at `https://fycfeni.vercel.app/#staff-portal`.

Never add service-account JSON, Admin passwords, or other credentials to GitHub, Vercel client-side variables, or the browser bundle.

## Deploy Firebase backend services only
From the repository root, authenticate the Firebase CLI with an account authorized for project `fycfeni-98f8d`, then run:

```bash
firebase use fycfeni-98f8d
firebase deploy --project fycfeni-98f8d --only firestore:rules,firestore:indexes,storage,functions
```

Do not deploy Firebase Hosting for this architecture. The website is deployed by Vercel. Cloud Functions and scheduled result publishing can require the Firebase Blaze billing plan and enabled billing. Review Firebase usage and billing before enabling production traffic.

## Firestore collections and workflows
- `users/{uid}`: private student profile.
- `exams/{examId}`: public metadata and eligible class range.
- `examContents/{examId}`: private question bank; direct client reads are denied.
- `registrations/{examId_uid}`: one application per student per exam.
- `paymentRequests/{examId_uid}`: manual bKash/Nagad payment claim and review status.
- `paymentTransactions/{sha256}`: prevents reuse of a transaction ID.
- `examAccess/{examId_uid}`: created only after Admin approval.
- `examAttempts/{examId_uid}`: server-timed attempt and server-graded result.
- `counters/roll_YYYY`: transactionally allocates unique annual roll numbers.
- `settings/payments`: public receiving numbers, writable only by Admin.
- `settings/registration`: registration switch (`open: true|false`), readable by everyone and writable only by Admin. Registration is closed until an Admin turns it on from the registration tab of `#staff-portal`.
- `publicResults/{registrationId}`: result records published by the scheduled publisher.
- `publicMeritLists/{examId_class}`: class-wise top-N merit list, with N controlled by Admin.

Admin can create exams with class range, fee, deadlines, publish time, duration, MCQ JSON and merit-list selection count; review payment requests; configure bKash/Nagad receiver numbers; and set the homepage featured initiative. Students can apply, log in with their mobile ID/password, view payment status and access an exam only after approval.

The scheduled publisher checks every five minutes (Asia/Dhaka), processes registrations in bounded pages, publishes individual results and creates a separate class-wise merit list containing only the Admin-selected top N eligible candidates. The Results page supports individual roll lookup and printable class merit lists.

## Payment, file storage and operational notes
Payments are manually verified by an Admin against the bKash/Nagad transaction details; this is not an automatic payment gateway. Student photos and private uploads must be stored in Firebase Storage under authenticated user paths. Public website assets may use a separate Storage path with admin-only writes. Storage Rules must restrict content type, file size and read access. Keep only file metadata and Storage paths in Firestore.

Do not accept real applications until Authentication, Firestore Rules, indexes, Storage rules and Functions are deployed, the Admin account is provisioned, receiving numbers are configured, and all required upload flows have been tested.

The system uses paginated queries and transaction-based roll allocation, but 5,000–10,000 yearly applicants have not been load-tested. Run a controlled pilot before a large public launch. Password recovery is not yet self-service; account recovery must be handled securely by an Admin until a verified recovery channel is added.

## GitHub Actions secrets
The repository workflow deploys Firebase backend services only. Add these values under GitHub repository Settings → Secrets and variables → Actions:

- `FIREBASE_SERVICE_ACCOUNT`: full JSON contents of a fresh Firebase/GCP service-account key authorized to deploy to project `fycfeni-98f8d`. Never commit the JSON file.
- `ADMIN_PASSWORD`: a new administrator password of at least 12 characters, used only for explicit admin provisioning.

The service-account key previously shared in chat must be revoked and replaced. Never paste service-account JSON or passwords into chat, public source files, or frontend environment variables. The admin login ID is `4405430`.
