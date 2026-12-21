# Auckland Jet Ski Rentals

Full-stack booking site for **jetskirental.co.nz** (Takapuna Boat Ramp, Auckland): React + Vite frontend, Node/Express API, Neon Postgres.

Replaces FareHarbor with a custom booking flow, gift cards, booking lookup, and an operator admin dashboard. Times and currency use **Pacific/Auckland** and **NZD**. Photography, self-hosted fonts, and the dark marine visual design live under `assets/`.

## Stack

- **Frontend:** React 19, Vite, TypeScript, React Router
- **Backend:** Node.js, Express, TypeScript (`/api/*`)
- **Database:** Neon Postgres via `pg` (pooled `DATABASE_URL` with SSL)
- **Production:** `npm run build` then `npm start` — Express serves the API and the built SPA

## Setup

```bash
cp .env.example .env
# set DATABASE_URL (Neon pooled connection string), ADMIN_PASSWORD, SESSION_SECRET, PORT

npm install
npm run db:migrate
npm run db:seed
npm run dev          # API on :3000, Vite on :5173 (proxies /api)
```

Production:

```bash
npm run build
npm start            # serves API + dist/client on PORT
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Concurrent Vite + Express watch |
| `npm run build` | Compile server to `dist/server` + Vite to `dist/client` |
| `npm start` | Run production Node server |
| `npm run db:migrate` | Apply idempotent SQL migrations |
| `npm run db:seed` | Seed 2026 rate card, extras, settings, 4 Yamaha skis |
| `npm test` | Vitest (availability logic + API/DB integration) |
| `npm run typecheck` | TypeScript check for client and server |

## Features

- Public landing page (design/content port of the redesign) with live rates from `GET /api/catalog`
- Booking flow (`/book` or modal) with live slots from `GET /api/availability`, gift card apply, bond breakdown, transactional `POST /api/bookings`
- Gift cards (`/gift-cards`) via `POST /api/gift-cards`
- Booking lookup (`/booking`) via `GET /api/bookings/:reference?email=`
- Custom hire / contact enquiries via `POST /api/enquiries`
- Admin (`/admin`) protected by `ADMIN_PASSWORD` (HTTP-only cookie or Bearer token)

## Environment

See `.env.example`:

- `DATABASE_URL` — Neon pooled Postgres URL (`sslmode=require`)
- `ADMIN_PASSWORD` — operator dashboard password (never hardcode)
- `SESSION_SECRET` — signs the admin session cookie
- `PORT` — listen port (default `3000`)
