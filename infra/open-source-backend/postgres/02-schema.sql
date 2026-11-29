-- AXIVESTRA open-source backend pilot.
-- New isolated database only. This deliberately does not replay Supabase migrations
-- or touch the hosted Supabase project.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS api;
CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE private.app_users (
  id uuid PRIMARY KEY,
  keycloak_subject text NOT NULL UNIQUE,
  email text,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON SCHEMA private FROM PUBLIC, web_anon, authenticated, authenticator;
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, web_anon, authenticated, authenticator;

CREATE TABLE api.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES private.app_users(id) ON DELETE RESTRICT
);

CREATE TABLE api.company_memberships (
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES private.app_users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','manager','staff','read_only')),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES private.app_users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES private.app_users(id) ON DELETE SET NULL,
  PRIMARY KEY (company_id, user_id)
);
CREATE INDEX company_memberships_user_idx ON api.company_memberships(user_id);

CREATE TABLE api.company_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN (
    'property','contact','document_metadata','task','financial','risk',
    'approval','whatsapp_group','audit_event','settings'
  )),
  record_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid NOT NULL REFERENCES private.app_users(id) ON DELETE RESTRICT,
  updated_by uuid NOT NULL REFERENCES private.app_users(id) ON DELETE RESTRICT,
  UNIQUE (company_id, record_type, record_key)
);
CREATE INDEX company_records_scope_idx ON api.company_records(company_id, record_type, updated_at DESC);

CREATE TABLE api.company_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  actor_user_id uuid NOT NULL REFERENCES private.app_users(id) ON DELETE RESTRICT,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_key text NOT NULL,
  label text NOT NULL DEFAULT '',
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX company_audit_scope_idx ON api.company_audit_events(company_id, occurred_at DESC);

CREATE TABLE api.personal_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES private.app_users(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN (
    'property','contact','document_metadata','task','financial','risk',
    'approval','whatsapp_group','audit_event','settings'
  )),
  record_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NOT NULL REFERENCES private.app_users(id) ON DELETE RESTRICT,
  updated_by uuid NOT NULL REFERENCES private.app_users(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  UNIQUE (user_id, record_type, record_key)
);

-- Pilot subset for the LENDER/CUSTOMER discovery workspaces.
-- The application discovery rules still live in the existing AXIVESTRA codebase.
CREATE TABLE api.discovery_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  workspace_key text NOT NULL,
  discovery_mode text NOT NULL CHECK (discovery_mode IN ('LENDER','CUSTOMER')),
  name text NOT NULL,
  criteria jsonb NOT NULL DEFAULT '{}'::jsonb,
  enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, workspace_key, discovery_mode)
);
CREATE TABLE api.discovery_source_registry (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  base_url text NOT NULL,
  connector_key text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, base_url)
);
CREATE TABLE api.discovery_profile_sources (
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES api.discovery_profiles(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES api.discovery_source_registry(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id, profile_id, source_id)
);
CREATE TABLE api.discovery_search_candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES api.companies(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES api.discovery_profiles(id) ON DELETE CASCADE,
  canonical_url text NOT NULL,
  title text NOT NULL DEFAULT '',
  snippet text NOT NULL DEFAULT '',
  verification_status text NOT NULL DEFAULT 'unverified_candidate',
  fetch_eligible boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, profile_id, canonical_url)
);

CREATE OR REPLACE FUNCTION api.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
$$;

