# TenderDekho — Implementation Notes

**Status:** First implementation pass — 16 December 2026.
**Scope of this pass:** web user journey (Welcome → onboarding → Discover → guided tour → detail, Tracked,
Pipeline, Alerts, Profile), the REST API behind it, the database schema, and a sync-worker skeleton.

This file records what was actually built, the decisions taken while building it, and every assumption
that still needs confirming. Product scope is defined by [`PRODUCT.md`](PRODUCT.md) and
[`Tender.md`](Tender.md); visual rules by [`DESIGN.md`](DESIGN.md).

---

## 1. Codebase origin

No existing repository was available, so this is a **new codebase** built from the three documents.
It follows the proposed structure in `Tender.md` §8, **not** the paths named in `PRODUCT.md`:

| PRODUCT.md says | Built as | Note |
| --- | --- | --- |
| Web client in `public/`, served by the API process | `apps/web` (Next.js, proxies `/api` to the API) | Follows `Tender.md` §8 technology direction |
| Expo mobile client in `mobile/` | `apps/mobile` (Expo SDK 58, expo-router) | See §11 |
| `services/api`, `services/sync-worker`, `db/migrations` | Same paths | — |
| Root scripts `start:api`, `start:sync`, `sync:once`, `migrate` | Same names | Plus `dev`, `dev:web`, `seed:dev`, `test:e2e` |

`PRODUCT.md` was saved unchanged. Its path references should be updated once this structure is approved.

## 2. Stage status

| Stage | Status |
| --- | --- |
| 1. Inspect repository | Not possible — no repository existed. Built from docs instead. |
| 2. Welcome, auth, guest | Done. Google sign-in is implemented but **untested end-to-end** (see §6). Demo login works in dev. |
| 3. Onboarding | Done. Now **three steps** with a business profile (approved change, Tender.md §4.2): inline validation, preserved values, an optional step 2 with “Skip this step”, and “Skip for now”. |
| 4. Discover dashboard | Done: search, quick filters, district / category / sub-trade, sort, result count, cards, pagination. |
| 5. Guided tour | Done: 10 steps, Next / Back / Skip / Finish, Esc, persistence, replay, mobile layout. |
| 6. Tracked / Pipeline / Alerts / Profile | Done against the API built here. |
| 7. Responsive, accessibility, edge cases | Automated checks pass (see §8). No manual screen-reader audit yet. |
| Mobile app (Expo) | Built: every screen in the mobile brief, EN / मराठी, the tour and all system states. Checked on web builds at phone sizes; **not yet on a device** (see §11). |

## 3. Stack as built

| Layer | Choice | Why |
| --- | --- | --- |
| Monorepo | pnpm workspaces | As proposed in Tender.md |
| Web | Next.js 16 (App Router) + React 19 + TypeScript | As proposed |
| Styling | Tailwind CSS 4, tokens in `apps/web/src/app/globals.css` | Tokens copied exactly from DESIGN.md §3 |
| Components | Hand-built, small (`apps/web/src/components/ui`) | shadcn/ui was only proposed; avoided the extra dependency while the design system is still TBD |
| Icons | `lucide-react` only | DESIGN.md §6 |
| Server state | TanStack Query 5 | As proposed |
| Forms | Plain React state + shared Zod schemas | React Hook Form not needed for two short forms; easy to add later |
| API | Fastify 5 + `pg` | As proposed |
| DB access | Plain SQL + `pg` | Drizzle was only proposed; plain SQL keeps the migrations in `db/migrations` the single source of truth. Revisit if wanted. |
| Database | PostgreSQL (developed on 16; schema uses nothing newer than 15) | PRODUCT.md says 15 |
| Shared code | `packages/shared`: taxonomy, Zod schemas, API types, formatting, tokens | Ready for the Expo app to reuse |
| Tour | Custom component, no library | Needed real DOM targets, mobile layout and persistence control |

## 4. Decisions taken while building (please confirm)

1. **Preference match is blue, not green.** DESIGN.md says green must not imply eligibility. The match
   meter uses Primary blue, is always labelled “preference match”, and its popover says it is not an
   eligibility check. Green is used for “Open” and “Tracked”.
2. **Status text uses the Dark colour shades.** Secondary and Tertiary Default fail text contrast on white
   (2.3:1 and 3.8:1). Default shades are kept for fills, dots and icons.
