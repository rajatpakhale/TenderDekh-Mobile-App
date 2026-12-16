# TenderDekho --- Product & Technical Foundation

> **Purpose:** This is the primary context and instruction file for
> Claude when working on TenderDekho. Read this file before proposing
> product changes, designing experiences, modifying architecture, or
> writing code.
>
> **Document status:** Working baseline --- 16 December 2026.
>
> **Source of truth:** The uploaded `PRODUCT.md` is the current product
> specification. This `Tender.md` consolidates its product baseline with
> the technical direction discussed so far. Where a decision is still
> pending, it is explicitly marked as pending rather than treated as
> final.

### Related documents

  -----------------------------------------------------------------------
  Document                  Covers                     Status
  ------------------------- -------------------------- ------------------
  [`PRODUCT.md`](PRODUCT.md) Current product          Source of truth
                            specification, user flows  for product scope
                            and API endpoints

  `Tender.md` (this file)   Product baseline and       Working baseline
                            technical direction

  [`DESIGN.md`](DESIGN.md)  Design system: colour,     Initial design
                            spacing, icons (Lucide),   baseline
                            component inventory,
                            accessibility, X-Ray UI
                            workflow

  [`IMPLEMENTATION_NOTES.md`](IMPLEMENTATION_NOTES.md)
                            What has been built,       First implementation
                            decisions taken and open   pass
                            assumptions

  `TECH_ARCHITECTURE.md`    Technical architecture     Not yet written

  `API.md`                  API contracts              Not yet written
  -----------------------------------------------------------------------

**Precedence:** `PRODUCT.md` decides product scope and behaviour.
`DESIGN.md` decides visual and interaction design. If they conflict,
report the conflict instead of picking one.

------------------------------------------------------------------------

## 1. Product at a glance

**Product name:** TenderDekho\
**Product category:** Maharashtra-focused GovTech e-tender discovery and
procurement-intelligence platform.\
**Primary audience:** Contractors and suppliers operating in
Maharashtra.\
**Core value:** Help users discover relevant open government tenders,
understand the opportunity, track important notices and deadlines, and
organise shortlisted work in a lightweight bid pipeline.

### Product positioning

TenderDekho helps contractors and suppliers find relevant open
government tenders in Maharashtra without manually hunting across
multiple procurement portals.

The product focuses on:

-   Tender discovery.
-   Preference-aware tender matching.
-   Tender details and supporting information.
-   Tracking and shortlisting.
-   Lightweight bid pipeline management.
-   In-app alerts for closing-soon deadlines and corrigenda.

**Important product boundary:** TenderDekho is a tender discovery,
matching and personal pipeline product. It is **not** a government
bid-submission portal. Users complete official submissions on the source
portal, such as GeM, Railway/IREPS or e-proc.

------------------------------------------------------------------------

## 2. Problem being addressed

Government procurement information is fragmented across multiple
portals. Tender notices can differ in structure, closing dates can
change through corrigenda, and contractors or suppliers spend time
scanning listings that may not be relevant to their location, trade or
experience.

TenderDekho addresses these problems:

1.  **Discovery noise:** Multiple portals and inconsistent search make
    it difficult to focus on relevant districts and trades.
2.  **Missed deadlines:** Closing dates and corrigenda can be easy to
    overlook.
3.  **Lack of personal context:** Generic tender lists do not reflect a
    contractor's categories, district or experience.
4.  **Weak handoff into bidding:** Useful notices are difficult to
    organise into a personal shortlist or pipeline.

The product centralises Maharashtra-scoped tender data in one
application feed, with preferences, tracking, pipeline and in-app
alerts.

------------------------------------------------------------------------

## 3. Target users

The current product specification identifies these user groups:

  -----------------------------------------------------------------------
  Persona                             Primary need
  ----------------------------------- -----------------------------------
  Civil / infrastructure contractors  District-scoped civil and
  (PWD, roads, buildings, water)      infrastructure tenders; value and
                                      EMD at a glance; tracking and
                                      pipeline for active bids

  MSME / Class contractors            Fewer portals to check; category
                                      onboarding; high-value and local
                                      filters; relevant MSME/startup
                                      exemption information when
                                      available in synced data

  Railway / goods suppliers           Railway and GeM-style notices in
                                      one feed; search by
                                      authority/title; document and item
                                      details when enriched

  Electrical / solar / facilities     Sector and sub-trade filters such
  vendors                             as power, HVAC, maintenance,
                                      IT/surveillance and supply

  Transport / fleet operators         Transport and heavy-fleet category
                                      matching; deadline alerts
  -----------------------------------------------------------------------

