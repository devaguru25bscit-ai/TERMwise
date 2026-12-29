# Termwise — Online Terms and Conditions Learning Platform

**Termwise** is a full-stack educational legal awareness platform designed to help students and everyday digital users understand online terms and conditions, privacy policies, digital contracts, consumer rights, dark patterns, and Indian legal protections through plain-language notes, practical scenarios, interactive quizzes, flip flashcards, clause-analysis labs, and progress tracking.

---

## Architecture & Tech Stack Decision

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui-style reusable component primitives + Lucide React + Recharts (`client/`)
- **Backend:** Node.js (v26) + Express.js REST API with layered middleware, validation (`zod`), Helmet security headers, rate limiting, and RBAC (`server/`)
- **Database:** Built-in `node:sqlite` (`DatabaseSync` with WAL mode & foreign keys enforced) for zero-configuration local execution, plus a matching **PostgreSQL / Supabase migration schema** at [`server/db/postgres-schema.sql`](server/db/postgres-schema.sql) for cloud deployments.
- **Security:** `scrypt` per-user salted password hashing, `timingSafeEqual`, opaque DB-backed HttpOnly session cookies (plus Bearer header support), strict RBAC enforcement (`student` vs `admin`), parameterized SQL queries, Zod schema validation, CORS allowlist, and immutable `audit_logs`.

> **Environment Note:** Because PostgreSQL is not installed locally in this environment, the runtime defaults to Node's built-in `node:sqlite` database so every feature persists locally out of the box. See [`DEPLOYMENT.md`](DEPLOYMENT.md) to deploy with PostgreSQL/Supabase.

---

## Android Mobile App (APK Download)

A signed, standalone offline Android APK is included directly in this repository:
- **Download:** [`Termwise-v1.0.0.apk`](Termwise-v1.0.0.apk) (`0.30 MB`, Android 7.0+ / API 24–36)
- **Install:** Download `Termwise-v1.0.0.apk` on your Android phone, tap to open, allow **Install unknown apps** if prompted, and launch **Termwise**.
- **Works Offline:** Bundles the full React app + all 15 categories, 15 notes, 10 practical examples, 20 flashcards, 7 practice activities, 6 quizzes (105 questions), and 7 verified Indian legal references with local persistence (`localStorage`).

To rebuild the APK on Windows (requires JDK 21 + Android SDK):
```powershell
node android-build/export-mobile-data.js
$env:VITE_STANDALONE_MOBILE='true'; npm.cmd run build --prefix client
powershell -NoProfile -ExecutionPolicy Bypass -File android-build/build-apk.ps1
```

---

## Quick Start

### 1. Backend Setup
```bash
cd server
npm install
npm run setup   # runs migrations + seeds 15 categories, 15 notes, 10 examples, 20 flashcards, 7 activities, 6 quizzes (105 questions), 7 Indian legal refs
npm run start   # starts API on http://localhost:5000
```

### 2. Frontend Setup (Development)
```bash
cd client
npm install
npm run dev     # starts Vite dev server on http://localhost:5173 (proxies /api -> :5000)
```

### 3. Production Build (Single-Server Serving)
```bash
cd client
npm run build   # builds client/dist
cd ../server
npm start       # Express automatically serves client/dist + /api on http://localhost:5000
```

---

## Academic Demo Accounts

| Role | Email | Password |
|---|---|---|
| **Student** | `student@termwise.edu` | `Student@Termwise2026!` |
| **Administrator** | `admin@termwise.edu` | `Admin@Termwise2026!` |

> Change or disable demo accounts before deploying publicly.

---

## Key Features Implemented

- **Landing Page:** Hero with live search bar, 15 categories, featured resources, how it works, interactive showcase, benefits, clearly labeled sample testimonials, FAQ accordion, and footer disclaimer.
- **Educational Notes Library:** All 15 required categories, advanced search with autocomplete suggestions, keyword highlighting, category/difficulty filters, sorting, pagination, search history, and no-results recommendations.
- **Note Reading Interface:** Table of contents, reading progress indicator, terminology cards, realistic examples, key takeaways, awareness tips, legal references, previous/next navigation, bookmarks modal, and Print/PDF export.
- **Practical Examples Module:** 10 fictional real-world scenarios covering auto-renewals, basket sneaking, data sharing, cookie consent, refund refusals, account termination, drip pricing, foreign jurisdiction, UGC licenses, and BNPL.
- **Interactive Quiz System:** 6 topic quizzes containing **105 original questions** (MCQ, True/False, Scenario), timer, instant answer feedback + explanations, retry, and DB-persisted attempt history.
- **Flashcards Module:** 20 beginner-friendly legal terminology flashcards with 3D flip animation, shuffle, revision mode, and Learned/Review status tracking.
- **Practice Activities:** 7 interactive clause-analysis labs with hints, server-side grading, explanations, and saved best scores.
- **Student Dashboard:** Dynamic DB metrics, Recharts weekly learning bar chart & quiz trend line chart, continue learning, recommended topics, and recent activity timeline.
- **Saved Notes & Bookmarks:** Private user-isolated collections, personal study notes, filtering, and CRUD management.
- **Indian Legal Awareness Module:** Verified coverage of IT Act 2000 & IT Rules 2021, DPDP Act 2023, DPDP Rules 2025 phased commencement (notified Nov 14, 2025), Consumer Protection Act 2019, E-Commerce Rules 2020 & Dark Patterns Guidelines 2023, Indian Contract Act 1872, and official government grievance portals.
- **Admin Dashboard & CMS:** Strictly role-protected analytics overview, category views chart, user status management, feedback triage, full Notes CMS with draft/scheduled/published/archived statuses & version history, and security audit logs.

---

## Disclaimer

Termwise provides general educational legal literacy only and does **not** constitute personalized legal advice. Always verify current notifications on official government websites or consult a qualified advocate for specific legal disputes.
