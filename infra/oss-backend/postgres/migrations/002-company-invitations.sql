BEGIN;

ALTER TABLE public.company_audit_events
  DROP CONSTRAINT IF EXISTS company_audit_events_action_check;
ALTER TABLE public.company_audit_events
  ADD CONSTRAINT company_audit_events_action_check CHECK (action IN (
    'created','updated','deleted','member_added','member_role_changed',
    'member_removed','member_invited','invitation_accepted','invitation_revoked',
    'company_settings_changed'
  ));

CREATE TABLE IF NOT EXISTS public.company_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (
    email = lower(trim(email))
    AND length(email) <= 254
    AND email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  role text NOT NULL CHECK (role IN ('admin','manager','staff','read_only')),
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','revoked')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  accepted_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  accepted_at timestamptz,
  revoked_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  revoked_at timestamptz,
  CHECK (
    (status='pending' AND accepted_by IS NULL AND accepted_at IS NULL AND revoked_by IS NULL AND revoked_at IS NULL)
    OR (status='accepted' AND accepted_by IS NOT NULL AND accepted_at IS NOT NULL AND revoked_by IS NULL AND revoked_at IS NULL)
    OR (status='revoked' AND accepted_by IS NULL AND accepted_at IS NULL AND revoked_by IS NOT NULL AND revoked_at IS NOT NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS company_invitations_pending_email_uq
  ON public.company_invitations(company_id,email) WHERE status='pending';
CREATE INDEX IF NOT EXISTS company_invitations_admin_list_idx
  ON public.company_invitations(company_id,status,created_at DESC);
ALTER TABLE public.company_invitations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS company_invitations_admin_read ON public.company_invitations;
CREATE POLICY company_invitations_admin_read
  ON public.company_invitations FOR SELECT TO authenticated
  USING (public.has_company_role(company_id,ARRAY['owner','admin']));
REVOKE ALL ON public.company_invitations FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.company_invitations TO authenticated;

CREATE OR REPLACE FUNCTION public.create_company_invitation_or_grant(
  target_company uuid,
  target_email text,
  target_role text,
  target_token_hash text,
  target_expires_at timestamptz,
  target_delivery_enabled boolean
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $invite$
DECLARE
  caller_id uuid := auth.uid();
  clean_email text := lower(trim(target_email));
  invited_user_id uuid;
  existing_role text;
  invitation_id uuid;
  company_label text;
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING ERRCODE='28000'; END IF;
  IF target_role NOT IN ('admin','manager','staff','read_only') THEN
    RAISE EXCEPTION 'Owner access cannot be granted by invitation.' USING ERRCODE='22023';
  END IF;
  IF clean_email IS NULL OR clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' OR length(clean_email)>254 THEN
    RAISE EXCEPTION 'Enter a valid email address.' USING ERRCODE='22023';
  END IF;
  IF target_token_hash IS NULL OR target_token_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invitation token digest is invalid.' USING ERRCODE='22023';
  END IF;
  IF target_expires_at<=now() OR target_expires_at>now()+interval '14 days' THEN
    RAISE EXCEPTION 'Invitation expiry must be within the next 14 days.' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.company_memberships m
    WHERE m.company_id=target_company AND m.user_id=caller_id AND m.role IN ('owner','admin')
  ) THEN RAISE EXCEPTION 'Only this company owner or admin can invite members.' USING ERRCODE='42501'; END IF;

  SELECT c.name INTO company_label FROM public.companies c WHERE c.id=target_company;
  IF company_label IS NULL THEN RAISE EXCEPTION 'Company not found.' USING ERRCODE='P0002'; END IF;

  SELECT u.id INTO invited_user_id FROM auth.users u WHERE lower(u.email)=clean_email LIMIT 1;
  IF invited_user_id IS NULL AND target_delivery_enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Inviting a new email address requires an explicitly configured SMTP delivery service.' USING ERRCODE='P0001';
  END IF;

  IF invited_user_id IS NOT NULL THEN
    SELECT m.role INTO existing_role FROM public.company_memberships m
      WHERE m.company_id=target_company AND m.user_id=invited_user_id;
    IF existing_role='owner' THEN
      RAISE EXCEPTION 'This user is already an owner. Owner access cannot be changed by invitations.' USING ERRCODE='23505';
    END IF;
    INSERT INTO public.company_memberships(company_id,user_id,role,created_by,updated_by)
      VALUES(target_company,invited_user_id,target_role,caller_id,caller_id)
      ON CONFLICT(company_id,user_id) DO UPDATE
        SET role=EXCLUDED.role,updated_by=caller_id
        WHERE public.company_memberships.role<>'owner';
    INSERT INTO public.company_audit_events(company_id,actor_user_id,action,entity_type,entity_key,label)
      VALUES(target_company,caller_id,'member_added','membership',invited_user_id::text,clean_email);
    RETURN jsonb_build_object('status','granted','userId',invited_user_id,'companyId',target_company,
      'companyName',company_label,'email',clean_email,'role',target_role);
  END IF;

  SELECT i.id INTO invitation_id FROM public.company_invitations i
    WHERE i.company_id=target_company AND i.email=clean_email AND i.status='pending'
    FOR UPDATE;
  IF invitation_id IS NULL THEN
    INSERT INTO public.company_invitations(company_id,email,role,token_hash,created_by,expires_at)
      VALUES(target_company,clean_email,target_role,target_token_hash,caller_id,target_expires_at)
      RETURNING id INTO invitation_id;
  ELSE
    UPDATE public.company_invitations
      SET role=target_role,token_hash=target_token_hash,created_by=caller_id,
          created_at=now(),expires_at=target_expires_at
      WHERE id=invitation_id;
  END IF;
  INSERT INTO public.company_audit_events(company_id,actor_user_id,action,entity_type,entity_key,label)
    VALUES(target_company,caller_id,'member_invited','invitation',invitation_id::text,clean_email);
  RETURN jsonb_build_object('status','pending','invitationId',invitation_id,'companyId',target_company,
    'companyName',company_label,'email',clean_email,'role',target_role,'expiresAt',target_expires_at);
END;
$invite$;
REVOKE ALL ON FUNCTION public.create_company_invitation_or_grant(uuid,text,text,text,timestamptz,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_company_invitation_or_grant(uuid,text,text,text,timestamptz,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.accept_company_invitation(target_token_hash text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $accept$
DECLARE
  caller_id uuid := auth.uid();
  caller_email text := lower(trim(auth.jwt()->>'email'));
  verified_claim text := auth.jwt()->>'email_verified';
  invite public.company_invitations%ROWTYPE;
  existing_role text;
  company_label text;
  affected integer;
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING ERRCODE='28000'; END IF;
  IF verified_claim IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'Verify this email address with Keycloak before accepting the company invitation.' USING ERRCODE='42501';
  END IF;
  IF caller_email IS NULL OR caller_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' OR length(caller_email)>254 THEN
    RAISE EXCEPTION 'A verified email claim is required to accept the invitation.' USING ERRCODE='22023';
  END IF;
  IF target_token_hash IS NULL OR target_token_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invitation token is invalid.' USING ERRCODE='22023';
  END IF;

  SELECT i.* INTO invite FROM public.company_invitations i
    WHERE i.token_hash=target_token_hash AND i.status='pending' AND i.expires_at>now()
    FOR UPDATE;
  IF invite.id IS NULL THEN RAISE EXCEPTION 'This invitation is invalid, expired or already used.' USING ERRCODE='P0002'; END IF;
  IF invite.email<>caller_email THEN
    RAISE EXCEPTION 'Sign in with the verified email address that received this invitation.' USING ERRCODE='42501';
  END IF;
  SELECT c.name INTO company_label FROM public.companies c WHERE c.id=invite.company_id;
  IF company_label IS NULL THEN RAISE EXCEPTION 'The invited company no longer exists.' USING ERRCODE='P0002'; END IF;

  INSERT INTO auth.users(id,email) VALUES(caller_id,caller_email)
    ON CONFLICT(id) DO UPDATE SET email=EXCLUDED.email
      WHERE auth.users.email=EXCLUDED.email;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>1 THEN
    RAISE EXCEPTION 'This Keycloak identity is already linked to a different AXIVESTRA email.' USING ERRCODE='23505';
  END IF;

  SELECT m.role INTO existing_role FROM public.company_memberships m
    WHERE m.company_id=invite.company_id AND m.user_id=caller_id;
  IF existing_role='owner' THEN
    RAISE EXCEPTION 'An existing owner cannot accept a member invitation.' USING ERRCODE='23505';
  END IF;
  INSERT INTO public.company_memberships(company_id,user_id,role,created_by,updated_by)
    VALUES(invite.company_id,caller_id,invite.role,invite.created_by,caller_id)
    ON CONFLICT(company_id,user_id) DO UPDATE
      SET role=EXCLUDED.role,updated_by=caller_id
      WHERE public.company_memberships.role<>'owner';

  UPDATE public.company_invitations
    SET status='accepted',accepted_by=caller_id,accepted_at=now()
    WHERE id=invite.id AND status='pending';
  INSERT INTO public.company_audit_events(company_id,actor_user_id,action,entity_type,entity_key,label)
    VALUES(invite.company_id,caller_id,'invitation_accepted','invitation',invite.id::text,invite.email);
  RETURN jsonb_build_object('companyId',invite.company_id,'companyName',company_label,'role',invite.role,'email',invite.email);
END;
$accept$;
REVOKE ALL ON FUNCTION public.accept_company_invitation(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.accept_company_invitation(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_company_invitation(target_invitation uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $revoke$
DECLARE
  caller_id uuid := auth.uid();
  target_company uuid;
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'Authentication required.' USING ERRCODE='28000'; END IF;
  SELECT i.company_id INTO target_company FROM public.company_invitations i
    WHERE i.id=target_invitation AND i.status='pending' FOR UPDATE;
  IF target_company IS NULL THEN RETURN false; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.company_memberships m
    WHERE m.company_id=target_company AND m.user_id=caller_id AND m.role IN ('owner','admin')
  ) THEN RAISE EXCEPTION 'Only this company owner or admin can revoke an invitation.' USING ERRCODE='42501'; END IF;
  UPDATE public.company_invitations
    SET status='revoked',revoked_by=caller_id,revoked_at=now()
    WHERE id=target_invitation AND status='pending';
  INSERT INTO public.company_audit_events(company_id,actor_user_id,action,entity_type,entity_key,label)
    SELECT target_company,caller_id,'invitation_revoked','invitation',i.id::text,i.email
    FROM public.company_invitations i WHERE i.id=target_invitation;
  RETURN true;
END;
$revoke$;
REVOKE ALL ON FUNCTION public.revoke_company_invitation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.revoke_company_invitation(uuid) TO authenticated;

COMMIT;
