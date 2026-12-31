-- ============================================================
-- NASMED access rules for the Neon Data API (Row Level Security).
--
-- The browser talks to Postgres through the Data API as one of two roles:
--   anonymous      visitors (no session)
--   authenticated  signed-in users; auth.user_id() is their Neon Auth user id
-- The table owner (neondb_owner, used by scripts/migrations) bypasses RLS.
--
-- Who can do what:
--   visitors   read published news/events/posters/publications; submit
--              applications, event registrations and payments
--   members    the above + read/update their own profile (not role/status/etc.)
--   admins     everything (profile.role = 'admin')
--
-- Requires the Data API to be enabled (it creates the roles and auth.user_id()).
-- Safe to re-run. Apply with:  npm run db:rls
-- ============================================================

BEGIN;

-- ── Helpers ───────────────────────────────────────────────

-- Anonymous Data API tokens carry sub = 'anonymous', so only cast real UUIDs.
-- SECURITY DEFINER: the Data API roles have no USAGE on the auth schema, and
-- granting it would also expose auth's other functions. auth.user_id() reads the
-- request's JWT from the session, so it still returns the caller's id.
CREATE OR REPLACE FUNCTION public.current_user_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN auth.user_id() ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN auth.user_id()::uuid
  END
$$;

-- SECURITY DEFINER so it can read profiles without tripping the profiles policies.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = public.current_user_id() AND role = 'admin'
  )
$$;


-- ── Table privileges (RLS below narrows them to rows) ─────

GRANT USAGE ON SCHEMA public TO anonymous, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anonymous, authenticated;

GRANT SELECT ON public.news_posts, public.events, public.posters, public.publications
  TO anonymous, authenticated;
GRANT INSERT ON public.applications, public.event_registrations, public.transactions
  TO anonymous, authenticated;
-- Signed-in users get full privileges; the policies decide which rows (own / admin).
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;


-- ── Enable RLS everywhere and drop any previous policies ──

DO $$
DECLARE t text; p record;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','applications','publications','transactions',
                           'subscriptions','news_posts','events','event_registrations','posters']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
  END LOOP;
END $$;


-- ── Admins: full access to every table ────────────────────

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','applications','publications','transactions',
                           'subscriptions','news_posts','events','event_registrations','posters']
  LOOP
    EXECUTE format(
      'CREATE POLICY admin_all ON public.%I FOR ALL TO authenticated
         USING (public.is_admin()) WITH CHECK (public.is_admin())', t);
  END LOOP;
END $$;


-- ── Profiles: members see and edit only their own ─────────

CREATE POLICY own_select ON public.profiles FOR SELECT TO authenticated
  USING (id = public.current_user_id());

-- Self sign-up creates the member's own profile; it can't create an admin.
CREATE POLICY own_insert ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = public.current_user_id() AND role = 'member');

CREATE POLICY own_update ON public.profiles FOR UPDATE TO authenticated
  USING (id = public.current_user_id())
  WITH CHECK (id = public.current_user_id());

-- Members may change their name, username, phone, avatar, password flag, etc.,
-- but not the fields that only admins control. Non-admin changes to those are ignored.
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_user IN ('anonymous', 'authenticated') AND NOT public.is_admin() THEN
    NEW.id              := OLD.id;
    NEW.email           := OLD.email;
    NEW.role            := OLD.role;
    NEW.status          := OLD.status;
    NEW.member_number   := OLD.member_number;
    NEW.membership_type := OLD.membership_type;
    NEW.position        := OLD.position;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_fields ON public.profiles;
CREATE TRIGGER trg_profiles_protect_fields
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();


