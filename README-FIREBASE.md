# FYC Firebase Hosting, Storage and Backend

Firebase is the primary production platform for FYC. Do not use Vercel as the production host.

Configured Firebase project: `fycfeni-98f8d`.

## Production URLs
- Primary: https://fycfeni-98f8d.web.app
- Alternate: https://fycfeni-98f8d.firebaseapp.com

The Firebase Hosting site serves the Vite build output from `dist/`. The repository's `firebase.json` includes the single-page-app rewrite, cache headers and security headers.

## Platform responsibilities
- **Firebase Hosting:** production website and static frontend assets.
- **Cloud Storage for Firebase:** uploaded documents, images and other user files. Access is controlled by `storage.rules`.
- **Cloud Firestore:** student profiles, applications, payment requests, exams, attempts, notices and results. Access is controlled by `firestore.rules`.
- **Firebase Authentication:** student and administrator identity.
- **Cloud Functions:** trusted server-side operations and scheduled result publication.

The app already initializes Firebase Storage in `src/firebase.ts`. Do not put uploaded documents in the frontend build folder or in public GitHub commits. Use Storage references/URLs in Firestore records rather than storing file bytes in Firestore documents.

## Web app configuration

The Firebase Web configuration is included as a client-side default in `src/firebase.ts`. These values identify the Firebase web app; they are not Admin SDK credentials. They may also be overridden with build-time environment variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN=fycfeni-98f8d.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID=fycfeni-98f8d`
- `VITE_FIREBASE_STORAGE_BUCKET=fycfeni-98f8d.firebasestorage.app`
- `VITE_FIREBASE_MESSAGING_SENDER_ID=197328119691`
- `VITE_FIREBASE_APP_ID=1:197328119691:web:4d870b792772dce10b318e`
- `VITE_FIREBASE_MEASUREMENT_ID=G-70CJ27ES89`

The Firebase Authentication Email/Password provider must be enabled. Students sign in using their Bangladeshi mobile number mapped internally to `mobile@students.fyc.invalid`.

## Deploy Firebase Hosting and backend

From the repository root, authenticate the Firebase CLI with an account authorized for project `fycfeni-98f8d`, then run:

```bash
npm ci
npm run deploy:firebase
```

This builds the frontend and deploys Hosting, Firestore rules/indexes, Storage rules and Cloud Functions. The Firebase GitHub Actions workflow performs the same deployment on pushes to `main` once its service-account secret is configured.

## GitHub Actions secrets

Open **GitHub → FYC repository → Settings → Secrets and variables → Actions** and add:

- `FIREBASE_SERVICE_ACCOUNT`: the full JSON contents of a fresh Firebase/GCP service-account key authorized to deploy to project `fycfeni-98f8d`. Never commit the JSON file.
- `ADMIN_PASSWORD`: a new administrator password of at least 12 characters. Do not reuse a password previously shared in chat.

After adding `FIREBASE_SERVICE_ACCOUNT`, push to `main` or manually run **Actions → Firebase Hosting and Backend Deploy**. To create/update the administrator account, run the workflow with `provision_admin=true`. The admin login ID is `4405430`.

The service-account key previously shared in chat must be revoked and replaced. Never paste service-account JSON or passwords into chat, public source files, or frontend environment variables.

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

Use a new, unique password of at least 12 characters. The script does not print or store the password in Git. It creates `4405430@admins.fyc.invalid` if it does not exist, updates the password if it does, and sets the Admin custom claim. After provisioning, sign in at `https://fycfeni-98f8d.web.app/#staff-portal`.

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
- `publicResults/{registrationId}`: result records published by the scheduled publisher.
- `publicMeritLists/{examId_class}`: class-wise top-N merit list, with N controlled by Admin.

Admin can create exams with class range, fee, deadlines, publish time, duration, MCQ JSON and merit-list selection count; review payment requests; configure bKash/Nagad receiver numbers; and set the homepage featured initiative. Students can apply, log in with their mobile ID/password, view payment status and access an exam only after approval.

The scheduled publisher checks every five minutes (Asia/Dhaka), processes registrations in bounded pages, publishes individual results and creates a separate class-wise merit list containing only the Admin-selected top N eligible candidates. The Results page supports individual roll lookup and printable class merit lists.

## Payment, Storage and operational notes

Payments are manually verified by an Admin against the bKash/Nagad transaction details; this is not an automatic payment gateway. Uploaded files belong in Firebase Storage, not Firestore documents. Keep Storage rules restrictive and issue download URLs only to authorized users where files are private.

Do not accept real applications until Authentication, Firestore Rules, indexes, Storage rules and Functions are deployed, the Admin account is provisioned, and receiving numbers are configured in the Admin portal.

The system uses paginated queries and transaction-based roll allocation, but 5,000–10,000 yearly applicants have not been load-tested. Run a controlled pilot before a large public launch. Password recovery is not yet self-service; account recovery must be handled securely by an Admin until a verified recovery channel is added.

Cloud Functions and scheduled result publishing can require the Firebase Blaze billing plan and enabled billing. Review Firebase usage and billing before production launch.
