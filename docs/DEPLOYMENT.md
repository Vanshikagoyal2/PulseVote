# Deployment Guide (Free Tier)

This guide targets a **completely free** deployment. Verify each provider's current
free-tier limits before relying on them — they change.

## 1. MongoDB Atlas (free M0)
1. Create an account at mongodb.com/atlas and create a free M0 cluster.
2. Create a database user with a strong password.
3. Add your IP (or 0.0.0.0/0 for a demo) under Network Access.
4. Copy the connection string:
   `mongodb+srv://<user>:<pass>@<cluster>/pulsevote?retryWrites=true&w=majority`
5. Put it in the backend `MONGO_URI`.

## 2. Upstash Redis (free)
1. Create an Upstash account and a free Redis database.
2. Copy the connection URL. Upstash exposes a host/port + password (or a rediss:// URL).
3. Set `REDIS_ADDR=<host>:<port>` and `REDIS_PASSWORD=<password>`.
   - If your provider requires TLS, set `REDIS_TLS=true` (see backend note).

## 3. Backend on Render (free)
1. Push this repo to GitHub.
2. Render → New → Web Service → connect the repo.
   - Root directory: `backend`
   - Build: `go build -o app ./cmd/server`
   - Start: `./app`
3. Add env vars: `MONGO_URI`, `MONGO_DB`, `REDIS_ADDR`, `REDIS_PASSWORD`, `JWT_SECRET`,
   `FRONTEND_ORIGIN` (your frontend URL), `GIN_MODE=release`.
4. Render supports long-lived SSE. Note: free instances may sleep after inactivity.

## 4. Frontend on Vercel / Cloudflare Pages (free)
1. Import the repo; set root directory `frontend`.
2. Build command `npm run build`, output `dist`.
3. Add env var `VITE_API_URL=https://<your-backend>.onrender.com/api`.
4. Add your frontend domain to the backend `FRONTEND_ORIGIN` (CORS).

## 5. Verify
- `GET https://<backend>/api/health` returns `{ success: true, data: { status: "ok" } }`.
- Open the frontend, create a poll, open the public link in two browsers, vote, and
  confirm results update live.

## Notes
- Never commit real `.env` files or credentials.
- For TLS Redis, extend `database.ConnectRedis` to set `TLSConfig` when `REDIS_TLS=true`.
- Free tiers sleep/time out; a cold start on first request is expected.