**Primary geography:** Maharashtra.\
**Default state:** `maharashtra` (`DEFAULT_STATE`; sync configuration
uses `SYNC_STATE=maharashtra`).

Guest browsing is allowed. Tracking, pipeline and saved preferences
require sign-in.

------------------------------------------------------------------------

## 4. Product experience and user flows

### 4.1 Welcome and authentication

Supported entry paths:

-   Continue with Google.
-   Demo contractor account in non-production environments only, when
    `ALLOW_DEMO_LOGIN=true`.
-   Explore without signing in.

Guest users can access Discover, but cannot persist tracking, pipeline
or preferences.

After sign-in: - If `onboardingComplete` is false, take the user through
onboarding. - Otherwise, take the user to Discover.

### 4.2 Onboarding --- profile and work preferences

**Step 1: Profile** - Confirm or edit full name. - Email is read-only
and comes from Google authentication. - Optional WhatsApp/mobile
number. - Select Maharashtra district. - Optional taluka on web. -
Select experience band: `<1`, `1-3`, `3-5`, `5+`.

**Step 2: Work categories** - Select one or more work categories, such
as civil, transport, electrical, plumbing, facilities, agriculture, IT
and supply. - Users can refine sub-trades later through "All Categories
& Sub-trades". - Save district and category preferences and set
`onboardingComplete: true`.

Users can later edit their profile and preferences.

> **Change approved 16 Dec 2026: three-step onboarding with a business profile.**
> Sign-in stays Google-only. Onboarding now collects the details a contractor
> needs for this kind of app:
>
> 1. **Your business** (required): the Step 1 profile fields above, plus firm
>    name, firm type, optional designation, address and Maharashtra PIN code.
> 2. **Registrations & capacity** (optional; can be skipped): GSTIN, Udyam
>    number, DPIIT startup status (Yes / No / Not sure), contractor
>    registration, turnover band, largest completed government contract
>    band, and a preferred tender-value range. Only the format is checked
>    (GSTIN checksum, Udyam pattern). Nothing is verified with government
>    systems, and none of it is an eligibility check.
> 3. **Work preferences & notifications**: categories and sub-trades as
>    above; WhatsApp consent (off by default, needs a mobile number, and
>    stored with a timestamp, though delivery is not built); preferred
>    language for future messages.
>
> The preferred value range feeds an optional "My range" value filter on
> Discover. Stored in `business_profiles` (`db/migrations/002_business_profile.sql`).

### 4.3 Discover, search and filters

Discover loads tender records from the local PostgreSQL database through
the application API.

Search fields include: - Tender title. - Authority. - Location. - Tender
ID.

Current quick filters: - Opened Today. - Last 7 Days. - High Value (₹10
Cr+).

Other filtering and sorting: - District filter. - Sub-trade
multi-select. - Newest. - Closing soon. - Value. - Fit percentage.

Tender cards can show: - Authority. - District. - Tender title. -
Estimated value. - EMD. - Due date. - Fit percentage. - Track action. -
View Details action.

Signed-in user preferences can bias matching/fit scoring.

### 4.4 Tender detail

The tender detail view can include:

-   Deadline banner.
-   Authority and location.
-   NIT / tender ID.
-   Estimated value, EMD and fee.
-   Eligibility/fit summary when criteria are available.
-   Overview and dates, including milestones.
-   BOQ and quantities.
-   Mandatory documents.
-   Track/untrack action.
-   Add to Bid Pipeline action.
-   Link to the official source portal.

Documents and line items depend on enriched sync data being available.

### 4.5 Tracking and bid pipeline

-   Tracking bookmarks a tender and makes it available in the Tracked
    area.
-   Adding a tender to the Bid Pipeline sets `in_pipeline` and defaults
    the stage to `shortlisted`; it also tracks the tender.
-   Pipeline lists pipeline-only tenders for active bid work.
-   Profile displays tracked and pipeline counts.
-   These actions require authentication. Guests should be prompted to
    sign in.

