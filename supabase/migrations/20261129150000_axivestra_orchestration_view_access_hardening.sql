-- AXIVESTRA E20.8: least-privilege orchestration catalogue and read projections.
-- No orchestration rows, worker credentials, grants, approvals or dispatch state are changed.
-- Security-definer projections are retained only where they deliberately expose safe columns
-- from service-role-only base tables; anonymous access and all view DML are removed.

begin;

-- These two tables are immutable, global stage/workflow catalogues. Authenticated users
-- need read access to plan and display workflows; anonymous clients do not.
alter table public.discovery_orchestration_stage_registry enable row level security;
alter table public.discovery_orchestration_workflows enable row level security;

drop policy if exists discovery_orchestration_stage_registry_authenticated_read
  on public.discovery_orchestration_stage_registry;
create policy discovery_orchestration_stage_registry_authenticated_read
  on public.discovery_orchestration_stage_registry
  for select to authenticated
  using (true);

drop policy if exists discovery_orchestration_workflows_authenticated_read
  on public.discovery_orchestration_workflows;
create policy discovery_orchestration_workflows_authenticated_read
  on public.discovery_orchestration_workflows
  for select to authenticated
  using (true);

-- No anonymous grants and no direct writes are needed on these reference catalogues.
revoke all on public.discovery_orchestration_stage_registry,
              public.discovery_orchestration_workflows
  from public, anon, authenticated, service_role;
grant select on public.discovery_orchestration_stage_registry,
               public.discovery_orchestration_workflows
  to authenticated, service_role;

-- These views are read projections. In particular:
--   * worker_directory excludes credential_hash;
--   * execution_lease_inbox excludes lease_token_hash;
--   * the membership-gated helper views are consumed by the preflight projection;
--   * operations_inbox excludes source bodies and all worker/lease credential hashes.
-- Keep authenticated and service-role SELECT only; remove the default broad anon/view DML
-- grants that can otherwise make a SECURITY DEFINER view an unintended write surface.
revoke all on public.discovery_orchestration_worker_directory,
              public.discovery_orchestration_execution_lease_inbox,
              public.discovery_orchestration_company_worker_gate,
              public.discovery_orchestration_active_worker_stage_scopes,
              public.discovery_orchestration_execution_inbox,
              public.discovery_orchestration_attempt_inbox,
              public.discovery_orchestration_operations_inbox
  from public, anon, authenticated, service_role;

grant select on public.discovery_orchestration_worker_directory,
                public.discovery_orchestration_execution_lease_inbox,
                public.discovery_orchestration_company_worker_gate,
                public.discovery_orchestration_active_worker_stage_scopes,
                public.discovery_orchestration_execution_inbox,
                public.discovery_orchestration_attempt_inbox,
                public.discovery_orchestration_operations_inbox
  to authenticated, service_role;

-- The execution inbox reads only two base tables that already grant SELECT to
-- authenticated with company-membership RLS. Use invoker rights so the base-table
-- policies are enforced directly instead of relying on a definer view.
alter view public.discovery_orchestration_execution_inbox
  set (security_invoker = true);

comment on view public.discovery_orchestration_worker_directory is
  'E20.8: authenticated read-only owner/admin projection. SECURITY DEFINER is retained because the credential-bearing base table is service-role-only; this view deliberately omits credential_hash. Anonymous access and all DML are revoked.';
comment on view public.discovery_orchestration_execution_lease_inbox is
  'E20.8: authenticated read-only company-membership projection. SECURITY DEFINER is retained because the lease base table is service-role-only; this view deliberately omits lease_token_hash. Anonymous access and all DML are revoked.';
comment on view public.discovery_orchestration_company_worker_gate is
  'E20.8: internal membership-gated preflight projection over a service-role-only company gate table. Read-only; anonymous access and all DML are revoked.';
comment on view public.discovery_orchestration_active_worker_stage_scopes is
  'E20.8: internal membership-gated preflight projection over the service-role-only worker identity catalogue. Read-only; anonymous access and all DML are revoked.';
comment on view public.discovery_orchestration_execution_inbox is
  'E20.8: company-scoped read-only projection using invoker rights; underlying authenticated SELECT grants and company-membership RLS remain authoritative.';
comment on view public.discovery_orchestration_attempt_inbox is
  'E20.8: authenticated read-only company-membership projection over service-role-only attempt receipts. SECURITY DEFINER is retained to expose only safe attempt metadata. Anonymous access and all DML are revoked.';
comment on view public.discovery_orchestration_operations_inbox is
  'E20.8: authenticated read-only company-membership projection. SECURITY DEFINER is retained to expose operational telemetry from service-role-only lease and worker tables while omitting credential hashes and raw source content. Anonymous access and all DML are revoked.';

commit;
