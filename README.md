# Client Status Pages

Self-serve SaaS: connect Trello, publish a read-only client status link. **1 free client page, then $2.99/mo** (billing Week 4).

## Week 1–2 (this repo)

- Owner signup/login (email + password, HTTP-only session cookie)
- Trello OAuth 1.0a connect (read scope)
- Encrypted token storage (AES-256-GCM)
- Dashboard: pick a board, view lists + cards (read-only table)
- **Week 2:** Client pages CRUD, list hide/rename mappings, owner note, public `/p/{token}` (noindex; refresh on open; stage = latest card activity among visible lists)

Not yet: scheduled sync jobs, MoR checkout.

## Prerequisites

- Node.js 20+
- [Trello API key](https://trello.com/app-key) and **secret** (same page)
- Register OAuth callback URL in the Trello Power-Up admin (or app settings):  
  `{APP_URL}/api/trello/callback`

## Local development

```bash
cp .env.example .env.local
# Fill SESSION_SECRET, ENCRYPTION_KEY (see below), TRELLO_API_KEY, TRELLO_API_SECRET

npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Generate secrets

```bash
openssl rand -base64 32   # ENCRYPTION_KEY (must be 32 bytes when base64-decoded)
openssl rand -hex 32      # SESSION_SECRET (any long random string works)
```

### Environment variables

| Variable | Description |
|----------|-------------|
| `APP_URL` | Public base URL (default `http://localhost:3000`) |
| `DATABASE_PATH` | SQLite file path (default `./data/app.db`) |
| `SESSION_SECRET` | Signs session JWT in cookie |
| `ENCRYPTION_KEY` | Base64 32-byte key for Trello tokens at rest |
| `TRELLO_API_KEY` | Trello API key |
| `TRELLO_API_SECRET` | Trello API secret |

### Trello setup

1. Create key + secret at [trello.com/app-key](https://trello.com/app-key).
2. Set **Allowed Origins** to your `APP_URL` (e.g. `http://localhost:3000`).
3. Ensure OAuth redirect/callback includes `/api/trello/callback` on that host.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run lint` | ESLint |
| `npm run db:generate` | Drizzle migration SQL |
| `npm run db:push` | Push schema (Drizzle Kit) |

## Stack

- Next.js App Router (TypeScript)
- SQLite + Drizzle ORM (`better-sqlite3`)
- Trello REST API via OAuth 1.0a

## Security notes

- Trello access token + secret are encrypted before persisting.
- Dashboard only shows card **name**, **list**, and **last activity** — not descriptions or comments.
- Disconnect/reconnect overwrites tokens (full disconnect UI in a later week).