# Feni Youth Club (FYC) — Community & Exam Portal

A bilingual (Bangla/English), responsive React + TypeScript + Vite portal for Feni Youth Club.

## Included
- Public home page, community/service programme areas, notices, events and gallery
- Exam catalogue, registration/admit-card prototype, public seat-plan lookup, mock tests and results UI
- Admin bulk marks CSV template/import with full-file validation and verification checks
- Local demo organiser dashboard (public deployment is locked)
- Admin-side manual/offline candidate entry with automatic roll assignment
- Scheduled result-release countdown in the browser demo; it publishes only while a portal tab remains open
- Bangla/English language switch, responsive mobile layout and installable PWA shell
- Vercel static deployment configuration

## Run locally
```bash
npm install
npm run dev
npm run build
npm run preview
```

## Deploy to Vercel
1. Import this GitHub repository in Vercel.
2. Framework preset: **Vite**.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. No environment variables are required for the public demo.

## Production limitations — read before collecting data
This repository is a **front-end prototype**, not an operational registration/payment system:
- Data is stored in each visitor's own browser (`localStorage`); it is not shared with FYC organisers or other devices.
- Offline candidates added in the admin demo are local-only. Online registrations cannot appear in the admin dashboard across devices until a shared backend is connected.
- Scheduled result release in this prototype is browser-driven: at least one portal tab must remain open at the release time. It is not a reliable server-side scheduled job.
- The public admin dashboard is disabled. Local demo access is available only on localhost.
- Do not collect real student details, photos, guardian phone numbers, payment references or fees yet.
- Demo exams, dates, fees, centres, notices and records must be reviewed and replaced with approved FYC information.
- Real operation requires a shared backend (e.g. Supabase/Firebase), server-side authentication and role permissions, server-side roll generation, payment verification, audit logs, backups, privacy/consent controls, secure certificate verification and a server-side scheduled job for timed publication.
- Any payment instructions, official exam schedule, venue, result or social-welfare report must be confirmed by FYC before publication.

## Structure
- `src/pages/`: public pages
- `src/services/dataService.ts`: prototype local data layer and sample content
- `src/config.ts`: official contact details (currently placeholders)
- `src/styles.css`: responsive design system
- `public/`: PWA manifest, icon and service worker