3. **Stand-ins for TBD neutrals.** Border & Line uses Primary Lighter `#E3ECFD`; the app background uses
   Primary Lightest `#F1F6FE`. Replace them in `globals.css` (`--color-line`, `--color-canvas`) when confirmed.
4. **Typography is the system UI font stack**, because DESIGN.md leaves the font as TBD. Sizes come from
   Tailwind's default scale.
5. **Radius and layout:** now set by the approved visual layout language (DESIGN.md §13a): 24 px cards, pill buttons, 16 px controls.
6. **Lucide names:** current Lucide versions use `Funnel`, `TriangleAlert` and `CircleCheck` for DESIGN.md's
   `filter`, `alert-triangle` and `check-circle`. All mapped icons were checked against the installed package.
7. **Logo:** a placeholder wordmark (Lucide `Landmark` icon + “TenderDekho”). No logo asset was supplied.
8. **Discover shows open tenders only.** Closed and cancelled tenders are excluded from Discover. They remain
   reachable from Tracked, Alerts and direct links, where they show a closed or cancelled banner.
9. **Untracking a pipeline tender removes it from the pipeline** (one row holds both). A confirmation dialog
   warns first. There is no separate “remove from pipeline” endpoint because none is documented.
10. **Guests can see Alerts**; PRODUCT.md only restricts track, pipeline and preferences.
11. **Fit % sort** is disabled until the user has saved preferences.
12. **Business profile validation is format-only.** GSTIN is uppercased and its check digit verified; Udyam
    must match `UDYAM-XX-00-0000000`; the PIN code must be a Maharashtra one (40–44). Nothing is checked against
    GST, Udyam or DPIIT systems, and the UI says so.
13. **WhatsApp consent** is off by default, needs a mobile number, and is stored with `whatsapp_consent_at`.
    The timestamp is kept while consent stays on and cleared when it is withdrawn. Nothing is sent.
14. **“My range” value filter** on Discover uses the profile's preferred value range. Tenders without a stated
    value are hidden while it is on, and the page says so.
15. **Profile completion card** (green highlight) counts 4 sections: business details, registrations,
    capacity, work preferences. It is shown until all are filled in; registrations and capacity remain optional.

## 5. Assumptions that need confirming

### Preference-match formula (PROVISIONAL)
No formula has been approved (Tender.md §9, §13). The formula built here lives in one place,
`services/api/src/tenders-sql.ts` (`MATCH_WEIGHTS`):

- category 50, district 30, sub-trade 20;
- a criterion only counts if the user has set it; the result is normalised to 0–100;
- “district” means the user's home district plus any extra preferred districts.

### Data fields (ASSUMED until the TenderProcure mapping is known)
Marked `ASSUMED` in `db/migrations/001_init.sql`:
- `category` and `sub_trades` on tenders, using the taxonomy slugs;
- `milestones` as JSON `[{label, at}]`;
- `corrigendum_count`, `latest_corrigendum_at`, `latest_corrigendum_note` — the alerts feed and corrigendum
  banner depend on these;
- `source_status` values `cancelled` / `withdrawn`.

### Taxonomy
`packages/shared/src/taxonomy.ts`, served through `GET /api/config`:
- 36 Maharashtra districts, using current official names (Ahilyanagar, Chhatrapati Sambhajinagar, Dharashiv);
- 8 categories from PRODUCT.md;
- sub-trades limited to those named in PRODUCT.md §3. This list is almost certainly incomplete.

### Alert windows
“Closing soon” means closing within 3 days; corrigenda are shown for 14 days. Both can be changed with
`ALERT_CLOSING_SOON_DAYS` and `ALERT_CORRIGENDUM_LOOKBACK_DAYS`. Alerts have no read/unread state, because
that needs a new table and isn't in the documented data model.

## 6. Not implemented / pending

