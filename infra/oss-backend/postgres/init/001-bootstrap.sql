-- AXIVESTRA open-source backend prototype.
-- Disposable local-only schema parity for existing company/personal workspace sync.
-- This is not a production migration and must never be run against the hosted database.
\getenv pgrst_password PGRST_DB_PASSWORD
\getenv api_password API_DB_PASSWORD

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE authenticator LOGIN NOINHERIT PASSWORD :'pgrst_password';
CREATE ROLE axivestra_api LOGIN NOINHERIT PASSWORD :'api_password';
GRANT anon, authenticated TO authenticator;
GRANT authenticated TO axivestra_api;

CREATE SCHEMA auth;
REVOKE ALL ON SCHEMA auth FROM PUBLIC;
GRANT USAGE ON SCHEMA auth TO authenticated;

CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$
  SELECT NULLIF(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid;
$$;

CREATE OR REPLACE FUNCTION auth.jwt()
RETURNS jsonb LANGUAGE sql STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb);
$$;

GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.jwt() TO authenticated;

CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT
);

CREATE TABLE public.company_memberships (
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','manager','staff','read_only')),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  PRIMARY KEY (company_id, user_id)
);
CREATE INDEX company_memberships_user_idx ON public.company_memberships(user_id);

CREATE TABLE public.company_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN (
    'property','contact','document_metadata','task','financial','risk',
    'approval','whatsapp_group','audit_event','settings'
  )),
  record_key text NOT NULL CHECK (length(record_key) BETWEEN 1 AND 180),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  updated_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  UNIQUE (company_id, record_type, record_key)
);
CREATE INDEX company_records_scope_idx ON public.company_records(company_id, record_type, updated_at DESC);

CREATE TABLE public.personal_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN (
    'property','contact','document_metadata','task','financial','risk',
    'approval','whatsapp_group','audit_event','settings'
  )),
  record_key text NOT NULL CHECK (length(record_key) BETWEEN 1 AND 180),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE (user_id, record_type, record_key)
);
CREATE INDEX personal_records_scope_idx ON public.personal_records(user_id, record_type, updated_at DESC);

CREATE TABLE public.company_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN (
    'created','updated','deleted','member_added','member_role_changed',
    'member_removed','company_settings_changed'
  )),
  entity_type text NOT NULL,
  entity_key text NOT NULL,
  label text NOT NULL DEFAULT '',
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX company_audit_scope_idx ON public.company_audit_events(company_id, occurred_at DESC);