**Current scope:** The documented pipeline has a `shortlisted` default
stage. Additional stages such as evaluating, preparing documents,
submitted, won or lost are possible future ideas, not confirmed
requirements.

### 4.6 Alerts

The Alerts area currently displays: - Corrigendum notices. -
Closing-soon deadlines.

Tapping an alert opens the related tender detail.

Preference flags exist for closing-soon alerts, corrigendum alerts and
WhatsApp digest in `user_preferences.alerts`. The current clients
primarily render an in-app alerts feed. Production push/SMS/WhatsApp
delivery is not part of the current live path.

------------------------------------------------------------------------

## 5. Product scope and exclusions

### Included in the current product baseline

-   Welcome and Google sign-in.
-   Development-only demo login.
-   Guest Discover experience.
-   Two-step profile and work-preference onboarding.
-   Discover feed.
-   Search, quick filters, district and sub-trade filters.
-   Sorting on web.
-   Tender cards with value, EMD, due date and fit score.
-   Tender detail with overview/milestones, BOQ and mandatory documents
    when available.
-   Tracked tenders.
-   Bid pipeline with shortlisted stage.
-   In-app alerts for closing soon and corrigenda.
-   Profile and preference management.
-   Maharashtra district and sector/sub-trade taxonomy from API
    configuration.

### Explicitly out of scope for the current product

-   Submitting government bids from TenderDekho.
-   Live TenderProcure API calls on every application interaction.
-   Production push notifications or WhatsApp digest delivery.
-   Full Award of Contract (AOC) analytics experience in current
    web/mobile clients.

Do not silently add excluded capabilities to the MVP. Propose them
separately with rationale and impact.

------------------------------------------------------------------------

## 6. Data ingestion and TenderProcure integration

The application clients do **not** call TenderProcure directly.

Tender inventory is populated asynchronously by a separate batch sync
worker.

### Sync process

1.  `services/sync-worker` runs on a schedule or through
    `npm run sync:once`.
2.  The list job pages TenderProcure `GET /tenders` for configured
    portals and state. Default portals: Railway, GEM and eproc. Default
    state: Maharashtra.
3.  Tender records are upserted into PostgreSQL.
4.  The detail job enriches newest or stale records through
    `GET /tenders/:id`, including documents, items and richer fields.
5.  The departments job refreshes the department autocomplete cache.
6.  `services/api` serves search, detail, alerts and profile data from
    PostgreSQL only.
7.  Sync bookkeeping is stored in `sync_runs`; `/healthz` and
    `/api/sync/status` expose health and recent sync runs.

Default cadence, configurable through environment variables: - Listing
sync: approximately every 30 minutes. - Detail enrichment: approximately
every 15 minutes. - Department refresh: approximately daily.

The sync process must respect rate limits and `Retry-After` responses on
HTTP 429.

### Credential boundary

TenderProcure Distribution API credentials belong only in the sync
worker's environment. Never expose them in: - Web client code. - Mobile
client code. - Public environment variables. - Client-side network
requests.

### Data reliability considerations

Treat tender data freshness and correctness as product-critical. Design
and implementation should account for: - Sync failures and retries. -
Stale records. - Changed closing dates. - Corrigenda. - Cancelled or
withdrawn tenders, when source data provides that status. - Missing or
partially enriched documents/items. - Duplicate or changed source
records.

Do not imply that data is real-time unless the source and sync behaviour
substantiate that claim. Where appropriate, expose last-updated
information and graceful unavailable-data states.

------------------------------------------------------------------------

## 7. Existing architecture baseline

The current product specification describes:

-   Web client in `public/`.
-   Expo mobile client in `mobile/`.
-   Shared REST API in `services/api`.
-   Independent sync worker in `services/sync-worker`.
-   PostgreSQL 15 as the shared system of record.
-   Shared database schema and migrations in `db/migrations`.

### Architecture principle

The application API reads and writes PostgreSQL. The sync worker
independently ingests and enriches data from TenderProcure and upserts
it into PostgreSQL.

This separation is intentional: - App API: user-facing application
operations. - Sync worker: external data ingestion and enrichment. -
PostgreSQL: central system of record. - TenderProcure: upstream data
provider, accessed by the worker only.