| Item | Why |
| --- | --- |
| TenderProcure list / detail / departments jobs | The API's auth header, parameters and response shape aren't documented. The worker skeleton schedules the jobs, handles 429 / `Retry-After` and records `sync_runs`, but each job records a clear failure instead of pretending to sync. |
| Google sign-in, end to end | Implemented with Google Identity Services and server-side ID-token verification (`google-auth-library`). Not tested: it needs a `GOOGLE_CLIENT_ID`, and this build environment can't reach `accounts.google.com`. Without a client ID the button is shown disabled with an explanation. |
| Mobile Google sign-in, `/auth/mobile/start` | The mobile app is built (§11), but Google sign-in there needs an API change (a native ID-token or bearer-session flow). Agreed: demo login only for now; the button is shown disabled with an explanation. |
| Department autocomplete | Table exists; there's no endpoint or UI yet. |
| Push / SMS / WhatsApp alerts | Out of scope (PRODUCT.md). Preferences are saved and the UI says delivery isn't available. |
| More pipeline stages | Only `shortlisted` (DB check constraint and UI). |
| Business-profile retention and privacy policy | GSTIN, Udyam, turnover and address are business data stored in plain columns. No retention period, export or deletion flow is defined yet. This needs a decision before production. |
| Unit / integration test suites | Only the Playwright journey script exists so far. |
| Deployment, monitoring, backups | Not started (Milestone 6). |

## 7. Guided tour

- **Steps:** `apps/web/src/components/tour/steps.ts`. The copy is exactly as briefed. Targets are real
  elements marked `data-tour="…"`.
- **Autostart:** signed in, `onboardingComplete` true, no saved tour state, on Discover, once per browser
  session. Never for guests.
- **Persistence:** `user_preferences.ui.tour = {status: completed|skipped, version, at}` via `PATCH /api/me`,
  so it follows the user across devices. `localStorage` is a fallback for guests or a failed save; that
  fallback is per-browser, so the autostart could reappear on another device.
- **Resume:** the current step is kept in `sessionStorage`. Leaving Discover pauses the tour, and
  “Take a tour” resumes it. Profile → “Replay tour” starts from step 1.
- **Layout:** positions are measured, never hardcoded, and recomputed on resize, scroll and element
  resize. Off-screen targets are scrolled into view first. Targets taller than the screen (a tender card on
  a phone) are scrolled to the top and the spotlight is clipped so the tooltip never covers it. A step whose
  target is missing (no results, no preferences) shows centred with an explanation instead of breaking.
- **Accessibility:** `role="dialog"`, focus moves into the tooltip and is trapped there, Esc skips, focus is
  restored on close, and the step number is announced. Reduced-motion turns off the smooth scrolling and
  transitions.
- **Bump `TOUR_VERSION`** to show a changed tour to users who have already completed it.

## 8. Verification

`node scripts/e2e.mjs` needs the API, the web app and seeded fixtures running. It runs 85 checks across
desktop (1366×860), iPhone 13 and a reduced-motion context, all passing as of this pass:

- the welcome screen and the guest sign-in prompt;
- 3-step onboarding: required-field, PIN, GSTIN checksum and value-range validation; preserved values; WhatsApp
  consent off by default; the whole business profile stored in one save;
- the “My range” value filter, Profile section saves (Udyam uppercased) and a stable consent timestamp;
- the tour starting, all 10 steps fitting inside the viewport on desktop and mobile, Back / Skip / Esc /
  Finish, persistence, and no restart after a refresh;
- search, quick filters, district filter, no-results state and Fit % sort;
- tracking, detail tabs, adding to the pipeline, and the Pipeline, Tracked and Alerts pages;
- closed and unknown-tender states;
- no horizontal overflow on mobile and no console errors.

Screenshots are written to `scripts/screenshots/` (git-ignored).

## 9. Development fixtures

`pnpm seed:dev` loads 16 **sample** tenders. They have `is_dev_fixture = true`, source portal
`dev-fixture`, `DEV-FIX-` ids, “(sample)” in the authority name and no source URL. They include
deliberately missing fields, one closed tender, one cancelled tender and two with corrigenda. The UI shows a
“Development sample data” banner and a “Sample data” badge for them. The seed refuses to run when
`NODE_ENV=production`.

## 10. Static demo build (artifact)

`pnpm build:demo` writes `apps/web/demo/dist/` (index.html, app.js, app.css): the same React components,
with three swaps so the app runs without a server:
- `next/link` and `next/navigation` → a hash router (`#discover`, `#tender-dev-fix-0001`); filters are kept in memory;
- `@/lib/api` → `demo/mock-api.ts`, an in-browser copy of the API rules over the dev fixtures. It reuses the
  shared Zod schemas and the same provisional match weights, and keeps the demo user's state in localStorage;
