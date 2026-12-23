# TenderDekho — Product Overview

Maharashtra-focused GovTech e-tender discovery, preference matching, and bid pipeline.

Clients: **web** (`public/`) and **Expo mobile** (`mobile/`). Both talk to the same REST API; tender inventory is filled by a separate batch sync worker, not by live TenderProcure calls from the app.

---

## 1. Idea

**TenderDekho** helps contractors and suppliers find relevant open government tenders in Maharashtra without hunting across portals. Users sign in, set district and work preferences, then browse a preference-aware feed: search and filter tenders, open detail (dates, BOQ, docs), track interesting notices, and park shortlisted work in a simple bid pipeline. Alerts surface closing-soon deadlines and corrigenda from the local database.

The product is procurement *intelligence* — discovery, matching, and personal pipeline — not a bidding portal. Official submission still happens on the source portal (e.g. GeM, Railway/IREPS, e-proc).

---

## 2. Purpose / problem

Maharashtra and India government procurement is fragmented across portals (e-procurement, GeM, Railway, and others). Notices differ in structure, close dates move via corrigenda, and MSMEs and mid-size contractors waste time scanning irrelevant listings.

Pain points TenderDekho addresses:

- **Discovery noise** — many portals, inconsistent search, hard to stay focused on one district/trade
- **Missed deadlines** — closing dates and corrigenda are easy to overlook
- **No personal context** — generic lists don’t reflect the contractor’s categories, district, or experience
- **Weak handoff into bidding** — useful notices aren’t saved into a lightweight shortlist / pipeline

TenderDekho centralizes Maharashtra-scoped live tenders (synced via TenderProcure) into one app feed with preferences, track, pipeline, and in-app alerts.

---

## 3. Target users

| Persona | What they need |
| --- | --- |
| **Civil / infra contractors** (PWD, roads, buildings, water) | District-scoped civil & infra tenders, value/EMD at a glance, track + pipeline for active bids |
| **MSME / Class contractors** | Fewer portals to check; category onboarding; high-value vs local filters; optional MSME/startup exemption fields when present in synced data |
| **Railway / goods suppliers** | Railway and GeM-style notices in one feed; search by authority/title; document and item detail when enriched |
| **Electrical / solar / facilities vendors** | Sector + sub-trade filters (power, HVAC, maintenance, IT/surveillance, supply) |
| **Transport / fleet operators** | Transport & heavy-fleet category matching; deadline alerts |

Primary geography: **Maharashtra** (`DEFAULT_STATE`, sync `SYNC_STATE=maharashtra`). Guest browse is allowed; track, pipeline, and saved preferences require sign-in.

---

## 4. User flows

### 4.1 Welcome / Google (or demo) sign-in

1. User opens web or mobile app → **Welcome** screen (brand, Maharashtra positioning).
2. **Continue with Google** → session via Google ID token (`POST /api/auth/google`) or mobile auth redirect (`/auth/mobile/start`).
3. In non-prod (when `ALLOW_DEMO_LOGIN=true`): **Demo contractor account** (`POST /api/auth/dev`).
4. Optional: **Explore without signing in** → Discover only (no track/pipeline/preferences persistence).
5. If signed in and `onboardingComplete` is false → onboarding; else → main app (Discover).

### 4.2 Onboarding — profile + work preferences

**Step 1 — Profile**

1. Confirm / edit full name; email is read-only (from Google).
2. Optional WhatsApp / mobile.
3. Choose Maharashtra **district** (and optional taluka on web).
4. Select **experience band** (`<1`, `1-3`, `3-5`, `5+`).
5. Continue → category step (or skip onboarding on web).

**Step 2 — Categories**

1. Select one or more work categories (civil, transport, electrical, plumbing, facilities, agriculture, IT, supply, etc.).
2. Save preferences (`PATCH /api/me` with categories + district, `onboardingComplete: true`).
3. Land on **Discover** feed.

Users can later refine **sub-trades** via “All Categories & Sub-trades” and edit profile from the Profile tab.

### 4.3 Discover / filter / search

1. Main tab **Discover** loads tenders from `GET /api/tenders` (PostgreSQL only).
2. **Search** by keywords (title, authority, location, tender id — backed by DB full-text / filters).
3. **Quick filters**: Opened Today, Last 7 Days, High Value (₹10 Cr+).
4. Optional district filter; web supports sort (newest, closing soon, value, fit %).
5. Sub-trade multi-select narrows the list; signed-in preference categories can bias matching / fit scoring.
6. Cards show authority, district, title, value, EMD, due date, fit %, Track / View Details.

### 4.4 Tender detail

1. Open a card → `GET /api/tenders/:id`.
2. Header: deadline banner, authority / location, NIT / id, value · EMD · fee.
3. Eligibility / fit summary when criteria are available.
4. Tabs: **Overview & dates** (milestones), **BOQ & quantities**, **Mandatory docs**.
5. Actions: **Track** / untrack, **Add to Bid Pipeline**, open **source portal** URL.
6. Documents / line items come from enriched sync data when present.

### 4.5 Track + bid pipeline

