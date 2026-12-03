# PulseVote — Every Vote Counts

A production-quality **real-time live polling platform** built for the HCL GUVI Developer Internship assessment.

Create a poll, share a unique link or QR code, and watch votes update **instantly across every device** — no page refresh required.

---

## Problem Statement

Live polls are everywhere (classes, events, product feedback), but most tools are either paid, clunky, or fake "real-time" (they poll every few seconds). PulseVote solves this with **genuine server-push real-time** using Server-Sent Events + Redis Pub/Sub, while keeping the stack fully open-source and free to run.

---

## Features

- **Authentication** — register/login, bcrypt password hashing, JWT, protected routes, logout.
- **Poll creation** — question + dynamic options, validation, optional expiry, unique shareable slug, copy-link + QR code.
- **Public voting** — no account needed, server-enforced duplicate prevention via anonymous voter IDs, closed/expired poll rejection.
- **Real-time results** — animated bars, leading-option highlight, live connection status, auto-reconnect, zero-vote handling.
- **Creator dashboard** — totals (polls/active/closed/votes), recent polls, search + filter, analytics, close, delete (confirm), CSV export.
- **Light/dark mode**, responsive layout, toasts, skeleton loaders, empty/error states, custom 404.

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React + Vite, React Router, Tailwind CSS, Lucide icons, Recharts, qrcode.react |
| Backend    | Go + Gin |
| Database   | MongoDB (durable source of truth) |
| Real-time  | Redis (result snapshots + Pub/Sub) → SSE → React clients |
| Auth       | JWT + bcrypt |
| DevOps     | Docker / docker-compose, GitHub |

All four mandatory technologies perform meaningful work.

---

## Architecture

```mermaid
flowchart LR
  React[React Frontend] -->|REST| Gin[Go Gin API]
  Gin --> Mongo[(MongoDB)]
  Gin <--> Redis[(Redis Pub/Sub)]
  Redis -->|publish| SSE[SSE Endpoint]
  SSE -->|text/event-stream| React
```

**Vote flow:** validate → verify poll active → verify option → insert vote (unique index blocks duplicates) → atomically increment option + version in MongoDB → rebuild snapshot → store in Redis → publish → SSE pushes to all clients → UI updates with no refresh.

MongoDB is the durable source of truth. Redis holds the latest snapshot and fans out updates. On a Redis miss/failure, new SSE clients hydrate from MongoDB, so no vote is ever lost.

---

## Database Design

**users** — `_id, name, email(unique), password(hash), createdAt`
**polls** — `_id, creatorId, slug(unique), question, options[{id,text,votes}], status, expiresAt, resultVersion, createdAt, updatedAt`
**votes** — `_id, pollId, voterId, optionId, createdAt` with **compound unique index `(pollId, voterId)`**.

Indexes: unique email, unique slug, `(creatorId, createdAt)`, unique `(pollId, voterId)`.

Concurrency: atomic `$inc` on the option + `resultVersion`; duplicate votes rejected by the unique index (`mongo.IsDuplicateKeyError` → HTTP 409). `resultVersion` prevents stale snapshots from overwriting newer ones.

---

## API

Base URL: `/api`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | — | Health check |
| POST | `/auth/register` | — | Create account |
| POST | `/auth/login` | — | Login |
| GET | `/auth/me` | JWT | Current user |
| POST | `/me/polls` | JWT | Create poll |
| GET | `/me/polls` | JWT | List my polls |
| PATCH | `/me/polls/:id/close` | JWT | Close poll |
| DELETE | `/me/polls/:id` | JWT | Delete poll |
| GET | `/me/polls/:id/export` | JWT | Export CSV |
| GET | `/polls/:slug` | — | Public poll |
| GET | `/polls/:slug/results` | — | Results snapshot |
| POST | `/polls/:slug/vote` | — | Cast vote (header `X-Voter-Id`) |
| GET | `/polls/:slug/stream` | — | SSE live results |

All responses use a consistent envelope: `{ success, data?, error? }`.

---

## Local Setup

### Prerequisites
- Go 1.27+
- Node 18+
- MongoDB + Redis (local install, or Docker Desktop)

### 1. Start databases
```bash
docker compose up -d        # MongoDB on 27017, Redis on 6379
# or run MongoDB/Redis natively
```

### 2. Backend
```bash
cd backend
cp .env.example .env        # edit secrets
go run ./cmd/server         # http://localhost:8080
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables
See `backend/.env.example` and `frontend/.env.example`. Never commit real `.env` files.

---

## Real-Time Explanation

The backend keeps a Redis snapshot per poll and a Pub/Sub channel `poll:updates:<slug>`. When a vote lands, the snapshot is updated and published. Each connected SSE client receives the new snapshot and re-renders. `resultVersion` guards against out-of-order updates. On reconnect the client first receives the current snapshot (from Redis, else MongoDB), so state is always recovered.

---

## Security Decisions

- bcrypt for passwords (never plaintext); JWT (HS256) for stateless auth.
- Server-side authorization on every owner action; ownership checked in the service layer.
- Compound unique index for duplicate-vote prevention under concurrency.
- Input validation/sanitization on both client and server; request body limits via Gin.
- CORS restricted to configured origins; per-IP rate limiting.
- Secrets via env vars only; `.env` git-ignored.
- Generic error messages; no sensitive data in responses/logs.

---

## Testing

```bash
cd backend
go test ./...
```

Includes unit tests (password hashing, JWT sign/verify/expiry, slug uniqueness, snapshot math) and DB-backed integration tests (register, duplicate register, unauthorized access, create, invalid option, vote, duplicate vote, close, vote-on-closed, non-owner management).

> Integration tests require MongoDB and Redis running on localhost.

---

## Deployment (free tier)

- **Frontend:** Vercel or Cloudflare Pages (static SPA).
- **Backend:** Render (supports long-lived SSE; set `GIN_MODE=release`).
- **Database:** MongoDB Atlas free tier.
- **Redis:** Upstash free tier (supports Pub/Sub).

See `docs/DEPLOYMENT.md` for step-by-step guidance. Verify current free-tier limits before relying on them.

---

## Known Limitations

- Anonymous voting is per-browser (localStorage voter ID); the same person can vote from a different browser/device.
- Single-node SSE fan-out (Redis Pub/Sub); multi-instance horizontal scaling would need a sticky-session or a broker with persistence.
- Free tiers may sleep/timeout; cold starts possible.

## Future Improvements

- Per-user account login for voters, device fingerprinting.
- Persistent message broker (NATS/Kafka) for stronger guarantees.
- Richer analytics, shareable result images, poll templates.

---

## Screenshots

> Add real screenshots of the running app here before submission.

## Live Demo

> Add the public deployment link once deployed.