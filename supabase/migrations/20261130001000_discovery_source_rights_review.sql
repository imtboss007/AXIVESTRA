-- AXIVESTRA AXI-03: explicit source-use rights are a prerequisite for approval.
-- Existing records are left untouched; legacy approved rows without recorded rights
-- fail closed in the shared runtime policy until a reviewer explicitly re-approves them.

alter table public.discovery_source_registry
  add column if not exists automation_access text not null default 'not_established'
    check (automation_access in ('allowed','manual_only','not_allowed','not_established')),
  add column if not exists internal_use text not null default 'not_established'
    check (internal_use in ('allowed','restricted','not_allowed','not_established')),
  add column if not exists commercial_use text not null default 'not_established'
    check (commercial_use in ('allowed','restricted','not_allowed','not_established')),
  add column if not exists redistribution text not null default 'not_established'
    check (redistribution in ('allowed','restricted','not_allowed','not_established'));

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'discovery_source_registry_approved_rights_check'
      and conrelid = 'public.discovery_source_registry'::regclass
  ) then
    alter table public.discovery_source_registry
      add constraint discovery_source_registry_approved_rights_check
      check (
        status <> 'approved'
        or (
          internal_use = 'allowed'
          and commercial_use = 'allowed'
          and redistribution = 'allowed'
          and (
            (source_type = 'manual_research' and automation_access = 'manual_only')
            or
            (source_type <> 'manual_research' and automation_access = 'allowed')
          )
        )
      ) not valid;
  end if;
end
$$;

comment on column public.discovery_source_registry.automation_access is
  'Explicit rights decision for automated retrieval: allowed, manual_only, not_allowed or not_established. Only allowed is eligible for automated source fetch.';
comment on column public.discovery_source_registry.internal_use is
  'Explicit source-terms decision for internal use. Approval requires allowed; restricted, not_allowed and not_established remain ineligible.';
comment on column public.discovery_source_registry.commercial_use is
  'Explicit source-terms decision for commercial use. Approval requires allowed; restricted, not_allowed and not_established remain ineligible.';
comment on column public.discovery_source_registry.redistribution is
  'Explicit source-terms decision for redistribution of permitted outputs. Approval requires allowed; restricted, not_allowed and not_established remain ineligible.';

comment on constraint discovery_source_registry_approved_rights_check on public.discovery_source_registry is
  'Approved sources must have explicit use rights; manual research is never eligible for automated fetch.';
