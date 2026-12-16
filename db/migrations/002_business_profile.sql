-- Business details collected at onboarding (approved 16 Dec 2026): firm, registrations,
-- capacity and notification consent. One row per user. Registration numbers are
-- format-checked only; they are NOT verified against GST / Udyam systems.

CREATE TABLE business_profiles (
  user_id                  uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  -- Firm
  firm_name                text,
  firm_type                text CHECK (firm_type IN ('proprietorship', 'partnership', 'llp', 'private_limited', 'public_limited', 'other')),
  designation              text,
  address_line             text,
  pincode                  text,
  -- Registrations
  gstin                    text,
  udyam_number             text,
  dpiit_startup            boolean,
  contractor_registration  text,          -- free text, e.g. "PWD Maharashtra, Class III"
  -- Capacity
  turnover_band            text,
  largest_contract_band    text,
  preferred_value_min      numeric(18, 2), -- INR; NULL = no lower bound
  preferred_value_max      numeric(18, 2), -- INR; NULL = no upper bound
  -- Notifications (stored only; delivery is not live)
  whatsapp_consent         boolean NOT NULL DEFAULT false,
  whatsapp_consent_at      timestamptz,    -- when consent was last given; NULL when withdrawn
  preferred_language       text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'mr', 'hi')),
  updated_at               timestamptz NOT NULL DEFAULT now(),
  CHECK (preferred_value_min IS NULL OR preferred_value_max IS NULL OR preferred_value_min <= preferred_value_max)
);