The current product spec lists these data model areas: - `users` -
`sessions` - `user_preferences` - `tenders` - `tender_documents` -
`tender_items` - `user_tracked_tenders` - `sync_runs` -
`departments_cache` - `aoc_results` - `aoc_bidders`

AOC tables exist in the schema but do not represent a primary
user-facing flow in the current clients.

------------------------------------------------------------------------

## 8. Proposed technology direction

The following is the recommended direction discussed for the product. It
is a **proposal to validate against the existing repository and
implementation**, not proof that every technology is already in use.

### Technology stack proposal

  -----------------------------------------------------------------------
  Layer                   Proposed technology     Intended use
  ----------------------- ----------------------- -----------------------
  Web                     React + Next.js +       Desktop-first web
                          TypeScript              application

  Mobile                  React Native + Expo +   Android and iOS
                          TypeScript              applications

  Shared language         TypeScript              Frontend, backend and
                                                  shared packages

  Backend                 Node.js + Fastify       REST API

  Database                PostgreSQL 15+          Application and tender
                                                  data

  Database access         Drizzle ORM (proposed)  Typed schema, queries
                                                  and migrations

  Server state            TanStack Query          API fetching, caching
                                                  and invalidation

  Forms                   React Hook Form + Zod   Form state and
                                                  validation

  Web UI                  Tailwind CSS +          Web component system
                          shadcn/ui (proposed)    

  Mobile UI               React Native Paper      Native mobile
                          (proposed starting      components
                          point)                  

  Icons                   Lucide (`lucide-react`, Icons on web and
                          `lucide-react-native`)  mobile; confirmed in
                          --- selected            `DESIGN.md` §6

  Authentication          Google OAuth 2.0 /      Google sign-in and
                          OpenID Connect          session creation

  Background processing   Separate Node.js sync   Tender ingestion and
                          worker                  enrichment

  File storage            S3-compatible object    User uploads or managed
                          storage, if needed      files

  Web hosting             Vercel (proposed)       Next.js deployment

  Mobile delivery         Expo EAS Build / Submit App builds and store
                                                  delivery

  API/worker hosting      Managed Node.js hosting Long-running API and
                          or cloud infrastructure worker processes

  Source control          Git + GitHub            Version control and
                                                  collaboration

  Monorepo tooling        pnpm workspaces         Shared packages and
                          (proposed)              dependency management
  -----------------------------------------------------------------------

### Important frontend decision

Use: - **Next.js for the web application.** - **React Native + Expo for
mobile applications.**

Do not force all web and mobile UI into one codebase merely to maximise
code sharing. Share data contracts, validation, API clients, business
logic and design tokens where appropriate. Keep platform-specific UI and
interactions where they provide a better experience.

Expo Router may be used for mobile navigation. The choice of web routing
should remain aligned with the selected Next.js architecture.

### Proposed repository organisation

A possible monorepo structure:

``` text
tenderdekho/
├── apps/
│   ├── web/                 # Next.js web application
│   └── mobile/              # Expo / React Native application
├── services/
│   ├── api/                 # Node.js + Fastify REST API
│   └── sync-worker/         # TenderProcure batch ingestion
├── packages/
│   ├── shared-types/        # Shared TypeScript types
│   ├── validation/          # Shared Zod schemas
│   ├── api-client/          # Typed API client
│   ├── business-logic/      # Shared non-UI logic
│   └── design-tokens/       # Shared design tokens
├── db/
│   └── migrations/
├── docs/
│   ├── PRODUCT.md
│   ├── Tender.md
│   ├── DESIGN.md            # Design system foundation
│   ├── TECH_ARCHITECTURE.md
│   └── API.md
├── .env.example
├── package.json
└── pnpm-workspace.yaml
```

This is a proposed target structure. Inspect the actual repository
before moving, renaming or replacing existing folders. Preserve working
code and existing conventions unless a migration is explicitly planned.

------------------------------------------------------------------------

## 9. Search and matching strategy

### Search

Start with PostgreSQL full-text search and suitable indexes for: -
Tender title. - Authority. - Tender ID. - Location. - Relevant keywords
and categories.

Do not introduce a separate search engine such as Elasticsearch in the
MVP without evidence that PostgreSQL search cannot meet the product's
requirements.

