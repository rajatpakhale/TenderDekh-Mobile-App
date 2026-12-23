-- TenderDekho initial schema.
-- Tables follow the data model listed in docs/PRODUCT.md §5.
-- Columns marked "ASSUMED" are placeholders until the TenderProcure field
-- mapping is confirmed (see docs/IMPLEMENTATION_NOTES.md).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------- users
CREATE TABLE users (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub           text UNIQUE,
  email                text NOT NULL UNIQUE,
  full_name            text,
  phone                text,
  district             text,
  taluka               text,
  experience_band      text CHECK (experience_band IN ('<1', '1-3', '3-5', '5+')),
  onboarding_complete  boolean NOT NULL DEFAULT false,
  is_demo              boolean NOT NULL DEFAULT false,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  text NOT NULL UNIQUE,          -- sha256 of the cookie token; raw token is never stored
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE user_preferences (
  user_id     uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  categories  text[] NOT NULL DEFAULT '{}',
  sub_trades  text[] NOT NULL DEFAULT '{}',
  districts   text[] NOT NULL DEFAULT '{}',
  alerts      jsonb  NOT NULL DEFAULT '{"closingSoon": true, "corrigendum": true, "whatsappDigest": false}',
  -- Client UI state that must follow the user across devices, e.g. guided-tour status.
  ui          jsonb  NOT NULL DEFAULT '{}',
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- -------------------------------------------------------------- tenders
CREATE TABLE tenders (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_portal            text NOT NULL,            -- railway | gem | eproc | dev-fixture
  source_id                text NOT NULL,            -- id in TenderProcure
  nit_number               text,
  title                    text NOT NULL,
  authority                text,
  department               text,
  state                    text NOT NULL DEFAULT 'maharashtra',
  district                 text,                     -- slug from the district taxonomy
  location                 text,
  category                 text,                     -- slug from the category taxonomy (ASSUMED mapping)
  sub_trades               text[] NOT NULL DEFAULT '{}',
  estimated_value          numeric(18, 2),
  emd                      numeric(18, 2),
  tender_fee               numeric(18, 2),
  published_at             timestamptz,
  closing_at               timestamptz,
  opening_at               timestamptz,
  milestones               jsonb NOT NULL DEFAULT '[]',   -- [{label, at}] (ASSUMED)
  source_status            text,                     -- e.g. cancelled / withdrawn when source provides it
  source_url               text,
  description              text,
  eligibility_summary      text,                     -- free text from the notice, never a computed verdict
  msme_exemption           boolean,
  startup_exemption        boolean,
  corrigendum_count        integer NOT NULL DEFAULT 0,    -- ASSUMED
  latest_corrigendum_at    timestamptz,                   -- ASSUMED
  latest_corrigendum_note  text,                          -- ASSUMED
  is_dev_fixture           boolean NOT NULL DEFAULT false,
  content_hash             text,
  list_synced_at           timestamptz,
  detail_synced_at         timestamptz,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now(),
  search_vector            tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(nit_number, '') || ' ' || coalesce(source_id, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(authority, '') || ' ' || coalesce(department, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(location, '') || ' ' || coalesce(district, '')), 'C')
  ) STORED,
  UNIQUE (source_portal, source_id)
);
CREATE INDEX tenders_search_idx   ON tenders USING gin (search_vector);
CREATE INDEX tenders_closing_idx  ON tenders (closing_at);
CREATE INDEX tenders_published_idx ON tenders (published_at DESC);
CREATE INDEX tenders_district_idx ON tenders (district);
CREATE INDEX tenders_category_idx ON tenders (category);
CREATE INDEX tenders_subtrades_idx ON tenders USING gin (sub_trades);

CREATE TABLE tender_documents (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tender_id     uuid NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  name          text NOT NULL,
  doc_type      text,
  is_mandatory  boolean NOT NULL DEFAULT false,
  url           text,
  size_bytes    bigint,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tender_documents_tender_idx ON tender_documents(tender_id);

CREATE TABLE tender_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tender_id       uuid NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  line_no         integer NOT NULL,
  description     text NOT NULL,
  quantity        numeric(18, 3),
  unit            text,
  estimated_rate  numeric(18, 2)
);
CREATE INDEX tender_items_tender_idx ON tender_items(tender_id);

-- ------------------------------------------------- tracking + pipeline
CREATE TABLE user_tracked_tenders (
  user_id            uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tender_id          uuid NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  in_pipeline        boolean NOT NULL DEFAULT false,
  -- Only 'shortlisted' is a confirmed stage. Add stages via a migration once approved.
  pipeline_stage     text CHECK (pipeline_stage IN ('shortlisted')),
  tracked_at         timestamptz NOT NULL DEFAULT now(),
  pipeline_added_at  timestamptz,
  PRIMARY KEY (user_id, tender_id)
);

-- ------------------------------------------------------------- sync
CREATE TABLE sync_runs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job               text NOT NULL CHECK (job IN ('list', 'detail', 'departments')),
  status            text NOT NULL CHECK (status IN ('running', 'succeeded', 'failed')),
  started_at        timestamptz NOT NULL DEFAULT now(),
  finished_at       timestamptz,
  records_seen      integer NOT NULL DEFAULT 0,
  records_upserted  integer NOT NULL DEFAULT 0,
  error             text
);
CREATE INDEX sync_runs_started_idx ON sync_runs(started_at DESC);

CREATE TABLE departments_cache (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  state         text NOT NULL DEFAULT 'maharashtra',
  refreshed_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (state, name)
);

-- ------------------------------------------------ award of contract
-- Schema only; not a user-facing flow in the current clients.
CREATE TABLE aoc_results (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tender_id      uuid REFERENCES tenders(id) ON DELETE SET NULL,
  source_id      text,
  awarded_at     timestamptz,
  awarded_value  numeric(18, 2),
  details        jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE aoc_bidders (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aoc_result_id  uuid NOT NULL REFERENCES aoc_results(id) ON DELETE CASCADE,
  bidder_name    text NOT NULL,
  bid_value      numeric(18, 2),
  rank           integer
);
