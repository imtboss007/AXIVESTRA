-- AXIVESTRA AXI-03: bounded, expiring pilot activation authority.
-- A receipt is a separate owner/admin decision after source approval and profile attachment.
-- It never enables the profile by itself. Every worker request rechecks the receipt.

begin;

create table if not exists public.discovery_pilot_activation_receipts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  profile_id uuid not null,
  purpose text not null check (length(trim(purpose)) between 5 and 500),
  status text not null default 'active' check (status in ('active','revoked')),
  valid_from timestamptz not null default now(),
  expires_at timestamptz not null,
  max_requests integer not null check (max_requests between 1 and 2000),
  requests_used integer not null default 0 check (requests_used >= 0 and requests_used <= max_requests),
  spend_ceiling_inr numeric(12,2) not null default 0 check (spend_ceiling_inr = 0),
  monitoring_owner text not null check (length(trim(monitoring_owner)) between 2 and 120),
  rollback_owner text not null check (length(trim(rollback_owner)) between 2 and 120),
  approved_by uuid not null references auth.users(id) on delete restrict,
  approved_at timestamptz not null default now(),
  revoked_by uuid references auth.users(id) on delete restrict,
  revoked_at timestamptz,
  revocation_reason text check (revocation_reason is null or length(revocation_reason) <= 500),
  created_at timestamptz not null default now(),
  unique (company_id, id),
  foreign key (company_id, profile_id)
    references public.discovery_profiles(company_id, id) on delete cascade,
  check (expires_at > valid_from and expires_at <= valid_from + interval '7 days'),
  check (
    (status = 'active' and revoked_by is null and revoked_at is null)
    or (status = 'revoked' and revoked_by is not null and revoked_at is not null)
  )
);

create unique index if not exists discovery_pilot_one_active_receipt_per_profile
  on public.discovery_pilot_activation_receipts(company_id, profile_id)
  where status = 'active';

create index if not exists discovery_pilot_receipts_company_expiry_idx
  on public.discovery_pilot_activation_receipts(company_id, expires_at desc);

create table if not exists public.discovery_pilot_activation_receipt_sources (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  receipt_id uuid not null,
  source_id uuid not null,
  allowed_paths text[] not null check (cardinality(allowed_paths) between 1 and 50),
  allowed_fields text[] not null check (cardinality(allowed_fields) between 1 and 100),
  max_pages_per_job integer not null check (max_pages_per_job between 1 and 100),
  rate_limit_per_minute integer not null check (rate_limit_per_minute between 1 and 60),
  retention_days integer not null check (retention_days between 1 and 3650),
  created_at timestamptz not null default now(),
  unique (company_id, receipt_id, source_id),
  foreign key (company_id, receipt_id)
    references public.discovery_pilot_activation_receipts(company_id, id) on delete cascade,
  foreign key (company_id, source_id)
    references public.discovery_source_registry(company_id, id) on delete restrict
);

create index if not exists discovery_pilot_receipt_sources_source_idx
  on public.discovery_pilot_activation_receipt_sources(company_id, source_id);

alter table public.discovery_jobs
  add column if not exists activation_receipt_id uuid;

alter table public.discovery_jobs
  drop constraint if exists discovery_jobs_activation_receipt_fk;
alter table public.discovery_jobs
  add constraint discovery_jobs_activation_receipt_fk
  foreign key (company_id, activation_receipt_id)
  references public.discovery_pilot_activation_receipts(company_id, id)
  on delete restrict;

alter table public.discovery_audit_events
  drop constraint if exists discovery_audit_events_action_check;
alter table public.discovery_audit_events
  add constraint discovery_audit_events_action_check check (action in (
    'source_registered','source_approved','source_paused','source_rejected',
    'profile_created','profile_updated','profile_enabled','profile_disabled',
    'profile_source_attached','profile_source_detached',
    'discovery_job_queued','discovery_worker_grant_enabled','discovery_worker_grant_disabled',
    'pilot_activation_approved','pilot_activation_revoked'
  ));

alter table public.discovery_audit_events
  drop constraint if exists discovery_audit_events_entity_type_check;
