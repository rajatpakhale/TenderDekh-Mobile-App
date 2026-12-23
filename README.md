# TenderDekho

Maharashtra-focused e-tender discovery, preference matching and bid pipeline for contractors and suppliers.
TenderDekho helps users find and track tenders; bids are still submitted on the official source portals.

- Product: [`docs/PRODUCT.md`](docs/PRODUCT.md) · Baseline: [`docs/Tender.md`](docs/Tender.md) · Design: [`docs/DESIGN.md`](docs/DESIGN.md)
- What's built, decisions and open assumptions: [`docs/IMPLEMENTATION_NOTES.md`](docs/IMPLEMENTATION_NOTES.md)
- Live demos (in-browser sample data, no server): [mobile app](https://claude.ai/artifact/NPraBXzGfC3KkZHADZ1twn) · [web app](https://claude.ai/artifact/6fDrGZMSQtRgbxAhMtnorS)

## Layout

```
apps/web               Next.js web app (proxies /api to services/api)
apps/mobile            Expo / React Native app (Android, iOS) using the same REST API
services/api           Fastify REST API — reads/writes PostgreSQL only
services/sync-worker   TenderProcure batch sync (skeleton; holds TenderProcure credentials)
packages/shared        Taxonomy, Zod schemas, API types, formatting, design tokens
db/migrations          SQL schema
scripts/e2e.mjs        Playwright journey check (web)
scripts/mobile-e2e.mjs Playwright journey check of the mobile app's web build at phone sizes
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

## Mobile app (Expo)

`apps/mobile` is a React Native + Expo (SDK 58, expo-router) app that talks to the same API.
It holds no TenderProcure credentials and calls only TenderDekho's own REST API.

```bash
pnpm dev:api                  # with ALLOW_DEMO_LOGIN=true for the dev-only demo account
pnpm dev:mobile               # Expo dev server; open in Expo Go or an emulator
```

In development the app finds the API at `http://<dev machine>:4000`, using the host the Expo server runs on.
To point it elsewhere, set `EXPO_PUBLIC_API_URL` (see `apps/mobile/.env.example`). Google sign-in isn't wired up
on mobile yet, so the app offers guest browsing and, in development only, the demo account.

Check without a device (web build at phone viewports, against the running API):

```bash
pnpm build:mobile-web
pnpm preview:mobile-web       # serves apps/mobile/dist on :8090 and proxies /api to :4000
pnpm test:e2e:mobile
```

This covers the shared React Native code; it does not replace testing on Android and iOS devices.

Static demo of the mobile app (for sharing as an artifact; in-browser sample data, no server):

```bash
pnpm build:mobile-demo        # writes apps/mobile/demo/artifact/
```
