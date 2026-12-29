# Termwise — QA & Security Testing Report

**Date:** December 29, 2026  
**Environment:** Windows / Node.js v26.15.1 / SQLite (`node:sqlite` WAL) / React 18 + TypeScript + Vite

---

## 1. Automated Backend API, RBAC & Security Suite (`server/test/smoke.js`)

| # | Test Case | Result | Verification |
|---|---|---|---|
| 1 | Health endpoint (`/api/health`) | **PASS** | Returns `200`, `status: "healthy"` |
| 2 | Public platform stats | **PASS** | 15 categories, 15 notes, 105+ quiz questions, 7 Indian legal references |
| 3 | Notes search, filtering & SQLi safety | **PASS** | `'dark patterns'` returns matches; `' OR '1'='1' --` safely returns 0 results |
| 4 | Unauthenticated route protection | **PASS** | `/dashboard/student`, `/bookmarks`, `/admin/overview` all return `401` |
| 5 | Student registration & input validation | **PASS** | Rejects weak/invalid input (`400`); hides `password_hash` from JSON response |
| 6 | Server-side RBAC enforcement | **PASS** | Authenticated student calling `/admin/overview` receives `403 Forbidden` |
| 7 | Demo student login & dynamic dashboard | **PASS** | Returns real 7-day weekly activity chart data from SQLite |
| 8 | Bookmarks CRUD & cross-user isolation | **PASS** | Other user cannot list or edit another user's private bookmark (`404`) |
| 9 | Quiz scoring & answer-key safety | **PASS** | Quiz payload omits `correct_option_index`; server computes authoritative score |
| 10 | Indian legal awareness verification | **PASS** | DPDP Rules, 2025 reflects MeitY notification date `November 14, 2025` & phased timeline |
| 11 | Admin overview & CMS CRUD/versioning | **PASS** | Creates draft note, deletes cleanly, updates audit logs |
| 12 | QA account cleanup | **PASS** | Deletes temporary test account cleanly after password confirmation |

**Backend Result: 12 / 12 PASSED**

---

## 2. Database Integrity Verification

- Seed script executed idempotently with zero errors:
  - `15` note categories (matching all 15 required categories)
  - `15` comprehensive educational notes with structured sections, callouts, terminology, tips & legal refs
  - `10` fictional practical examples covering auto-renewals, dark patterns, privacy, cookies, refunds, account locks, drip pricing, jurisdiction, UGC licenses & BNPL
  - `20` legal terminology flashcards
  - `7` interactive clause-analysis practice activities
  - `6` topic quizzes totaling **105 original questions** (MCQ, True/False, Scenario)
  - `7` verified Indian legal awareness references with official `.gov.in` / `.nic.in` sources
- Matching PostgreSQL/Supabase migration provided at `server/db/postgres-schema.sql`.

---

## 3. Security Controls Implemented

- **Password Storage:** `crypto.scryptSync` with unique 16-byte random salt per user + `crypto.timingSafeEqual`
- **Session Security:** 32-byte random opaque tokens hashed with SHA-256 in DB, `HttpOnly`, `SameSite=Lax`, `Secure` in production
- **SQL Injection Prevention:** 100% parameterized prepared statements
- **XSS Prevention:** Zero unsafe `dangerouslySetInnerHTML`; script tag stripping on user inputs; React auto-escaping
- **Access Control:** Server-side `requireAuth`, `requireRole('admin')`, and strict `WHERE user_id = ?` scoping on private resources
- **Rate Limiting & Headers:** Helmet headers + global API limiter + stricter `/api/auth` limiter
- **Audit Logging:** Authentication events, admin status updates, and CMS edits recorded in `audit_logs`

---

## 4. Known Local Environment Notes

- In local development (no SMTP configured), email verification and password reset preview tokens are returned in API JSON responses strictly when `NODE_ENV !== 'production'`. Configure SMTP before production deployment.
- Live frontend build verification: **PASS** (`tsc -b && vite build`, 0 TypeScript errors, 2038 modules transformed, built `dist/index.html`, `index.css` 33.56 kB, `index.js` 794.88 kB).
- Unified server SPA + API check: verified `GET /`, `GET /indian-law` (SPA fallback), and `GET /api/health`.