-- ── Link every new Neon Auth user to a profile ────────────
-- Done in the database (like Supabase's handle_new_user) so sign-up never depends on
-- the browser managing a follow-up request.
--   * If a roster profile with this email exists and isn't linked to a login yet
--     (db/seed-members.sql), the new user claims it: the profile takes the user's id
--     and keeps its member number, position, tier, etc.
--   * Otherwise a new member profile is created.
-- ON CONFLICT DO NOTHING: never blocks the sign-up itself.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  roster_id uuid;
BEGIN
  SELECT p.id INTO roster_id
  FROM profiles p
  WHERE lower(p.email) = lower(NEW.email)
    AND NOT EXISTS (SELECT 1 FROM neon_auth."user" u WHERE u.id = p.id)
  LIMIT 1;

  IF roster_id IS NOT NULL THEN
    UPDATE profiles SET id = NEW.id WHERE id = roster_id;
    UPDATE subscriptions SET member_id = NEW.id WHERE member_id = roster_id;
  ELSE
    -- New people stay 'pending' (not listed as members) until an admin approves them.
    INSERT INTO profiles (id, email, full_name, role, status)
    VALUES (NEW.id, lower(NEW.email), NEW.name, 'member', 'pending')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON neon_auth."user";
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON neon_auth."user"
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Backfill users who signed up before this trigger existed.
INSERT INTO public.profiles (id, email, full_name, role, status)
SELECT u.id, lower(u.email), u.name, 'member', 'pending'
FROM neon_auth."user" u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT DO NOTHING;


-- ── Public content: anyone reads what's published ─────────

CREATE POLICY public_read ON public.news_posts   FOR SELECT TO anonymous, authenticated USING (published);
CREATE POLICY public_read ON public.events       FOR SELECT TO anonymous, authenticated USING (published);
CREATE POLICY public_read ON public.posters      FOR SELECT TO anonymous, authenticated USING (published);
CREATE POLICY public_read ON public.publications FOR SELECT TO anonymous, authenticated USING (status = 'published');


-- ── Public submissions: insert only, can't read others' back ──

CREATE POLICY public_submit ON public.applications FOR INSERT TO anonymous, authenticated
  WITH CHECK (status = 'pending' AND payment_status = 'pending');

CREATE POLICY public_submit ON public.event_registrations FOR INSERT TO anonymous, authenticated
  WITH CHECK (status = 'pending');

CREATE POLICY public_submit ON public.transactions FOR INSERT TO anonymous, authenticated
  WITH CHECK (true);


-- ── Narrow functions for things visitors/members need ─────
-- SECURITY DEFINER = runs as the owner, so each does exactly one limited thing.

-- Login by username, firstname.lastname, or email prefix (same rules as before).
CREATE OR REPLACE FUNCTION public.resolve_login_email(credential text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c text := lower(trim(credential));
  esc text;
  first_part text;
  last_part text;
  found text;
BEGIN
  IF c = '' THEN RETURN NULL; END IF;

  SELECT email INTO found FROM profiles WHERE lower(username) = c;
  IF found IS NOT NULL THEN RETURN found; END IF;

  esc := replace(replace(replace(c, '\', '\\'), '%', '\%'), '_', '\_');

  IF position('.' in c) > 0 THEN
    first_part := split_part(esc, '.', 1);
    last_part  := substr(esc, length(split_part(esc, '.', 1)) + 2);
    IF first_part <> '' AND last_part <> '' THEN
      -- Only accept an unambiguous match.
      SELECT min(email) INTO found FROM profiles
        WHERE full_name ILIKE '%' || first_part || '%' AND full_name ILIKE '%' || last_part || '%'
        HAVING count(*) = 1;
      IF found IS NOT NULL THEN RETURN found; END IF;
    END IF;
  END IF;

  SELECT min(email) INTO found FROM profiles
    WHERE email ILIKE esc || '@%'
    HAVING count(*) = 1;
  RETURN found;
END;
$$;

-- Membership form: is this email already registered?
--   'account' = has a login, 'record' = on the member roster but no login yet.
CREATE OR REPLACE FUNCTION public.email_registration(candidate text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM neon_auth."user" WHERE lower(email) = lower(trim(candidate))) THEN 'account'
    WHEN EXISTS (SELECT 1 FROM profiles WHERE lower(email) = lower(trim(candidate))) THEN 'record'
  END
$$;

CREATE OR REPLACE FUNCTION public.username_taken(candidate text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE username = candidate)
$$;

CREATE OR REPLACE FUNCTION public.active_member_count()
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM profiles WHERE role = 'member' AND status = 'active'
$$;

-- Called after a Paystack payment on the membership form.
CREATE OR REPLACE FUNCTION public.record_application_payment(app_id uuid, ref text, method text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE applications
     SET payment_ref = ref, payment_method = method, payment_status = 'paid'
   WHERE id = app_id
$$;

-- Bank-transfer receipt uploaded on the membership form (applicants can't update rows).
CREATE OR REPLACE FUNCTION public.record_application_receipt(app_id uuid, ref text, url text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE applications
     SET payment_ref = ref, payment_method = 'Bank Transfer', payment_receipt_url = url
   WHERE id = app_id AND status = 'pending'
$$;

CREATE OR REPLACE FUNCTION public.attach_transaction_receipt(ref text, url text, name text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE transactions
     SET receipt_url = url, receipt_name = name
   WHERE payment_ref = ref AND receipt_url IS NULL
$$;

CREATE OR REPLACE FUNCTION public.increment_publication_downloads(pub_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE publications SET downloads = COALESCE(downloads, 0) + 1
   WHERE id = pub_id AND status = 'published'
$$;

-- Admin-only: which profiles have a login (vs. roster records not yet claimed).
CREATE OR REPLACE FUNCTION public.profile_ids_with_login()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id FROM profiles p
  JOIN neon_auth."user" u ON u.id = p.id
  WHERE public.is_admin()
$$;

-- Functions are executable by PUBLIC by default; only expose the intended ones.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anonymous, authenticated;
GRANT EXECUTE ON FUNCTION
  public.current_user_id(),
  public.is_admin(),
  public.resolve_login_email(text),
  public.username_taken(text),
  public.email_registration(text),
  public.active_member_count(),
  public.record_application_payment(uuid, text, text),
  public.record_application_receipt(uuid, text, text),
  public.attach_transaction_receipt(text, text, text),
  public.increment_publication_downloads(uuid)
TO anonymous, authenticated;
GRANT EXECUTE ON FUNCTION public.profile_ids_with_login() TO authenticated;

COMMIT;