### Preference matching

Start with transparent, rule-based matching rather than introducing an
AI/LLM dependency.

Potential matching inputs: - User's selected work categories. -
Sub-trades. - District. - Tender location. - Tender value range, if
available and configured. - Experience or eligibility criteria, when
structured data is available.

**No final fit-score formula or weights have been approved.** Any
example weights must be treated as illustrative until validated with the
client and real tender examples.

### Distinguish relevance from eligibility

-   **Preference match:** How closely a tender aligns with a user's
    stated interests and preferences.
-   **Eligibility assessment:** Whether the business satisfies the
    actual requirements in the tender notice.

Never present a preference fit score as proof that a user is eligible to
bid. If eligibility information is incomplete, communicate that
limitation clearly.

------------------------------------------------------------------------

## 10. UX and product principles

Claude must follow these principles when proposing or implementing
product experiences:

1.  **Design around contractor tasks.** Help users discover, understand,
    shortlist and track opportunities.
2.  **Prioritise relevance over volume.** A large tender feed is not
    useful if users cannot find opportunities relevant to their trade
    and district.
3.  **Make critical information scannable.** Tender title, authority,
    location, estimated value, EMD and closing date should be easy to
    locate.
4.  **Make dates and changes trustworthy.** Treat closing dates,
    corrigenda and data freshness as important information.
5.  **Explain matching.** Do not show an unexplained percentage as if it
    were an authoritative eligibility decision.
6.  **Support incomplete data.** Documents, BOQ, eligibility and other
    enriched fields may not always be available.
7.  **Respect guest boundaries.** Allow discovery without sign-in;
    request authentication when users try to save persistent personal
    data or use protected features.
8.  **Use platform-appropriate patterns.** Desktop can support dense
    tables and advanced filters; mobile should prioritise readable
    cards, focused filters and accessible touch targets.
9.  **Design states, not just happy paths.** Include loading, empty,
    error, stale-data, partial-data, offline and permission states where
    relevant.
10. **Do not invent product behaviour.** Clearly label proposed features
    and ask for confirmation before treating them as requirements.

------------------------------------------------------------------------

## 11. Security, privacy and operational principles

-   Keep API secrets and TenderProcure credentials on the server.
-   Validate all client input on the server.
-   Use secure session handling and appropriate cookie/token protections
    for each platform.
-   Enforce authorisation for tracked tenders, pipeline and profile
    data.
-   Do not expose one user's private preferences or pipeline to another
    user.
-   Keep production and development authentication paths separate.
-   Demo login must never be enabled in production.
-   Use environment variables for secrets and environment-specific
    configuration.
-   Log sync runs and failures without leaking secrets or unnecessary
    personal data.
-   Apply database migrations deliberately and preserve data.
-   Add rate limiting and abuse protection to authentication and
    sensitive API endpoints.
-   Define retention and privacy practices for user profile and contact
    information before production launch.

------------------------------------------------------------------------

## 12. Things deliberately not introduced in the MVP

Do not add these technologies or capabilities by default:

  -----------------------------------------------------------------------
  Item                                Current direction
  ----------------------------------- -----------------------------------
  Microservices                       Prefer a modular backend initially

  Kubernetes                          Not needed without a demonstrated
                                      operational requirement

  Elasticsearch                       Start with PostgreSQL search

  Redis                               Add only when caching, coordination
                                      or queue requirements justify it

  LLM/AI matching                     Defer until data quality and
                                      rule-based matching are established

  Separate analytics warehouse        Defer until reporting needs justify
                                      it

  GraphQL                             REST API is the current direction

  In-app bid submission               Explicitly out of scope
  -----------------------------------------------------------------------

These are not permanent prohibitions. Revisit them only when a specific
product or technical requirement justifies the added complexity.

------------------------------------------------------------------------

## 13. Decisions still pending

Do not assume the following have been finalised:

1.  Whether web and mobile launch together or in phases.
2.  Whether Android is prioritised over iOS.
3.  Whether development is solo, by a small team or by an agency.
4.  Whether the existing backend is retained as-is, incrementally
    improved or substantially refactored.
5.  Whether the proposed monorepo structure replaces the current
    repository structure.