- Google sign-in is shown as not configured; the demo account is the only way in.

The demo is for showing and reviewing the journey only. The real app always uses `services/api`.

## 11. Mobile app (`apps/mobile`)

React Native + Expo SDK 58 + TypeScript, with expo-router (file routes under `apps/mobile/app`),
TanStack Query, `lucide-react-native` icons and Noto Sans / Noto Sans Devanagari. It uses the existing REST
API and session cookie, and adds no backend or API endpoints.

**Flow.** Welcome → guest or demo sign-in → the same 3-step onboarding as web → Home → guided tour →
normal use. Bottom navigation: Home, Search, Services, Profile. Alerts sit behind the header bell.
Saved tenders (Tracked / Bid Pipeline toggle) live inside Profile, not in the bottom bar. Home's category
tiles are navigation, not filters: each opens that category's own page (open-tender count, sub-trade
pills, newest open tenders, link to Search with more filters). Services opens the same page. The category
page is a bottom sheet over the screen it came from (`src/components/ui/RouteSheet.tsx`, route registered as
`transparentModal`): it slides up to 78% of the screen, goes full screen on the first scroll, and slides down on
Close, Android back, Escape (web), a tap on the dimmed backdrop or a drag down on the handle. Reduce-motion skips
the animation. Other inner screens (tender detail, Saved, Alerts, profile sections) keep the app header (logo,
language switch, bell; no avatar, Profile is in the tab bar) with a small Back button under it.

**Decisions agreed for this pass**

| Topic | Decision |
| --- | --- |
| Auth | Demo login only (dev, `ALLOW_DEMO_LOGIN=true`, never in production). “Continue with Google” is shown disabled with an explanation. No bearer-token API change. |
| Session | The API's httpOnly `td_session` cookie, kept by the native cookie jar (`credentials: 'include'`). Native requests send no `Origin`, so the CSRF origin check passes them. |
| Categories | The 8 API categories (civil, transport, electrical, plumbing, facilities, agriculture, it, supply). Painting and vehicle hiring are not in the taxonomy, so they aren't shown. |
| Onboarding | Same 3 steps and validation as web, from shared code (`packages/shared/src/profile-form.ts`, moved out of the web app). |
| Tour state | Stored separately as `preferences.ui.mobileTour` (the steps differ from web), with an AsyncStorage fallback. 9 steps; Android back / Esc skips; reduced motion respected. |
| Language | Full EN / मराठी from `src/i18n/en.ts` and `mr.ts`. Marathi uses Latin digits so amounts and dates match source documents. Tender titles, IDs, authorities and documents are never translated. For signed-in users the choice is saved as `business.preferredLanguage`. |

**Needs confirming**

- **Marathi copy needs a native speaker's review** (`apps/mobile/src/i18n/mr.ts`, `taxonomy.ts`).
- **No “tender type” field** exists in the data, so the detail and filters don't show one.
- **No app icon or splash artwork** yet. Expo defaults are used; bundle ID `app.tenderdekho.dev` is a placeholder.
- **Dev networking.** The app finds the API at `http://<Expo host>:4000`. On a phone, plain HTTP to a LAN IP works in
  Expo Go and dev builds; production needs HTTPS and `EXPO_PUBLIC_API_URL`.

**Verification**

- `tsc --noEmit` is clean, and `expo export` builds Android, iOS (Hermes bytecode) and web bundles.
- `scripts/mobile-e2e.mjs` runs 46 checks on the web build at Pixel 7 and iPhone SE sizes against the real API, all
  passing: welcome, Google disabled, guest browsing and sign-in prompt, category filter, Marathi switch in place,
  demo sign-in, onboarding validation and completion, the tour (Next / Back / Finish, no restart), tracking,
  pipeline, alerts, Services → Search, a Profile section save with GSTIN checksum rejection, no horizontal overflow
  (including Marathi on iPhone SE), sign-out, and no page errors.
- **Not yet tested on a physical Android or iOS device or emulator** (none available in this environment). Native-only
  behaviour still needs a device: safe areas and notches, keyboard avoidance, Android back, the native cookie jar,
  VoiceOver / TalkBack, and font scaling.

