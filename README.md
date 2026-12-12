# Feni Youth Club (FYC) exam portal

It's a web for Feni Youth Club

    npm install
    npm run dev      # local development
    npm run build    # static site in dist/ (deploy to Vercel with the Vite preset)

## Before going live
- `src/config.ts`: phone, email, Facebook, bKash/Nagad number.
- `src/services/dataService.ts`: real exams, dates, fees, centres. Delete the sample students.
- **Data is stored in each visitor's own browser (localStorage).** A registration made on a
  student's phone is not visible to organisers. Connect a shared backend (Firebase Auth +
  Firestore) before taking real registrations or fees.
- The admin panel has demo access only and no real security.
- Certificate codes are computed in the browser. Issue them from the server for real use.

## Layout
`src/services/dataService.ts` data and seed · `src/pages/` screens · `src/components/` shared UI ·
`src/lib/` language, routing, downloads · `src/styles.css` theme