alter table public.discovery_audit_events
  add constraint discovery_audit_events_entity_type_check check (entity_type in (
    'source','profile','profile_source','discovery_job','discovery_worker_control','pilot_activation'
  ));

alter table public.discovery_pilot_activation_receipts enable row level security;
alter table public.discovery_pilot_activation_receipt_sources enable row level security;

drop policy if exists "company members can view pilot activation receipts" on public.discovery_pilot_activation_receipts;
create policy "company members can view pilot activation receipts"
on public.discovery_pilot_activation_receipts for select to authenticated
using (public.is_company_member(company_id));

drop policy if exists "company members can view pilot activation receipt sources" on public.discovery_pilot_activation_receipt_sources;
create policy "company members can view pilot activation receipt sources"
on public.discovery_pilot_activation_receipt_sources for select to authenticated
using (public.is_company_member(company_id));

revoke all on public.discovery_pilot_activation_receipts from anon, authenticated;
revoke all on public.discovery_pilot_activation_receipt_sources from anon, authenticated;
grant select on public.discovery_pilot_activation_receipts to authenticated;
grant select on public.discovery_pilot_activation_receipt_sources to authenticated;

-- Only the company owner/admin can create a receipt. Source scope is intersected with
-- existing source approvals and attachments again inside this transaction.
create or replace function public.create_discovery_pilot_activation_receipt(
  p_company_id uuid,
  p_profile_id uuid,
  p_actor_user_id uuid,
  p_validity_hours integer,
  p_max_requests integer,
  p_monitoring_owner text,
  p_rollback_owner text,
  p_source_scopes jsonb
) returns public.discovery_pilot_activation_receipts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text;
  v_profile public.discovery_profiles%rowtype;
  v_source public.discovery_source_registry%rowtype;
  v_receipt public.discovery_pilot_activation_receipts%rowtype;
  v_scope jsonb;
  v_source_id uuid;
  v_paths text[];
  v_fields text[];
  v_pages integer;
  v_rate integer;
  v_retention integer;
  v_count integer := 0;
  v_old_receipt_id uuid;
