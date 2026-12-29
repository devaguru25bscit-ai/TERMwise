# Termwise REST API Documentation

Base URL: `/api`  
Response format: `{ "success": boolean, "message": string, "data": any, "meta"?: any }`

## Health
- `GET /health` — Service health status

## Authentication (`/api/auth`)
- `POST /register` — Register a new student account (returns user + session cookie/token)
- `POST /login` — Sign in with email & password
- `POST /logout` — Revoke current DB session & clear cookie
- `GET /me` *(Auth)* — Fetch authenticated user profile
- `PUT /profile` *(Auth)* — Update profile details
- `POST /verify-email` — Confirm email verification token
- `POST /forgot-password` — Generate password reset token
- `POST /reset-password` — Complete password reset
- `POST /change-password` *(Auth)* — Change password (verifies current)
- `DELETE /account` *(Auth)* — Delete account (verifies password)

## Notes & Search (`/api/notes`)
- `GET /categories` — List all 15 note categories with counts
- `GET /` — Search & list notes (`q`, `category`, `difficulty`, `sort`, `page`, `limit`)
- `GET /search/suggestions?q=` — Real-time autocomplete suggestions
- `GET /search/history` — Popular & user's recent search terms
- `GET /:slug` — Full structured note reading payload (sections, related, prev/next, bookmark state)
- `POST /:id/progress` *(Auth)* — Save reading progress & completion status

## Learning Modules (`/api/learning`)
- `GET /examples` — Practical examples (`category`, `risk`)
- `GET /flashcards` — All 20 flashcards with user mastery state
- `POST /flashcards/:id/progress` *(Auth)* — Mark flashcard `learned` / `review` / `unlearned`
- `GET /activities` — 7 practice activities with user best scores
- `POST /activities/:id/submit` *(Auth)* — Submit answers, grade server-side, save attempt
- `GET /legal-references` — Verified Indian legal awareness references

## Quizzes (`/api/quizzes`)
- `GET /` — List quizzes with user best percentage
- `GET /attempts/me` *(Auth)* — Authenticated user's quiz attempt history
- `GET /:slug` — Fetch quiz questions (answer keys hidden)
- `POST /:slug/check-answer` — Instant single-question learning check & explanation
- `POST /:slug/submit` *(Auth)* — Grade full attempt server-side, store result, update dashboard

## Bookmarks & Collections (`/api/bookmarks`, Auth Required & User-Isolated)
- `GET /collections` — List user's custom collections
- `POST /collections` — Create collection
- `DELETE /collections/:id` — Delete collection
- `GET /` — List/filter saved bookmarks (`q`, `collectionId`)
- `POST /` — Save or update bookmark with personal note
- `PUT /:id` — Update bookmark collection/personal note
- `DELETE /:noteId` — Remove bookmark

## Dashboard & Feedback (`/api/dashboard`)
- `GET /public-stats` — Public platform counters
- `GET /student` *(Auth)* — Personalized dynamic dashboard & weekly charts
- `POST /feedback` — Submit contact/feedback form

## Administration & CMS (`/api/admin`, Strict Server-Side `admin` Role)
- `GET /overview` — Analytics, category views breakdown, popular topics
- `GET /users` — Searchable users directory
- `PATCH /users/:id/status` — Activate/deactivate user
- `GET /feedback` / `PATCH /feedback/:id` — Feedback triage
- `GET /notes` / `POST /notes` / `PUT /notes/:id` / `DELETE /notes/:id` — Notes CMS CRUD
- `GET /notes/:id/versions` — View note version history
- `POST /quizzes` / `POST /quizzes/:quizId/questions` — Quiz CMS
- `GET /audit-logs` — Security audit log viewer
