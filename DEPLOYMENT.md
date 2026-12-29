# Termwise Deployment & Maintenance Guide

## 1. Environment Variables

Copy [`.env.example`](.env.example) to `.env` and configure:

| Variable | Description | Required in Production |
|---|---|---|
| `NODE_ENV` | Set to `production` | Yes |
| `PORT` | Backend HTTP port (default `5000`) | Yes |
| `SESSION_SECRET` | Cryptographically random 48-byte hex string | Yes |
| `TOKEN_EXPIRY_HOURS` | Session duration (default `72`) | No |
| `SQLITE_DB_PATH` | Path to persistent SQLite volume | If using SQLite |
| `DATABASE_URL` | PostgreSQL / Supabase connection URI | If using Postgres |
| `CORS_ORIGINS` | Allowed HTTPS origins, comma-separated | Yes |
| `VITE_API_URL` | Public API base URL (default `/api`) | Build-time |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Production email delivery for verification & password resets | Recommended |

Generate a strong session secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 2. Recommended Hosting Architecture

1. **Option A — All-in-One Container / VPS (Simplest)**
   - Build React frontend (`cd client && npm run build`).
   - Run Express server (`cd server && npm start`) which serves `client/dist` and `/api`.
   - Terminate TLS/HTTPS via Nginx, Caddy, or Cloudflare.
   - Mount a persistent disk volume for `server/data/termwise.sqlite`.

2. **Option B — Split Cloud (Scalable)**
   - **Frontend:** Vercel / Netlify / Cloudflare Pages (`client/dist`), setting `VITE_API_URL` to your API origin.
   - **Backend:** Render / Railway / Fly.io running `server/src/index.js`.
   - **Database:** Supabase or Neon PostgreSQL — apply [`server/db/postgres-schema.sql`](server/db/postgres-schema.sql).

---

## 3. Database Backup & Recovery

- **SQLite Backup (live-safe):**
  ```bash
  node -e "const {DatabaseSync}=require('node:sqlite'); new DatabaseSync('./data/termwise.sqlite').exec(\"VACUUM INTO './backups/termwise-$(date +%F).sqlite'\")"
  ```
- Schedule daily automated backups to encrypted offsite object storage (S3 / R2 / GCS).
- **PostgreSQL:** Enable automated point-in-time recovery (PITR) + nightly `pg_dump`.

---

## 4. Security Checklist Before Launch

- [ ] `NODE_ENV=production` enabled (activates `Secure` cookies & hides stack traces)
- [ ] Strong unique `SESSION_SECRET` configured
- [ ] HTTPS enforced (HSTS via Helmet/reverse proxy)
- [ ] Remove or rotate default academic demo accounts (`admin@termwise.edu`, `student@termwise.edu`)
- [ ] Restrict `CORS_ORIGINS` strictly to production domain(s)
- [ ] Enable real SMTP credentials so password reset & email verification preview tokens are never returned
- [ ] Verify rate limits and reverse-proxy IP forwarding (`app.set('trust proxy', 1)` behind Nginx/Render)
- [ ] Periodically review `audit_logs` and verify Indian statutory links (`last_verified_date`)