CREATE OR REPLACE FUNCTION public.is_company_member(target_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.company_memberships m
    WHERE m.company_id = target_company AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_company_role(target_company uuid, allowed_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.company_memberships m
    WHERE m.company_id = target_company AND m.user_id = auth.uid() AND m.role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.create_company_with_owner(company_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $axivestra$
DECLARE
  new_company_id uuid;
  clean_name text := trim(company_name);
  caller_id uuid := auth.uid();
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF clean_name IS NULL OR length(clean_name) < 1 OR length(clean_name) > 160 THEN
    RAISE EXCEPTION 'Company name must contain 1 to 160 characters.';
  END IF;
  INSERT INTO public.companies(name, created_by) VALUES (clean_name, caller_id)
    RETURNING id INTO new_company_id;
  INSERT INTO public.company_memberships(company_id, user_id, role, created_by, updated_by)
    VALUES (new_company_id, caller_id, 'owner', caller_id, caller_id);
  RETURN new_company_id;
END;
$axivestra$;

CREATE OR REPLACE FUNCTION public.guard_company_record_identity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $axivestra$
BEGIN
  IF tg_op = 'INSERT' THEN
    IF auth.uid() IS NULL THEN
      IF session_user = 'postgres' THEN RETURN NEW; END IF;
      RAISE EXCEPTION 'Authenticated user context is required to create a company record.';
    END IF;
    NEW.created_by := auth.uid();
    NEW.updated_by := auth.uid();
    RETURN NEW;
  END IF;
  IF OLD.company_id IS DISTINCT FROM NEW.company_id
     OR OLD.record_type IS DISTINCT FROM NEW.record_type
     OR OLD.record_key IS DISTINCT FROM NEW.record_key THEN
    RAISE EXCEPTION 'Company, record type and record key are immutable.';
  END IF;
  NEW.created_by := OLD.created_by;
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END;
$axivestra$;
CREATE TRIGGER company_records_identity_guard
BEFORE INSERT OR UPDATE ON public.company_records
FOR EACH ROW EXECUTE FUNCTION public.guard_company_record_identity();

CREATE OR REPLACE FUNCTION public.guard_company_record_soft_delete()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $axivestra$
BEGIN
  IF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
    RAISE EXCEPTION 'Deleted records cannot be revived by routine sync.';
  END IF;
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND NOT public.has_company_role(OLD.company_id, ARRAY['owner','admin','manager']) THEN
    RAISE EXCEPTION 'Only owners, admins and managers can delete company records.';
  END IF;
  RETURN NEW;
END;
$axivestra$;
CREATE TRIGGER company_records_soft_delete_guard
BEFORE UPDATE ON public.company_records
FOR EACH ROW EXECUTE FUNCTION public.guard_company_record_soft_delete();

CREATE OR REPLACE FUNCTION public.guard_personal_record_identity()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public
AS $personal$
BEGIN
  IF auth.uid() IS NULL THEN
    IF session_user = 'postgres' THEN RETURN NEW; END IF;
    RAISE EXCEPTION 'Authentication required for a personal workspace.';
  END IF;
  IF tg_op = 'INSERT' THEN
    IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Personal workspace owner must match the signed-in user.';
    END IF;
    NEW.created_by := auth.uid();
    NEW.updated_by := auth.uid();
    RETURN NEW;
  END IF;
  IF OLD.user_id IS DISTINCT FROM NEW.user_id
     OR OLD.record_type IS DISTINCT FROM NEW.record_type
     OR OLD.record_key IS DISTINCT FROM NEW.record_key THEN
    RAISE EXCEPTION 'Personal workspace owner, record type and key are immutable.';
  END IF;
  NEW.created_by := OLD.created_by;
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END;
$personal$;
CREATE TRIGGER personal_records_identity_guard
BEFORE INSERT OR UPDATE ON public.personal_records
FOR EACH ROW EXECUTE FUNCTION public.guard_personal_record_identity();

CREATE OR REPLACE FUNCTION public.guard_company_membership_actor()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $axivestra$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF tg_op = 'INSERT' THEN NEW.created_by := auth.uid(); END IF;
    NEW.updated_by := auth.uid();
  ELSE
    NEW.updated_by := COALESCE(NEW.updated_by, NEW.created_by);
  END IF;
  RETURN NEW;
END;
$axivestra$;
CREATE TRIGGER company_membership_actor_guard
BEFORE INSERT OR UPDATE ON public.company_memberships
FOR EACH ROW EXECUTE FUNCTION public.guard_company_membership_actor();

CREATE OR REPLACE FUNCTION public.guard_company_membership_identity()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $axivestra$
BEGIN
  IF OLD.company_id IS DISTINCT FROM NEW.company_id OR OLD.user_id IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'Company and user IDs on an existing membership are immutable.';
  END IF;
  RETURN NEW;
END;
$axivestra$;
CREATE TRIGGER company_membership_identity_guard
BEFORE UPDATE ON public.company_memberships
FOR EACH ROW EXECUTE FUNCTION public.guard_company_membership_identity();

CREATE OR REPLACE FUNCTION public.log_company_membership_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $axivestra$
DECLARE
  actor_id uuid;
  target_company_id uuid;
  target_user_id uuid;
  action_name text;
  action_label text;
BEGIN
  IF tg_op = 'INSERT' THEN
    target_company_id := NEW.company_id;
    target_user_id := NEW.user_id;
    actor_id := COALESCE(auth.uid(), NEW.updated_by, NEW.created_by);
    action_name := 'member_added';
    action_label := 'Company membership created with role ' || NEW.role;
  ELSIF tg_op = 'UPDATE' THEN
    IF OLD.role IS NOT DISTINCT FROM NEW.role THEN RETURN NEW; END IF;
    target_company_id := NEW.company_id;
    target_user_id := NEW.user_id;
    actor_id := COALESCE(auth.uid(), NEW.updated_by, NEW.created_by, OLD.created_by);
    action_name := 'member_role_changed';
    action_label := 'Company membership role changed to ' || NEW.role;
  ELSE
    target_company_id := OLD.company_id;
    target_user_id := OLD.user_id;
    actor_id := COALESCE(auth.uid(), OLD.updated_by, OLD.created_by);
    action_name := 'member_removed';
    action_label := 'Company membership removed';
  END IF;
  IF actor_id IS NOT NULL THEN
    INSERT INTO public.company_audit_events(company_id, actor_user_id, action, entity_type, entity_key, label)
    VALUES (target_company_id, actor_id, action_name, 'membership', target_user_id::text, action_label);
  END IF;
  IF tg_op = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$axivestra$;
CREATE TRIGGER company_membership_audit
AFTER INSERT OR UPDATE OR DELETE ON public.company_memberships
FOR EACH ROW EXECUTE FUNCTION public.log_company_membership_change();

CREATE OR REPLACE FUNCTION public.guard_company_identity()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $axivestra$
BEGIN
  IF OLD.id IS DISTINCT FROM NEW.id OR OLD.created_by IS DISTINCT FROM NEW.created_by THEN
    RAISE EXCEPTION 'Company ID and creator are immutable.';
  END IF;
  RETURN NEW;
END;
$axivestra$;
CREATE TRIGGER company_identity_guard
BEFORE UPDATE ON public.companies
FOR EACH ROW EXECUTE FUNCTION public.guard_company_identity();

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_audit_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY companies_member_read ON public.companies FOR SELECT TO authenticated
  USING (public.is_company_member(id));
CREATE POLICY companies_admin_update ON public.companies FOR UPDATE TO authenticated
  USING (public.has_company_role(id, ARRAY['owner','admin']))
  WITH CHECK (public.has_company_role(id, ARRAY['owner','admin']));
CREATE POLICY memberships_member_read ON public.company_memberships FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));
CREATE POLICY memberships_admin_insert ON public.company_memberships FOR INSERT TO authenticated
  WITH CHECK (public.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner' AND created_by = auth.uid());
CREATE POLICY memberships_admin_update ON public.company_memberships FOR UPDATE TO authenticated
  USING (public.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner')
  WITH CHECK (public.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner');
CREATE POLICY memberships_admin_delete ON public.company_memberships FOR DELETE TO authenticated
  USING (public.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner');
CREATE POLICY company_records_member_read ON public.company_records FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));
CREATE POLICY company_records_role_insert ON public.company_records FOR INSERT TO authenticated
  WITH CHECK (public.has_company_role(company_id, ARRAY['owner','admin','manager','staff'])
    AND created_by = auth.uid() AND updated_by = auth.uid());
CREATE POLICY company_records_role_update ON public.company_records FOR UPDATE TO authenticated
  USING (public.has_company_role(company_id, ARRAY['owner','admin','manager','staff']))
  WITH CHECK (public.has_company_role(company_id, ARRAY['owner','admin','manager','staff']) AND updated_by = auth.uid());
CREATE POLICY company_audit_member_read ON public.company_audit_events FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));
CREATE POLICY personal_records_owner_select ON public.personal_records FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY personal_records_owner_insert ON public.personal_records FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND (SELECT auth.uid()) = created_by AND (SELECT auth.uid()) = updated_by);
CREATE POLICY personal_records_owner_update ON public.personal_records FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id AND (SELECT auth.uid()) = updated_by);
CREATE POLICY personal_records_owner_delete ON public.personal_records FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON TABLE public.companies, public.company_memberships, public.company_records,
  public.personal_records, public.company_audit_events FROM anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, UPDATE ON public.companies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_memberships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.company_records TO authenticated;
