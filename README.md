# Premium Automotive Inspection & PDI Management Platform

Production-oriented MERN Stack platform (JavaScript) for New Car Pre-Delivery Inspections (PDI), Used Car Evaluations, Comprehensive Health Checks, and EV Diagnostics.

## Architecture & Implemented Modules

- **Public Website (`frontend/src/pages/`)**:
  - `Home`, `Services` (13 categories), `Packages` (live from MongoDB), `About`, `Contact`, `Privacy`, `Terms`
  - `Book` (multi-section Zod-validated booking + instant Booking ID + Payment checkout)
  - `TrackBooking` (live 10-stage workflow stepper & timeline)
  - `VerifyReport` (QR-code verification portal)
  - Floating **AI Support Chat Widget** (`POST /api/ai/support-chat`)
- **Customer Portal (`/dashboard`)**:
  - Bookings management (Pay Now, Reschedule, Cancel, Track)
  - Admin-Approved Inspection Reports viewer + Printable Branded PDF (`window.print()`)
  - Payment history & invoices, Notifications, Support tickets, Profile
- **Inspector Workbench (`/inspector`)**:
  - Mobile-first assigned inspection queue
  - Interactive 13-category checklist (`Pass`, `Minor Issue`, `Major Issue`, `Not Applicable`)
  - Compressed photo evidence attachment, local offline draft recovery + DB draft saving, Pause/Resume
  - AI Report Assistant & AI Image Assist (strictly observation-grounded, labeled AI-assisted)
- **Admin Console (`/admin`)**:
  - Overview KPIs & Security Audit Logs + AI Business Analytics Summary
  - Booking search/filter, Inspector assignment, Workflow status transitions
  - Report Quality Review Queue (Inspect, Request Corrections, Approve, Approve & Publish)
  - User & Inspector creation/activation, Configurable Packages & Checkpoints, Payments/Refunds, Support Tickets
  - Live Business Branding & Settings Editor (brand name, email, phone, cities, vehicle brands, cancellation policy, disclaimer)

## Backend API Summary (`backend/routes/`)

- `auth.js`: `/signup`, `/login`, `/me`, `/profile`, `/refresh` (token rotation), `/logout`
- `public.js`: `/config`, `/contact`
- `booking.js`: `/`, `/me`, `/all` (Admin), `/track/:bookingId`, `/:bookingId`, `/:bookingId/assign`, `/:bookingId/status`, `/:bookingId/reschedule`, `/:bookingId/cancel`
- `inspections.js`: `/assigned`, `/checklist-template`, `/:bookingId`, `/:bookingId/draft`, `/:bookingId/submit`
- `reports.js`: `/me`, `/admin/queue`, `/verify/:verificationCode`, `/:reportId/review`, `/:reportId`
- `payments.js`: `/checkout`, `/me`, `/all`, `/:transactionId/refund`
- `ai.js`: `/report-assist`, `/support-chat`, `/image-assist`, `/analytics-summary`
- `admin.js`: `/overview`, `/users`, `/inspectors`, `/users/:id`, `/settings`, `/packages`, `/checkpoints`, `/tickets`, `/audit-logs`
- `portal.js`: `/notifications`, `/tickets`

## Running Locally

1. Configure `backend/.env` from `backend/.env.example`.
2. Backend:
   ```bash
   cd backend
   npm install
   npm test
   npm start
   ```
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run build
   npm run dev
   ```

## Default Initial Dev Credentials (Created Once When DB Has No Admin)

- **Admin**: `admin@pdi.local` / `Admin@123` (or override via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
- **Inspector**: `inspector@pdi.local` / `Inspector@123`
- **Customer**: Register directly at `/signup`

## Database Backup & Production Notes

- Use MongoDB Atlas automated continuous backups or scheduled `mongodump --uri="$MONGODB_URI" --archive=backup.gz --gzip`.
- Never commit `backend/.env` or API secrets. Set `NODE_ENV=production` so `HttpOnly` + `Secure` cookies enforce HTTPS.
