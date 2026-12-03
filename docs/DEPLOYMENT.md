# Deployment Guide (Free Tier)

This guide targets a **completely free** public deployment. Verify each provider's current
free-tier limits before relying on them — they change.

## Prerequisites (you create these accounts)

1. **MongoDB Atlas** (free M0 cluster) — mongodb.com/atlas
2. **Upstash Redis** (free) — upstash.com
3. **Render** (free web service) — render.com — hosts the Go backend (supports long-lived SSE)
4. **Vercel** (free) — vercel.com — hosts the React frontend

Never expose credentials. All secrets go into provider environment-variable dashboards, never into files.

## 1. MongoDB Atlas (free M0)

1. Create an account at mongodb.com/atlas and deploy a free M0 cluster.
2. Create a database user with a strong password (Database Access → Add New Database User).
3. Add your IP (or `0.0.0.0/0` for a demo) under Network Access.
4. Get the connection string:
   `mongodb+srv://<user>:<pass>@<cluster>/pulsevote?retryWrites=true&w=majority`
5. Set `MONGO_URI` and `MONGO_DB=pulsevote` in the Render backend env vars.

## 2. Upstash Redis (free)

1. Create an Upstash database.
2. Copy the host/port and password (or `rediss://` URL).
3. Set `REDIS_ADDR=<host>:<port>`, `REDIS_PASSWORD=<password>`, `REDIS_TLS=true` in Render.
   - Upstash requires TLS; the backend supports `REDIS_TLS=true`.

## 3. Backend on Render (free)

1. Push this repo to GitHub.
2. Render → New → Web Service → connect repo.
   - Root directory: `backend`
   - Build command: `go build -o app ./cmd/server`
   - Start command: `./app`
   - Health check path: `/api/health`
3. Add env vars:
   - `GIN_MODE=release`
   - `MONGO_URI`, `MONGO_DB=pulsevote`
   - `REDIS_ADDR`, `REDIS_PASSWORD`, `REDIS_TLS=true`
   - `JWT_SECRET` (generate a long random string)
   - `JWT_EXPIRY_HOURS=24`
   - `FRONTEND_ORIGIN=https://<your-vercel-app>.vercel.app` (CORS allowlist)
   - `RATE_LIMIT_PER_MIN=120`
4. Render free instances may sleep after inactivity — a cold start on first request is normal.

## 4. Frontend on Vercel (free)

1. Import the repo; set root directory `frontend`.
2. Build command: `npm run build`, output directory: `dist`.
3. Add env var:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_PUBLIC_URL=https://<your-vercel-app>.vercel.app` ← **critical for QR codes**
4. Deploy. Add your Vercel domain to the backend `FRONTEND_ORIGIN`.

## 5. Production QR codes

QR codes must contain the **public** voting URL, never `localhost` or a LAN IP.
- Set `VITE_PUBLIC_URL` to your Vercel domain.
- Share links, QR modal, and presentation mode all use `VITE_PUBLIC_URL`.

## 6. Verify the public flow

- `GET https://<backend>/api/health` → `{ success: true, data: { status: "ok" } }`
- Open the frontend, register/login, create a poll, scan the QR from a phone on another network, vote, and confirm live results update without refresh.
- Test SSE reconnection, result visibility (always / after_vote / after_close), CSV export, presentation mode.

## Notes

- Free tiers may sleep/time out; cold starts on first request are expected.
- Do not commit real `.env` files or credentials — `.env` is gitignored.
- Render free tier supports long-lived SSE connections.

## Local development (unchanged)

```bash
# Terminal 1: backend
cd backend && cp .env.example .env   # edit secrets
go run ./cmd/server                 # :8080

# Terminal 2: frontend
cd frontend && cp .env.example .env
npm install && npm run dev -- --host   # :5173, LAN-accessible for phone QR testing
```
