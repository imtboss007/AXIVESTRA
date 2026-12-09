-- AXIVESTRA company invitation lifecycle.
-- Membership remains the authorization source; this table tracks invitation state only.
create table if not exists public.company_invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null check (length(trim(email)) between 3 and 254),
  invited_user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','manager','staff','read_only')),
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  invited_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  revoked_at timestamptz
);

create index if not exists company_invitations_company_status_idx
  on public.company_invitations(company_id, status, created_at desc);
create index if not exists company_invitations_recipient_status_idx
  on public.company_invitations(invited_user_id, status, created_at desc);

create unique index if not exists company_invitations_one_pending_email_idx
  on public.company_invitations(company_id, lower(email))
  where status = 'pending';

alter table public.company_invitations enable row level security;
revoke all on table public.company_invitations from anon, authenticated;
grant select on table public.company_invitations to authenticated;

create policy "company admins and invited users can view invitation metadata"
on public.company_invitations for select to authenticated
using (
  invited_user_id = (select auth.uid())
  or public.has_company_role(company_id, array['owner','admin'])
);

-- Only the invited account can accept its own active invitation.
-- Membership is granted atomically on acceptance, never when the email is merely sent.
create or replace function public.accept_company_invitation(target_invitation uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $
declare
  target_company uuid;
  target_role text;
  inviter uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.';
  end if;

  select company_id, role, invited_by
    into target_company, target_role, inviter
  from public.company_invitations
  where id = target_invitation
    and invited_user_id = auth.uid()
    and status = 'pending'
    and expires_at > now()
  for update;

  if not found then
    return false;
  end if;

  update public.company_invitations
  set status = 'accepted', accepted_at = now()
  where id = target_invitation and invited_user_id = auth.uid() and status = 'pending';

  if not found then
    return false;
  end if;

  insert into public.company_memberships(company_id, user_id, role, created_by, updated_by)
  values (target_company, auth.uid(), target_role, inviter, auth.uid())
  on conflict (company_id, user_id) do update
    set role = excluded.role, updated_by = auth.uid()
    where public.company_memberships.role <> 'owner';

  return true;
end;
$;

-- Only a company owner/admin can revoke a still-pending invitation.
-- No company membership has been created before acceptance; personal data is untouched.
create or replace function public.revoke_company_invitation(target_invitation uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_company uuid;
  revoked boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.';
  end if;

  select company_id
    into target_company
  from public.company_invitations
  where id = target_invitation and status = 'pending'
  for update;

  if not found then
    return false;
  end if;

  if not public.has_company_role(target_company, array['owner','admin']) then
    raise exception 'Only this company owner or admin can revoke an invitation.';
  end if;

  update public.company_invitations
  set status = 'revoked', revoked_at = now()
  where id = target_invitation and status = 'pending';

  revoked := found;
  return revoked;
end;
$$;

revoke all on function public.accept_company_invitation(uuid) from public;
revoke all on function public.revoke_company_invitation(uuid) from public;
grant execute on function public.accept_company_invitation(uuid) to authenticated;
grant execute on function public.revoke_company_invitation(uuid) to authenticated;