GRANT SELECT ON public.company_audit_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_records TO authenticated;
GRANT SELECT ON public.oss_backend_probe_records TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_company_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_company_role(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_company_with_owner(text) TO authenticated;
REVOKE ALL ON FUNCTION public.is_company_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_company_role(uuid, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_company_with_owner(text) FROM PUBLIC;

-- Legacy probe table remains for continuity with the existing RLS smoke checks.
CREATE TABLE public.oss_backend_probe_records (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  record_type text NOT NULL,
  record_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (company_id, record_type, record_key)
);
REVOKE ALL ON TABLE public.oss_backend_probe_records FROM anon, authenticated;
ALTER TABLE public.oss_backend_probe_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY oss_backend_probe_records_member_read ON public.oss_backend_probe_records FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

-- Synthetic identities, companies and workspace records are confined to this local database.
INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-4111-8111-111111111111', 'lender.demo@axivestra.local'),
  ('22222222-2222-4222-8222-222222222222', 'customer.demo@axivestra.local');

INSERT INTO public.companies (id, name, created_by) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'AXIVESTRA Lender Demo Company', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'AXIVESTRA Customer Demo Company', '22222222-2222-4222-8222-222222222222');

INSERT INTO public.company_memberships (company_id, user_id, role, created_by, updated_by) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'owner', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222', 'owner', '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222');

INSERT INTO public.company_records (company_id, record_type, record_key, payload, created_by, updated_by) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'property', 'LENDER-DEMO-ONLY', '{"classification":"synthetic","mode":"LENDER"}',
   '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'contact', 'CUSTOMER-DEMO-ONLY', '{"classification":"synthetic","mode":"CUSTOMER"}',
   '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222');