begin
  select role into v_role
    from public.company_memberships
    where company_id = p_company_id and user_id = p_actor_user_id
    for share;
  if p_actor_user_id is null or coalesce(v_role,'') not in ('owner','admin') then
    raise exception 'Only a company owner or admin can approve a pilot activation receipt' using errcode = '42501';
  end if;
  if p_validity_hours is null or p_validity_hours < 1 or p_validity_hours > 168 then
    raise exception 'Pilot receipt validity must be between 1 and 168 hours' using errcode = '22023';
  end if;
  if p_max_requests is null or p_max_requests < 1 or p_max_requests > 2000 then
    raise exception 'Pilot outbound request cap must be between 1 and 2000' using errcode = '22023';
  end if;
  if p_monitoring_owner is null or length(trim(p_monitoring_owner)) not between 2 and 120
    or p_rollback_owner is null or length(trim(p_rollback_owner)) not between 2 and 120 then
    raise exception 'A named monitoring owner and rollback owner are required' using errcode = '22023';
  end if;
  if p_source_scopes is null or jsonb_typeof(p_source_scopes) <> 'array'
    or jsonb_array_length(p_source_scopes) < 1 or jsonb_array_length(p_source_scopes) > 20 then
    raise exception 'Select between 1 and 20 exact approved source scopes' using errcode = '22023';
  end if;

  select * into v_profile
    from public.discovery_profiles
    where company_id = p_company_id and id = p_profile_id
    for update;
  if not found or v_profile.workspace_key <> 'property_loans' or v_profile.discovery_mode <> 'LENDER' then
    raise exception 'A Property Loans LENDER profile is required for this activation receipt' using errcode = '42501';
  end if;
  if v_profile.enabled then
    raise exception 'Disable the Property Loans LENDER profile before issuing a new activation receipt' using errcode = '42501';
  end if;

  -- Use the same profile -> jobs -> receipt lock order as explicit revocation.
  for v_old_receipt_id in
    select id from public.discovery_pilot_activation_receipts
    where company_id = p_company_id and profile_id = p_profile_id and status = 'active'
  loop
    update public.discovery_jobs
      set status = 'cancelled', lease_owner = null, lease_expires_at = null, heartbeat_at = null,
          finished_at = clock_timestamp(), updated_at = clock_timestamp()
      where company_id = p_company_id and activation_receipt_id = v_old_receipt_id
        and status in ('queued','running');
    update public.discovery_pilot_activation_receipts
      set status = 'revoked', revoked_by = p_actor_user_id, revoked_at = clock_timestamp(),
          revocation_reason = 'Superseded by a replacement owner/admin activation receipt'
      where company_id = p_company_id and id = v_old_receipt_id and status = 'active';
  end loop;

  insert into public.discovery_pilot_activation_receipts(
    company_id, profile_id, purpose, status, valid_from, expires_at,
    max_requests, requests_used, spend_ceiling_inr, monitoring_owner,
    rollback_owner, approved_by, approved_at
  ) values (
    p_company_id, p_profile_id, v_profile.purpose, 'active', clock_timestamp(),
    clock_timestamp() + make_interval(hours => p_validity_hours),
    p_max_requests, 0, 0, trim(p_monitoring_owner), trim(p_rollback_owner),
    p_actor_user_id, clock_timestamp()
  ) returning * into v_receipt;

  for v_scope in select value from jsonb_array_elements(p_source_scopes)
  loop
    if jsonb_typeof(v_scope) <> 'object'
      or jsonb_typeof(v_scope->'allowed_paths') <> 'array'
      or jsonb_typeof(v_scope->'allowed_fields') <> 'array' then
      raise exception 'Each pilot source scope must enumerate allowed paths and fields' using errcode = '22023';
    end if;

    v_source_id := (v_scope->>'source_id')::uuid;
    v_paths := array(select jsonb_array_elements_text(v_scope->'allowed_paths'));
    v_fields := array(select jsonb_array_elements_text(v_scope->'allowed_fields'));
    v_pages := (v_scope->>'max_pages_per_job')::integer;
    v_rate := (v_scope->>'rate_limit_per_minute')::integer;
    v_retention := (v_scope->>'retention_days')::integer;

    select * into v_source
      from public.discovery_source_registry
      where company_id = p_company_id and id = v_source_id and status = 'approved'
      for share;
    if not found
      or v_source.source_type = 'manual_research'
      or v_source.connector_key = 'manual_research'
      or v_source.automation_access <> 'allowed'
      or v_source.internal_use <> 'allowed'
      or v_source.commercial_use <> 'allowed'
      or v_source.redistribution <> 'allowed'
      or not (v_profile.purpose = any(v_source.allowed_purposes)) then
      raise exception 'A selected source is not an attached, rights-approved source for this exact profile purpose' using errcode = '42501';
    end if;

    if not exists (
      select 1 from public.discovery_profile_sources
      where company_id = p_company_id and profile_id = p_profile_id and source_id = v_source_id
    ) then
      raise exception 'Every activation source must already be attached to the disabled Property Loans profile' using errcode = '42501';
    end if;
    if cardinality(v_paths) < 1 or cardinality(v_fields) < 1
      or not (v_paths <@ v_source.allowed_paths)
      or not (v_fields <@ v_source.allowed_fields) then
      raise exception 'Activation paths and fields must be a non-empty subset of the approved source allow-list' using errcode = '42501';
    end if;
    if v_pages < 1 or v_pages > least(v_source.max_pages_per_job, 5)
      or v_rate < 1 or v_rate > least(v_source.rate_limit_per_minute, 2)
      or v_retention < 1 or v_retention > least(v_source.retention_days, 30) then
      raise exception 'Pilot page, request-rate and retention limits exceed the conservative pilot bounds' using errcode = '42501';
    end if;

    insert into public.discovery_pilot_activation_receipt_sources(
      company_id, receipt_id, source_id, allowed_paths, allowed_fields,
      max_pages_per_job, rate_limit_per_minute, retention_days
    ) values (
      p_company_id, v_receipt.id, v_source_id, v_paths, v_fields, v_pages, v_rate, v_retention
    );
    v_count := v_count + 1;
  end loop;

  if v_count <> jsonb_array_length(p_source_scopes) then
    raise exception 'Every selected source scope must be unique and valid' using errcode = '22023';
  end if;

  insert into public.discovery_audit_events(
    company_id, actor_user_id, action, entity_type, entity_id, details
  ) values (
    p_company_id, p_actor_user_id, 'pilot_activation_approved', 'pilot_activation', v_receipt.id,
    jsonb_build_object(
      'profileId', p_profile_id, 'purpose', v_profile.purpose,
      'sourceCount', v_count, 'validFrom', v_receipt.valid_from, 'expiresAt', v_receipt.expires_at,
      'maxRequests', v_receipt.max_requests, 'spendCeilingInr', 0,
      'monitoringOwner', v_receipt.monitoring_owner, 'rollbackOwner', v_receipt.rollback_owner
    )
  );

  return v_receipt;