CREATE OR REPLACE FUNCTION api.has_company_role(target_company uuid, allowed_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, api
AS $$
  SELECT EXISTS (
    SELECT 1 FROM api.company_memberships m
    WHERE m.company_id = target_company
      AND m.user_id = api.uid()
      AND m.role = ANY(allowed_roles)
  )
$$;

CREATE OR REPLACE FUNCTION api.is_company_member(target_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, api
AS $$
  SELECT EXISTS (
    SELECT 1 FROM api.company_memberships m
    WHERE m.company_id = target_company AND m.user_id = api.uid()
  )
$$;

CREATE OR REPLACE FUNCTION api.create_company_with_owner(company_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, api, private
AS $$
DECLARE new_company_id uuid; clean_name text := trim(company_name); caller_id uuid := api.uid();
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;
  IF clean_name IS NULL OR length(clean_name) < 1 OR length(clean_name) > 160 THEN
    RAISE EXCEPTION 'Company name must contain 1 to 160 characters.';
  END IF;
  INSERT INTO api.companies(name, created_by) VALUES (clean_name, caller_id) RETURNING id INTO new_company_id;
  INSERT INTO api.company_memberships(company_id, user_id, role, created_by, updated_by)
    VALUES (new_company_id, caller_id, 'owner', caller_id, caller_id);
  RETURN new_company_id;
END;
$$;

CREATE OR REPLACE FUNCTION api.guard_record_identity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, api
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := api.uid();
    NEW.updated_by := api.uid();
    RETURN NEW;
  END IF;
  IF OLD.company_id IS DISTINCT FROM NEW.company_id
     OR OLD.record_type IS DISTINCT FROM NEW.record_type
     OR OLD.record_key IS DISTINCT FROM NEW.record_key THEN
    RAISE EXCEPTION 'Company, type and key are immutable.';
  END IF;
  NEW.created_by := OLD.created_by;
  NEW.updated_by := api.uid();
  RETURN NEW;
END;
$$;
CREATE TRIGGER company_record_identity_guard
BEFORE INSERT OR UPDATE ON api.company_records
FOR EACH ROW EXECUTE FUNCTION api.guard_record_identity();

CREATE OR REPLACE FUNCTION api.guard_record_soft_delete()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, api
AS $$
BEGIN
  IF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
    RAISE EXCEPTION 'Deleted records require a separately approved restore path.';
  END IF;
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND NOT api.has_company_role(OLD.company_id, ARRAY['owner','admin','manager']) THEN
    RAISE EXCEPTION 'Only owners, admins and managers can delete records.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER company_record_soft_delete_guard
BEFORE UPDATE ON api.company_records
FOR EACH ROW EXECUTE FUNCTION api.guard_record_soft_delete();

ALTER TABLE api.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.company_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.company_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.company_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.discovery_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.discovery_source_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.discovery_profile_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE api.discovery_search_candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY companies_member_read ON api.companies FOR SELECT TO authenticated
  USING (api.is_company_member(id));
CREATE POLICY companies_admin_update ON api.companies FOR UPDATE TO authenticated
  USING (api.has_company_role(id, ARRAY['owner','admin']))
  WITH CHECK (api.has_company_role(id, ARRAY['owner','admin']));
CREATE POLICY memberships_member_read ON api.company_memberships FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY memberships_admin_insert ON api.company_memberships FOR INSERT TO authenticated
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner'
    AND created_by = api.uid());
CREATE POLICY memberships_admin_update ON api.company_memberships FOR UPDATE TO authenticated
  USING (api.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner')
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner');
CREATE POLICY memberships_admin_delete ON api.company_memberships FOR DELETE TO authenticated
  USING (api.has_company_role(company_id, ARRAY['owner','admin']) AND role <> 'owner');
CREATE POLICY company_records_member_read ON api.company_records FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY company_records_role_insert ON api.company_records FOR INSERT TO authenticated
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin','manager','staff'])
    AND created_by = api.uid() AND updated_by = api.uid());
CREATE POLICY company_records_role_update ON api.company_records FOR UPDATE TO authenticated
  USING (api.has_company_role(company_id, ARRAY['owner','admin','manager','staff']))
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin','manager','staff'])
    AND updated_by = api.uid());
CREATE POLICY company_audit_member_read ON api.company_audit_events FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY personal_records_owner_all ON api.personal_records FOR ALL TO authenticated
  USING (user_id = api.uid()) WITH CHECK (user_id = api.uid() AND created_by = api.uid() AND updated_by = api.uid());
CREATE POLICY discovery_profiles_member_read ON api.discovery_profiles FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY discovery_profiles_admin_write ON api.discovery_profiles FOR ALL TO authenticated
  USING (api.has_company_role(company_id, ARRAY['owner','admin','manager']))
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin','manager']));
CREATE POLICY discovery_sources_member_read ON api.discovery_source_registry FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY discovery_sources_admin_write ON api.discovery_source_registry FOR ALL TO authenticated
  USING (api.has_company_role(company_id, ARRAY['owner','admin']))
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin']));
CREATE POLICY discovery_profile_sources_member_read ON api.discovery_profile_sources FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY discovery_profile_sources_admin_write ON api.discovery_profile_sources FOR ALL TO authenticated
  USING (api.has_company_role(company_id, ARRAY['owner','admin','manager']))
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin','manager']));
CREATE POLICY discovery_candidates_member_read ON api.discovery_search_candidates FOR SELECT TO authenticated
  USING (api.is_company_member(company_id));
CREATE POLICY discovery_candidates_editor_write ON api.discovery_search_candidates FOR INSERT TO authenticated
  WITH CHECK (api.has_company_role(company_id, ARRAY['owner','admin','manager','staff'])
    AND EXISTS (SELECT 1 FROM api.discovery_profiles p
      WHERE p.id = profile_id AND p.company_id = company_id));

REVOKE ALL ON ALL TABLES IN SCHEMA api FROM PUBLIC, web_anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA api FROM PUBLIC, web_anon, authenticated;
GRANT USAGE ON SCHEMA api TO web_anon, authenticated;
GRANT SELECT, UPDATE ON api.companies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.company_memberships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON api.company_records TO authenticated;
GRANT SELECT ON api.company_audit_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.personal_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.discovery_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.discovery_source_registry TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON api.discovery_profile_sources TO authenticated;
GRANT SELECT, INSERT ON api.discovery_search_candidates TO authenticated;
GRANT EXECUTE ON FUNCTION api.uid() TO authenticated;
GRANT EXECUTE ON FUNCTION api.is_company_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION api.has_company_role(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION api.create_company_with_owner(text) TO authenticated;
GRANT EXECUTE ON FUNCTION api.guard_record_identity() TO authenticated;
GRANT EXECUTE ON FUNCTION api.guard_record_soft_delete() TO authenticated;