INSERT INTO public.personal_records (user_id, record_type, record_key, payload, created_by, updated_by) VALUES
  ('11111111-1111-4111-8111-111111111111', 'settings', 'LENDER-DEMO-PRIVATE', '{"classification":"synthetic","private":true}',
   '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222', 'settings', 'CUSTOMER-DEMO-PRIVATE', '{"classification":"synthetic","private":true}',
   '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222');

INSERT INTO public.oss_backend_probe_records (id, company_id, record_type, record_key, payload) VALUES
  ('aaaaaaaa-0001-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   'demo_profile', 'LENDER-DEMO-ONLY', '{"classification":"synthetic","mode":"LENDER"}'),
  ('bbbbbbbb-0001-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
   'demo_profile', 'CUSTOMER-DEMO-ONLY', '{"classification":"synthetic","mode":"CUSTOMER"}');

GRANT SELECT ON public.companies, public.company_memberships, public.company_records,
  public.personal_records, public.company_audit_events, public.oss_backend_probe_records TO axivestra_api;

COMMENT ON TABLE public.oss_backend_probe_records IS
  'Synthetic local-only tenant-isolation fixture for the open-source backend prototype.';

-- Provision the verified Keycloak subject into the legacy-compatible auth.users table.
-- The identity and email come only from the signed JWT claims, never request JSON.
CREATE OR REPLACE FUNCTION public.ensure_axivestra_auth_user()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $identity$
DECLARE
  caller_id uuid := auth.uid();
  token_email text := lower(trim(auth.jwt() ->> 'email'));
  affected integer;
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '28000'; END IF;
  IF token_email IS NULL OR token_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(token_email) > 254 THEN
    RAISE EXCEPTION 'A verified email claim is required for AXIVESTRA account provisioning.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO auth.users(id, email) VALUES (caller_id, token_email)
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email
    WHERE auth.users.email = EXCLUDED.email;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN
    RAISE EXCEPTION 'This Keycloak identity is already linked to a different AXIVESTRA email.' USING ERRCODE = '23505';
  END IF;
END;
$identity$;
REVOKE ALL ON FUNCTION public.ensure_axivestra_auth_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_axivestra_auth_user() TO authenticated;

-- Grant an existing Keycloak account access to one company.
-- New identities must first complete Keycloak registration and sign in once;
-- this endpoint does not silently create users or send invitation email.
CREATE OR REPLACE FUNCTION public.invite_existing_company_member(
  target_company uuid,
  target_email text,
  target_role text
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $invite$
DECLARE
  caller_id uuid := auth.uid();
  invited_user_id uuid;
  existing_role text;
  clean_email text := lower(trim(target_email));
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '28000'; END IF;
  IF target_role NOT IN ('admin','manager','staff','read_only') THEN
    RAISE EXCEPTION 'Owner access cannot be granted by invitation.' USING ERRCODE = '22023';
  END IF;
  IF clean_email IS NULL OR clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(clean_email) > 254 THEN
    RAISE EXCEPTION 'Enter a valid email address.' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.company_memberships m
    WHERE m.company_id = target_company AND m.user_id = caller_id AND m.role IN ('owner','admin')
  ) THEN
    RAISE EXCEPTION 'Only this company owner or admin can grant membership.' USING ERRCODE = '42501';
  END IF;

  SELECT u.id INTO invited_user_id FROM auth.users u WHERE lower(u.email) = clean_email;
  IF invited_user_id IS NULL THEN
    RAISE EXCEPTION 'This email has no AXIVESTRA account yet. The user must register and sign in before company access can be granted.' USING ERRCODE = 'P0002';
  END IF;

  SELECT m.role INTO existing_role FROM public.company_memberships m
  WHERE m.company_id = target_company AND m.user_id = invited_user_id;
  IF existing_role = 'owner' THEN
    RAISE EXCEPTION 'This user is already an owner. Owner access cannot be changed by invitations.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.company_memberships(company_id, user_id, role, created_by, updated_by)
  VALUES (target_company, invited_user_id, target_role, caller_id, caller_id)
  ON CONFLICT (company_id, user_id) DO UPDATE
    SET role = EXCLUDED.role, updated_by = caller_id
    WHERE public.company_memberships.role <> 'owner';
  RETURN invited_user_id;
END;
$invite$;
REVOKE ALL ON FUNCTION public.invite_existing_company_member(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invite_existing_company_member(uuid, text, text) TO authenticated;