1. **Track** (`POST /api/me/tracked/:id`) bookmarks a tender; appears under **Tracked**.
2. **Add to Bid Pipeline** (`POST /api/me/pipeline/:id`) marks `in_pipeline` with stage default `shortlisted` (also tracks).
3. **Pipeline** tab lists pipeline-only tenders for active bid work.
4. Profile shows tracked count and pipeline count.
5. Requires auth; guests are prompted to sign in.

### 4.6 Alerts

1. **Alerts** tab → `GET /api/alerts`.
2. In-app list (Maharashtra live tenders): **Corrigendum** notices and **Closing Soon** deadlines.
3. Tap alert → tender detail.
4. Preference flags exist for closing-soon / corrigendum / WhatsApp digest in `user_preferences.alerts`; the current clients primarily render the alerts feed (push/SMS delivery is not the live path).

### 4.7 How data gets into the app (batch sync)

Apps never call TenderProcure. Inventory is filled asynchronously:

1. **`services/sync-worker`** runs on a schedule (or `npm run sync:once`).
2. **List job** pages TenderProcure `GET /tenders` for configured portals/state (default portals: Railway, GEM, eproc; state Maharashtra) and upserts into PostgreSQL.
3. **Detail job** enriches newest/stale rows via `GET /tenders/:id` (docs, items, richer fields).
4. **Departments job** refreshes department autocomplete cache (daily by default).
5. **`services/api`** serves search/detail/alerts/profile only from Postgres.
6. Sync bookkeeping lives in `sync_runs`; API `/healthz` and `/api/sync/status` expose recent runs.

Cadence defaults (env-tunable): list ~30 min, detail ~15 min, departments ~daily. Rate limits and `Retry-After` on 429 are respected.

---

## 5. Features (aligned to current product)

### Clients (web + Expo)

- Welcome with Google sign-in, demo login (dev), guest explore
- Two-step onboarding: profile (district, experience) + work categories
- Discover feed with search, quick filters, sub-trade filters, sort (web)
- Tender cards with value / EMD / due / fit score; track from list
- Tender detail: overview/milestones, BOQ, mandatory docs, portal link
- Tracked tenders tab
- Bid pipeline tab (shortlisted stage)
- Alerts tab (closing soon + corrigendum)
- Profile: counts, edit business profile / district, sign out
- Maharashtra district + sector/sub-trade taxonomy from API config

### API (`services/api`)

- Session auth (Google / demo); `/api/me` profile + preferences
- Local tender search & detail (no TenderProcure credentials on API)
- Track toggle; pipeline upsert
- Alerts; sync status; health; client config + taxonomy options
- Serves static web app from the API process in typical local setups

### Sync worker (`services/sync-worker`)

- Independent process: list / detail / departments jobs
- TenderProcure Distribution API credentials stay on the worker only
- Upserts tenders, documents, items; content hash / sync timestamps
- Shared schema via `db/migrations`

### Data model highlights

- `users`, `sessions`, `user_preferences` (categories, sub-trades, districts, alert prefs)
- `tenders` (+ TenderProcure fields, search vector)
- `tender_documents`, `tender_items`
- `user_tracked_tenders` (track + pipeline stage)
- `sync_runs`, `departments_cache`
- `aoc_results` / `aoc_bidders` tables exist for award-of-contract style data (schema present; not a primary user-facing flow in current clients)

---

## 6. Architecture overview

```
┌────────────────────┐         ┌─────────────────────────┐
│  Web (public/)     │  HTTP   │  services/api           │
│  Mobile (Expo)     │ ──────► │  auth, search, track,   │
│                    │         │  pipeline, alerts       │
└────────────────────┘         └───────────┬─────────────┘
                                           │ SQL
                                           ▼
                               ┌─────────────────────────┐
                               │      PostgreSQL 15       │
                               └───────────▲─────────────┘
                                           │ SQL upserts
┌────────────────────┐  HTTPS  ┌───────────┴─────────────┐
│  TenderProcure API │ ◄────── │  services/sync-worker   │
│  (batch only)      │         │  scheduled pull/enrich  │
└────────────────────┘         └─────────────────────────┘
```

| Piece | Role |
| --- | --- |
| **API** | App-facing REST; reads/writes Postgres only; no TenderProcure calls |
| **Sync worker** | Batch ingest + enrich from TenderProcure; own deploy/env |
| **PostgreSQL** | Shared system of record for tenders, users, track/pipeline, sync runs |
| **TenderProcure** | Upstream distribution API; contacted only by the sync worker |

Local entry points (repo root): `npm run start:api`, `npm run start:sync` / `sync:once`, `npm run migrate`. Shared env template: `.env.example`. See also [`services/README.md`](../services/README.md).

---

## Out of scope (current product)

- Submitting bids on government portals from TenderDekho
- Live TenderProcure calls on each app tap
- Production push / WhatsApp digest delivery (prefs exist; alerts UI is in-app)
- Full AOC analytics UX in the current web/mobile clients

---

*Brand: TenderDekho — Maharashtra GovTech e-tender discovery, preference matching, and bid pipeline.*