6.  Final hosting provider and infrastructure costs.
7.  Final authentication/session implementation details.
8.  Final design system and mobile component library. *(Icon family
    is decided: Lucide. Colours, touch targets and spacing have an
    initial baseline in `DESIGN.md`. Typography, radius, elevation,
    breakpoints, dark mode and the remaining neutral colours are
    still open; see `DESIGN.md` §14.)*
9.  Exact preference-fit scoring formula.
10. Future bid pipeline stages.
11. Production push, WhatsApp or email notification delivery.
12. Subscription, pricing or other business model.
13. Any AI-assisted tender analysis or eligibility capabilities.

When these decisions affect an implementation, identify the dependency
and ask for confirmation rather than silently choosing.

------------------------------------------------------------------------

## 14. Suggested implementation sequence

Use this as a planning sequence, not a claim that the work has already
been completed.

### Milestone 1 --- Foundation

-   Inspect the current repository and running application.
-   Confirm the existing framework and dependency versions.
-   Confirm environment setup and Git workflow.
-   Review database schema and migrations.
-   Establish shared TypeScript conventions.

### Milestone 2 --- Backend and data integration

-   Validate authentication.
-   Validate PostgreSQL schema and API contracts.
-   Verify TenderProcure sync worker.
-   Verify list, detail and department sync jobs.
-   Add sync observability and failure handling.

### Milestone 3 --- Web application

-   Welcome and authentication.
-   Profile and work-preference onboarding.
-   Discover, search and filters.
-   Tender detail.
-   Tracking.

### Milestone 4 --- Mobile application

-   Expo app foundation.
-   Authentication and onboarding.
-   Discover and focused mobile filters.
-   Tender detail.
-   Tracking.

### Milestone 5 --- Personal workflows

-   Bid pipeline.
-   Alerts.
-   Preference matching.
-   Profile management.
-   Edge cases and empty/error states.

### Milestone 6 --- Production readiness

-   Functional and integration tests.
-   Security review.
-   Performance and accessibility checks.
-   Data quality and sync validation.
-   Monitoring, backups and deployment.
-   Release preparation.

------------------------------------------------------------------------

## 15. Instructions for Claude

When working on TenderDekho:

1.  Read this `Tender.md` before starting a task.
2.  Treat the current `PRODUCT.md` and actual repository implementation
    as important source material. If they conflict, report the
    discrepancy instead of silently rewriting the product.
3.  Inspect the existing codebase before proposing migrations or
    replacing technologies.
4.  Preserve the established product boundary: TenderDekho discovers,
    matches, tracks and organises tenders; official source portals
    handle bid submission.
5.  Separate confirmed requirements, existing implementation, proposed
    improvements and unresolved decisions.
6.  Do not invent APIs, source data fields, tender records, user
    research, customer feedback or business metrics.
7.  Do not expose TenderProcure credentials or other secrets to clients.
8.  Prefer small, testable implementation steps over large unverified
    rewrites.
9.  Explain important technical decisions, trade-offs and operational
    implications.
10. For UI work, read [`DESIGN.md`](DESIGN.md) first. Use its tokens,
    Lucide icons and component inventory, treat its TBD values as
    unresolved, and consider web and mobile behaviour separately while
    keeping product terminology consistent.
11. Include loading, empty, error, partial-data and stale-data states in
    relevant workflows.
12. Update the relevant technical/product documentation when an approved
    decision changes the baseline.
13. Before making destructive database, repository or deployment
    changes, explain the impact and request approval.
14. If a requirement is unclear, state the assumption and ask only the
    essential clarification question.

### Required response format for substantial tasks

When proposing or implementing a substantial feature, provide:

-   **Understanding:** What user/business problem is being addressed?
-   **Current baseline:** What already exists?
-   **Proposal:** What will change?
-   **UX impact:** How will the user experience change?
-   **Technical approach:** Which components, APIs and data structures
    are involved?
-   **Trade-offs and risks:** What could go wrong?
-   **Implementation plan:** Small, verifiable steps.
-   **Validation:** How will we know it works?

------------------------------------------------------------------------

## 16. One-line product definition

**TenderDekho is a Maharashtra-focused GovTech platform that helps
contractors and suppliers discover relevant government tenders, match
opportunities to their work preferences, track notices and deadlines,
and manage shortlisted opportunities in a personal bid pipeline.**