end;
$$;

create or replace function public.revoke_discovery_pilot_activation_receipt(
  p_company_id uuid,
  p_receipt_id uuid,
  p_actor_user_id uuid,
  p_reason text
) returns table (receipt_id uuid, revoked_at timestamptz, cancelled_jobs integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text;
  v_receipt public.discovery_pilot_activation_receipts%rowtype;
  v_cancelled integer := 0;
begin
  select role into v_role from public.company_memberships
    where company_id = p_company_id and user_id = p_actor_user_id for share;
  if p_actor_user_id is null or v_role not in ('owner','admin') then
    raise exception 'Only a company owner or admin can revoke a pilot activation receipt' using errcode = '42501';
  end if;
  if p_reason is null or length(trim(p_reason)) not between 10 and 500 then
    raise exception 'A revocation reason of 10 to 500 characters is required' using errcode = '22023';
  end if;

  select * into v_receipt from public.discovery_pilot_activation_receipts
    where company_id = p_company_id and id = p_receipt_id and status = 'active';
  if not found then
    raise exception 'An active pilot activation receipt was not found' using errcode = 'P0002';
  end if;

  -- Disable/cancel before locking the receipt row, matching worker request lock order.
  update public.discovery_profiles
    set enabled = false, updated_by = p_actor_user_id, updated_at = clock_timestamp()
    where company_id = p_company_id and id = v_receipt.profile_id;
  update public.discovery_jobs
    set status = 'cancelled', lease_owner = null, lease_expires_at = null, heartbeat_at = null,
        finished_at = clock_timestamp(), updated_at = clock_timestamp()
    where company_id = p_company_id and activation_receipt_id = p_receipt_id
      and status in ('queued','running');
  get diagnostics v_cancelled = row_count;

  update public.discovery_pilot_activation_receipts
    set status = 'revoked', revoked_by = p_actor_user_id, revoked_at = clock_timestamp(),
        revocation_reason = trim(p_reason)
    where company_id = p_company_id and id = p_receipt_id and status = 'active'
    returning * into v_receipt;
  if not found then
    raise exception 'The pilot activation receipt was already revoked' using errcode = 'P0002';
  end if;

  insert into public.discovery_audit_events(
    company_id, actor_user_id, action, entity_type, entity_id, details
  ) values (
    p_company_id, p_actor_user_id, 'pilot_activation_revoked', 'pilot_activation', p_receipt_id,
    jsonb_build_object('profileId', v_receipt.profile_id, 'reason', trim(p_reason),
      'cancelledJobs', v_cancelled)
  );

  return query select p_receipt_id, v_receipt.revoked_at, v_cancelled;
end;
$$;

-- Database-level backstop: the enqueue RPC cannot create a Property Loans LENDER
-- job without an active receipt and an exact receipt source/path/field scope.
create or replace function public.enforce_discovery_pilot_job_scope()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.discovery_profiles%rowtype;
  v_receipt public.discovery_pilot_activation_receipts%rowtype;
  v_scope public.discovery_pilot_activation_receipt_sources%rowtype;
  v_receipt_id uuid;
  v_url text;
  v_path text;
  v_requested_fields text[];
  v_requested_paths text[];
  v_candidate_count integer;
begin
  select * into v_profile from public.discovery_profiles
    where company_id = new.company_id and id = new.profile_id;
  if not found then raise exception 'Discovery profile was not found' using errcode = '23503'; end if;

  if v_profile.workspace_key = 'property_loans' and v_profile.discovery_mode = 'LENDER' then
    v_receipt_id := nullif(new.payload->>'activationReceiptId','')::uuid;
    if v_receipt_id is null then
      raise exception 'Property Loans LENDER jobs require a bounded activation receipt' using errcode = '42501';
    end if;
    select * into v_receipt from public.discovery_pilot_activation_receipts
      where company_id = new.company_id and id = v_receipt_id and profile_id = new.profile_id
        and status = 'active' and valid_from <= clock_timestamp() and expires_at > clock_timestamp()
      for share;
    if not found then raise exception 'Pilot activation receipt is revoked, expired or outside scope' using errcode = '42501'; end if;

    select * into v_scope from public.discovery_pilot_activation_receipt_sources
      where company_id = new.company_id and receipt_id = v_receipt_id and source_id = new.source_id;
    if not found then raise exception 'This source is not included in the pilot activation receipt' using errcode = '42501'; end if;

    v_candidate_count := jsonb_array_length(new.payload->'candidateUrls');
    if v_candidate_count < 1 or v_candidate_count > v_scope.max_pages_per_job then
      raise exception 'Candidate URL count exceeds the pilot receipt page limit' using errcode = '22023';
    end if;

    v_requested_fields := array(select jsonb_array_elements_text(new.payload->'activationAllowedFields'));
    v_requested_paths := array(select jsonb_array_elements_text(new.payload->'activationAllowedPaths'));
    if cardinality(v_requested_fields) <> cardinality(v_scope.allowed_fields)
      or not (v_requested_fields <@ v_scope.allowed_fields)
      or cardinality(v_requested_paths) <> cardinality(v_scope.allowed_paths)
      or not (v_requested_paths <@ v_scope.allowed_paths)
      or (new.payload->>'pilotRetentionDays')::integer <> v_scope.retention_days then
      raise exception 'Job policy snapshot does not match its activation receipt scope' using errcode = '42501';
    end if;

    for v_url in select jsonb_array_elements_text(new.payload->'candidateUrls')
    loop
      v_path := regexp_replace(v_url, '^https://[^/]+', '');
      v_path := regexp_replace(v_path, '[?#].*$', '');
      if v_path = '' then v_path := '/'; end if;
      if not exists (
        select 1 from unnest(v_scope.allowed_paths) as approved_path
        where v_path = regexp_replace(approved_path, '/+$', '')
          or v_path like regexp_replace(approved_path, '/+$', '') || '/%'
          or approved_path = '/'
      ) then
        raise exception 'Candidate URL is outside the pilot receipt path allow-list' using errcode = '42501';
      end if;
    end loop;
    new.activation_receipt_id := v_receipt_id;
  else
    if nullif(new.payload->>'activationReceiptId','') is not null then
      raise exception 'Pilot activation receipts are only valid for Property Loans LENDER jobs' using errcode = '42501';
    end if;
    new.activation_receipt_id := null;
  end if;
  return new;
end;
$$;

drop trigger if exists discovery_jobs_pilot_activation_scope on public.discovery_jobs;
create trigger discovery_jobs_pilot_activation_scope
before insert on public.discovery_jobs
for each row execute function public.enforce_discovery_pilot_job_scope();

-- Claims and heartbeats stop as soon as the receipt expires, is revoked or reaches
-- its request cap. The company worker grant remains an additional independent gate.
create or replace function public.claim_enabled_discovery_job(
  p_worker_id text,
  p_lease_seconds integer default 90
) returns setof public.discovery_jobs
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_job public.discovery_jobs%rowtype;
  v_now timestamptz := clock_timestamp();
begin
  if p_worker_id is null or length(trim(p_worker_id)) < 8 or length(p_worker_id) > 160 then
    raise exception 'Invalid discovery worker identity' using errcode = '22023';
  end if;
  if p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'Lease duration must be between 15 and 300 seconds' using errcode = '22023';
  end if;

  update public.discovery_jobs
    set status = case when attempts >= max_attempts then 'failed' else 'queued' end,
        lease_owner = null, lease_expires_at = null, heartbeat_at = null,
        finished_at = case when attempts >= max_attempts then v_now else null end,
        available_at = case when attempts >= max_attempts then available_at
          else v_now + make_interval(secs => least(30 * greatest(attempts, 1), 300)) end,
        last_error_code = coalesce(last_error_code, 'WORKER_LEASE_EXPIRED'),
        last_error_message = coalesce(last_error_message, 'Previous worker lease expired before completion.'),
        updated_at = v_now
    where status = 'running' and lease_expires_at <= v_now;

  select j.* into v_job
    from public.discovery_jobs j
    join public.discovery_profiles p
      on p.company_id = j.company_id and p.id = j.profile_id and p.enabled = true
    join public.discovery_source_registry s
      on s.company_id = j.company_id and s.id = j.source_id and s.status = 'approved'
    join public.discovery_profile_sources ps
      on ps.company_id = j.company_id and ps.profile_id = j.profile_id and ps.source_id = j.source_id
    join public.discovery_company_worker_controls wc
      on wc.company_id = j.company_id and wc.enabled = true and wc.expires_at > v_now
    where j.status = 'queued' and j.available_at <= v_now and j.attempts < j.max_attempts
      and (
        p.workspace_key <> 'property_loans' or p.discovery_mode <> 'LENDER'
        or exists (
          select 1 from public.discovery_pilot_activation_receipts r
          join public.discovery_pilot_activation_receipt_sources rs
            on rs.company_id = r.company_id and rs.receipt_id = r.id and rs.source_id = j.source_id
          where r.company_id = j.company_id and r.id = j.activation_receipt_id
            and r.status = 'active' and r.valid_from <= v_now and r.expires_at > v_now
            and r.requests_used < r.max_requests
        )
      )
    order by j.available_at, j.created_at
    for update of j skip locked
    limit 1;

  if not found then return; end if;

  update public.discovery_jobs
    set status = 'running', attempts = attempts + 1,
        lease_owner = p_worker_id,
        lease_expires_at = v_now + make_interval(secs => p_lease_seconds),
        heartbeat_at = v_now,
        started_at = coalesce(started_at, v_now),
        updated_at = v_now
    where id = v_job.id
    returning * into v_job;

  return next v_job;
end;
$$;

create or replace function public.heartbeat_discovery_job(
  p_job_id uuid,
  p_worker_id text,
  p_lease_seconds integer default 90
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_updated integer;
begin
  if p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'Lease duration must be between 15 and 300 seconds' using errcode = '22023';
  end if;
  update public.discovery_jobs j
    set heartbeat_at = clock_timestamp(),
        lease_expires_at = clock_timestamp() + make_interval(secs => p_lease_seconds),
        updated_at = clock_timestamp()
    where j.id = p_job_id and j.status = 'running'
      and j.lease_owner = p_worker_id and j.lease_expires_at > clock_timestamp()
      and exists (
        select 1 from public.discovery_company_worker_controls wc
        where wc.company_id = j.company_id and wc.enabled = true
          and wc.expires_at > clock_timestamp()
      )
      and (
        not exists (
          select 1 from public.discovery_profiles p
          where p.company_id = j.company_id and p.id = j.profile_id
            and p.workspace_key = 'property_loans' and p.discovery_mode = 'LENDER'
        )
        or exists (
          select 1 from public.discovery_pilot_activation_receipts r
          join public.discovery_pilot_activation_receipt_sources rs
            on rs.company_id = r.company_id and rs.receipt_id = r.id and rs.source_id = j.source_id
          where r.company_id = j.company_id and r.id = j.activation_receipt_id
            and r.status = 'active' and r.valid_from <= clock_timestamp()
            and r.expires_at > clock_timestamp() and r.requests_used < r.max_requests
        )
      );
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

create or replace function public.consume_discovery_pilot_activation_request(
  p_company_id uuid,
  p_receipt_id uuid
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_receipt public.discovery_pilot_activation_receipts%rowtype;
begin
  update public.discovery_pilot_activation_receipts
    set requests_used = requests_used + 1
    where company_id = p_company_id and id = p_receipt_id
      and status = 'active' and requests_used < max_requests
    returning * into v_receipt;
  if not found then
    raise exception 'Pilot activation request cap is exhausted or the receipt is no longer active' using errcode = '42501';
  end if;
  if v_receipt.requests_used >= v_receipt.max_requests then
    update public.discovery_profiles
      set enabled = false, updated_by = v_receipt.approved_by, updated_at = clock_timestamp()
      where company_id = p_company_id and id = v_receipt.profile_id;
    update public.discovery_jobs
      set status = 'cancelled', lease_owner = null, lease_expires_at = null, heartbeat_at = null,
          finished_at = clock_timestamp(), updated_at = clock_timestamp()
      where company_id = p_company_id and activation_receipt_id = p_receipt_id
        and status in ('queued','running');
  end if;
end;
$$;

create or replace function public.reserve_discovery_fetch_request(
  p_company_id uuid,
  p_source_id uuid,
  p_job_id uuid,
  p_worker_id text
) returns table (allowed boolean, remaining integer, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_source public.discovery_source_registry%rowtype;
  v_job public.discovery_jobs%rowtype;
  v_receipt public.discovery_pilot_activation_receipts%rowtype;
  v_scope public.discovery_pilot_activation_receipt_sources%rowtype;
  v_quota public.discovery_source_quota_windows%rowtype;
  v_now timestamptz := clock_timestamp();
  v_limit integer;
  v_elapsed numeric;
  v_retry_after integer;
  v_min_interval numeric;
  v_is_pilot boolean := false;
begin
  if p_worker_id is null or length(trim(p_worker_id)) < 8 or length(p_worker_id) > 160 then
    raise exception 'Invalid discovery worker identity' using errcode = '22023';
  end if;

  select * into v_source
    from public.discovery_source_registry
    where id = p_source_id and company_id = p_company_id and status = 'approved'
    for share;
  if not found then
    raise exception 'Discovery source is not approved for this company' using errcode = '42501';
  end if;

  select j.* into v_job
    from public.discovery_jobs j
    join public.discovery_profiles p
      on p.company_id = j.company_id and p.id = j.profile_id and p.enabled = true
    join public.discovery_profile_sources ps
      on ps.company_id = j.company_id and ps.profile_id = j.profile_id and ps.source_id = j.source_id
    join public.discovery_company_worker_controls wc
      on wc.company_id = j.company_id and wc.enabled = true and wc.expires_at > v_now
    where j.id = p_job_id and j.company_id = p_company_id
      and j.source_id = p_source_id and j.status = 'running'
      and j.lease_owner = p_worker_id and j.lease_expires_at > v_now
    for share of j, ps, wc;
  if not found then
    raise exception 'Discovery job lease, profile, source link or worker enablement is no longer valid' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.discovery_profiles
    where company_id = p_company_id and id = v_job.profile_id
      and workspace_key = 'property_loans' and discovery_mode = 'LENDER'
  ) then
    v_is_pilot := true;
    select * into v_receipt from public.discovery_pilot_activation_receipts
      where company_id = p_company_id and id = v_job.activation_receipt_id
        and profile_id = v_job.profile_id and status = 'active'
        and valid_from <= v_now and expires_at > v_now
      for update;
    if not found then
      raise exception 'Property Loans pilot activation receipt is expired or revoked' using errcode = '42501';
    end if;
    select * into v_scope from public.discovery_pilot_activation_receipt_sources
      where company_id = p_company_id and receipt_id = v_receipt.id and source_id = p_source_id;
    if not found then
      raise exception 'Source is outside the Property Loans pilot receipt scope' using errcode = '42501';
    end if;
    if v_receipt.requests_used >= v_receipt.max_requests then
      return query select false, 0, 1;
      return;
    end if;
    v_limit := least(v_source.rate_limit_per_minute, v_scope.rate_limit_per_minute);
  else
    v_limit := v_source.rate_limit_per_minute;
  end if;

  insert into public.discovery_source_quota_windows(source_id, window_started_at, requests_used, updated_at)
    values (p_source_id, v_now, 0, v_now)
    on conflict (source_id) do nothing;

  select * into v_quota from public.discovery_source_quota_windows
    where source_id = p_source_id for update;

  v_min_interval := ceil(60.0 / v_limit);
  v_elapsed := extract(epoch from (v_now - v_quota.window_started_at));

  if v_quota.last_request_at is not null then
    v_retry_after := ceil(extract(epoch from (
      v_quota.last_request_at + make_interval(secs => v_min_interval::integer) - v_now
    )))::integer;
    if v_retry_after > 0 then
      return query select false, greatest(v_limit - v_quota.requests_used, 0), v_retry_after;
      return;
    end if;
  end if;

  if v_elapsed >= 60 then
    if v_is_pilot then
      perform public.consume_discovery_pilot_activation_request(p_company_id, v_receipt.id);
    end if;
    update public.discovery_source_quota_windows
      set window_started_at = v_now, requests_used = 1, last_request_at = v_now, updated_at = v_now
      where source_id = p_source_id;
    return query select true, greatest(v_limit - 1, 0), 0;
    return;
  end if;

  if v_quota.requests_used >= v_limit then
    return query select false, 0, greatest(1, ceil(60 - v_elapsed)::integer);
    return;
  end if;

  if v_is_pilot then
    perform public.consume_discovery_pilot_activation_request(p_company_id, v_receipt.id);
  end if;
  update public.discovery_source_quota_windows
    set requests_used = requests_used + 1, last_request_at = v_now, updated_at = v_now
    where source_id = p_source_id;

  return query select true, greatest(v_limit - v_quota.requests_used - 1, 0), 0;
end;
$$;

revoke all on function public.consume_discovery_pilot_activation_request(uuid,uuid) from public, anon, authenticated;
grant execute on function public.consume_discovery_pilot_activation_request(uuid,uuid) to service_role;
revoke all on function public.create_discovery_pilot_activation_receipt(uuid,uuid,uuid,integer,integer,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_discovery_pilot_activation_receipt(uuid,uuid,uuid,integer,integer,text,text,jsonb) to service_role;
revoke all on function public.revoke_discovery_pilot_activation_receipt(uuid,uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.revoke_discovery_pilot_activation_receipt(uuid,uuid,uuid,text) to service_role;
revoke all on function public.enforce_discovery_pilot_job_scope() from public, anon, authenticated;
revoke all on function public.claim_enabled_discovery_job(text,integer) from public, anon, authenticated;
grant execute on function public.claim_enabled_discovery_job(text,integer) to service_role;
revoke all on function public.heartbeat_discovery_job(uuid,text,integer) from public, anon, authenticated;
grant execute on function public.heartbeat_discovery_job(uuid,text,integer) to service_role;
revoke all on function public.reserve_discovery_fetch_request(uuid,uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.reserve_discovery_fetch_request(uuid,uuid,uuid,text) to service_role;

comment on table public.discovery_pilot_activation_receipts is
  'Auditable, expiring owner/admin authority for a bounded Property Loans LENDER pilot. Does not enable the profile by itself.';
comment on table public.discovery_pilot_activation_receipt_sources is
  'Per-source paths, fields, page, request-rate and retention scope included in a pilot activation receipt.';
comment on column public.discovery_pilot_activation_receipts.max_requests is
  'Hard ceiling on outbound HTTP requests; enforced atomically by reserve_discovery_fetch_request, including robots and redirect requests.';
comment on column public.discovery_pilot_activation_receipts.spend_ceiling_inr is
  'AXI-03 pilot permits zero paid-provider spend. Paid-provider spend requires a separately designed and enforced approval path.';

commit;
