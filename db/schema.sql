-- ============================================================
-- NASMED database schema (Neon / PostgreSQL)
-- Consolidated from the old supabase-*.sql files.
-- Safe to re-run.
--
-- Differences from the Supabase setup:
--   * profiles.id no longer references auth.users (that schema doesn't exist on
--     Neon). It gets linked to the new auth provider's user id in step 3.
--   * No RLS policies. The old ones were all USING (true), so they never
--     protected anything; access control now lives in the API (step 6).
--   * No storage buckets / realtime publication / PostgREST NOTIFY.
-- Apply with:  npm run db:schema
-- ============================================================

BEGIN;

-- Keeps updated_at current on UPDATE.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ── PROFILES (members + admins) ───────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                TEXT NOT NULL UNIQUE,
  full_name            TEXT,
  username             TEXT UNIQUE,
  membership_type      TEXT DEFAULT 'Professional Member',
  role                 TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  status               TEXT DEFAULT 'active',
  member_number        TEXT,
  position             TEXT,
  profession           TEXT,
  state                TEXT,
  phone                TEXT,
  avatar_url           TEXT,
  must_change_password BOOLEAN DEFAULT false,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ── APPLICATIONS (membership applications) ────────────────
CREATE TABLE IF NOT EXISTS public.applications (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  full_name           TEXT NOT NULL,
  email               TEXT NOT NULL,
  phone               TEXT,
  profession          TEXT,
  membership_type     TEXT,
  state               TEXT,
  qualifications      TEXT,
  workplace           TEXT,
  referee1_name       TEXT,
  referee1_email      TEXT,
  referee1_phone      TEXT,
  referee2_name       TEXT,
  referee2_email      TEXT,
  referee2_phone      TEXT,
  statement           TEXT,
  status              TEXT DEFAULT 'pending',
  payment_status      TEXT DEFAULT 'pending',
  payment_ref         TEXT,
  payment_method      TEXT,
  payment_receipt_url TEXT,
  admission_letter_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_applications_email  ON public.applications(email);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);


-- ── PUBLICATIONS ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.publications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  title       TEXT NOT NULL,
  type        TEXT,
  description TEXT,
  file_url    TEXT,
  file_name   TEXT DEFAULT '',
  downloads   INTEGER DEFAULT 0,
  status      TEXT DEFAULT 'draft',
  access      TEXT DEFAULT 'free',
  price       TEXT DEFAULT '',
  author_id   UUID
);


-- ── TRANSACTIONS (payments) ───────────────────────────────
CREATE TABLE IF NOT EXISTS public.transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  payment_ref     TEXT NOT NULL,
  member_name     TEXT,
  email           TEXT,
  membership_type TEXT,
  amount          TEXT,
  currency        TEXT DEFAULT 'NGN',
  payment_method  TEXT,
  status          TEXT DEFAULT 'pending',
  type            TEXT DEFAULT 'membership',
  description     TEXT,
  receipt_url     TEXT,
  receipt_name    TEXT,
  application_id  UUID REFERENCES public.applications(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_ref    ON public.transactions(payment_ref);
CREATE INDEX IF NOT EXISTS idx_transactions_email  ON public.transactions(email);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions(status);


-- ── SUBSCRIPTIONS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  member_id   UUID,
  tier        TEXT,
  start_date  DATE DEFAULT CURRENT_DATE,
  expiry_date DATE,
  status      TEXT DEFAULT 'active',
  amount      TEXT
);


-- ── NEWS POSTS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.news_posts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  title          TEXT NOT NULL,
  description    TEXT,
  category       TEXT NOT NULL DEFAULT 'update',
  category_label TEXT NOT NULL DEFAULT 'UPDATE',
  date_label     TEXT,
  read_time      TEXT,
  image_url      TEXT,
  published      BOOLEAN DEFAULT true
);


-- ── EVENTS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.events (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  title            TEXT NOT NULL,
  description      TEXT,
  location         TEXT,
  event_date       DATE,
  day_label        TEXT,
  month_label      TEXT,
  cta_text         TEXT DEFAULT 'Register',
  cta_style        TEXT DEFAULT 'filled',
  registration_fee INTEGER NOT NULL DEFAULT 0,   -- Naira, 0 = free
  body_content     TEXT,
  flier_url        TEXT,
  published        BOOLEAN DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_events_event_date ON public.events(event_date);


-- ── EVENT REGISTRATIONS ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.event_registrations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  event_id         UUID REFERENCES public.events(id) ON DELETE SET NULL,
  event_title      TEXT NOT NULL,
  full_name        TEXT NOT NULL,
  email            TEXT NOT NULL,
  organisation     TEXT,
  dues_status      TEXT NOT NULL DEFAULT 'non-member',  -- 'member' | 'non-member'
  registration_fee BIGINT NOT NULL DEFAULT 0,
  payment_status   TEXT NOT NULL DEFAULT 'pending',     -- 'free' | 'pending' | 'paid'
  payment_ref      TEXT,
  payment_method   TEXT,
  status           TEXT NOT NULL DEFAULT 'pending',     -- 'pending' | 'confirmed' | 'cancelled'
  notes            TEXT
);

CREATE INDEX IF NOT EXISTS idx_ev_reg_event_id ON public.event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_ev_reg_email    ON public.event_registrations(email);
CREATE INDEX IF NOT EXISTS idx_ev_reg_status   ON public.event_registrations(status);
CREATE INDEX IF NOT EXISTS idx_ev_reg_created  ON public.event_registrations(created_at DESC);


-- ── POSTERS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.posters (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  title       TEXT,
  description TEXT,
  image_url   TEXT NOT NULL,
  published   BOOLEAN NOT NULL DEFAULT true
);

COMMIT;

-- Added after the first release (safe to re-run)
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS admission_letter_url TEXT;
