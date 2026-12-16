# TenderDekho

Maharashtra-focused e-tender discovery, preference matching and bid pipeline for contractors and suppliers.
TenderDekho helps users find and track tenders; bids are still submitted on the official source portals.

- Product: [`docs/PRODUCT.md`](docs/PRODUCT.md) · Baseline: [`docs/Tender.md`](docs/Tender.md) · Design: [`docs/DESIGN.md`](docs/DESIGN.md)
- What's built, decisions and open assumptions: [`docs/IMPLEMENTATION_NOTES.md`](docs/IMPLEMENTATION_NOTES.md)

## Layout

```
apps/web               Next.js web app (proxies /api to services/api)
services/api           Fastify REST API — reads/writes PostgreSQL only
services/sync-worker   TenderProcure batch sync (skeleton; holds TenderProcure credentials)
packages/shared        Taxonomy, Zod schemas, API types, formatting, design tokens
db/migrations          SQL schema
scripts/e2e.mjs        Playwright journey check
```

## Run locally

Needs Node 22+, pnpm 10 and PostgreSQL 15+.

```bash
cp .env.example .env          # set DATABASE_URL; GOOGLE_CLIENT_ID for Google sign-in
pnpm install
pnpm migrate
pnpm seed:dev                 # optional: labelled sample tenders (never in production)
pnpm dev                      # API on :4000, web on :3000
```

Open http://localhost:3000. Without `GOOGLE_CLIENT_ID`, use the dev-only demo account
(`ALLOW_DEMO_LOGIN=true`, ignored when `NODE_ENV=production`).

End-to-end check (with `pnpm dev` running and fixtures seeded):

```bash
node scripts/e2e.mjs
```
