# DJ & Event — Business Party & Payment Register (₹ INR)

Web + Mobile PWA for DJ, Sound & Event Management businesses.

## Included Modules (14)
1. **Dashboard** — Total Billed, Received, Pending (Baaki), Expenses, Net Profit & 6-Month Cashflow Chart
2. **Party Management** — Customer directory with per-party ledger & direct Call / WhatsApp
3. **Booking Management** — DJ/Sound/Event bookings, packages, equipment assignment & advance
4. **Payment Management** — Advance, Part Payment & Final Settlement register (UPI/Cash/Bank)
5. **Expense Management** — Diesel, Tempo/Transport, Repairs, Staff Allowances
6. **Staff Management** — DJ Operator, Sound Tech, Lightman & Salary/Payout tracking
7. **Equipment Management** — Speakers, Consoles, Lights, DG inventory & condition
8. **Calendar** — Interactive monthly event calendar
9. **WhatsApp Reminder** — 1-click Hindi/English payment reminder messages via `wa.me`
10. **Invoice & Receipt** — Printable PDF bill & payment receipt
11. **Reports** — Monthly & Yearly financial reports + Excel CSV export
12. **User Management** — Admin & Staff role switching
13. **Backup & Recovery** — Download & Restore full `.json` data backup
14. **Settings** — Business name, UPI ID, GSTIN, Address & Invoice terms

## GitHub par Upload karke Live Operate kaise karein:
1. GitHub par ek naya repository banayein (e.g. `dj-event-register`).
2. Is folder me terminal kholkar run karein:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: DJ & Event Register PWA"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/dj-event-register.git
   git push -u origin main
   ```
3. GitHub repository ke **Settings → Pages → Build and deployment → Source** me **GitHub Actions** select karein.
4. Kuch hi seconds me `.github/workflows/deploy.yml` aapki app ko live kar dega (`https://<YOUR_USERNAME>.github.io/dj-event-register/`).
5. Mobile Chrome/Safari me wo URL kholkar **"Add to Home Screen"** karein — aapka Mobile App ready hai!
