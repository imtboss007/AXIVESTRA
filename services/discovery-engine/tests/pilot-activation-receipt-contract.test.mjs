import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../../../supabase/migrations/20261204081200_discovery_pilot_activation_receipts.sql", import.meta.url), "utf8");
const handler = await readFile(new URL("../../../supabase/functions/discovery-control/index.ts", import.meta.url), "utf8");
const manager = await readFile(new URL("../../../src/DiscoverySourceManager.tsx", import.meta.url), "utf8");
const worker = await readFile(new URL("../../discovery-worker/worker.mjs", import.meta.url), "utf8");

test("Property Loans activation receipts are separate, expiring and bounded records", () => {
  assert.match(migration, /create table if not exists public\.discovery_pilot_activation_receipts/);
  assert.match(migration, /create table if not exists public\.discovery_pilot_activation_receipt_sources/);
  assert.match(migration, /max_requests integer not null check \(max_requests between 1 and 2000\)/);
  assert.match(migration, /requests_used integer not null default 0/);
  assert.match(migration, /expires_at timestamptz not null/);
  assert.match(migration, /spend_ceiling_inr numeric\(12,2\) not null default 0 check \(spend_ceiling_inr = 0\)/);
  assert.match(migration, /monitoring_owner text not null/);
  assert.match(migration, /rollback_owner text not null/);
  assert.match(migration, /expires_at <= valid_from \+ interval '7 days'/);
  assert.match(migration, /one_active_receipt_per_profile/);
});

test("only a company owner/admin can create or revoke a receipt and source scope is revalidated transactionally", () => {
  assert.match(migration, /create or replace function public\.create_discovery_pilot_activation_receipt/);
  assert.match(migration, /coalesce\(v_role,''\) not in \('owner','admin'\)/);
  assert.match(migration, /v_profile.workspace_key <> 'property_loans' or v_profile.discovery_mode <> 'LENDER'/);
  assert.match(migration, /not \(v_paths <@ v_source\.allowed_paths\)/);
  assert.match(migration, /not \(v_fields <@ v_source\.allowed_fields\)/);
  assert.match(migration, /v_source\.automation_access <> 'allowed'/);
  assert.match(migration, /v_source\.commercial_use <> 'allowed'/);
  assert.match(migration, /create or replace function public\.revoke_discovery_pilot_activation_receipt/);
  assert.match(migration, /pilot_activation_approved/);
  assert.match(migration, /pilot_activation_revoked/);
});

test("Property Loans LENDER jobs are database-bound to active exact source, path, field and retention scopes", () => {
  assert.match(migration, /create or replace function public\.enforce_discovery_pilot_job_scope/);
  assert.match(migration, /Property Loans LENDER jobs require a bounded activation receipt/);
  assert.match(migration, /activationAllowedFields/);
  assert.match(migration, /activationAllowedPaths/);
  assert.match(migration, /pilotRetentionDays/);
  assert.match(migration, /Candidate URL is outside the pilot receipt path allow-list/);
  assert.match(migration, /before insert on public\.discovery_jobs/);
});

test("worker claim, heartbeat and every outbound request recheck pilot validity and total request cap", () => {
  const claimStart = migration.indexOf("create or replace function public.claim_enabled_discovery_job");
  const heartbeatStart = migration.indexOf("create or replace function public.heartbeat_discovery_job", claimStart);
  const reserveStart = migration.indexOf("create or replace function public.reserve_discovery_fetch_request", heartbeatStart);
  const grantStart = migration.indexOf("revoke all on function public.create_discovery_pilot_activation_receipt", reserveStart);
  const claim = migration.slice(claimStart, heartbeatStart);
  const heartbeat = migration.slice(heartbeatStart, reserveStart);
  const reserve = migration.slice(reserveStart, grantStart);
  assert.match(claim, /r\.status = 'active'/);
  assert.match(claim, /r\.expires_at > v_now/);
  assert.match(claim, /r\.requests_used < r\.max_requests/);
  assert.match(heartbeat, /r\.expires_at > clock_timestamp\(\)/);
  assert.match(heartbeat, /r\.requests_used < r\.max_requests/);
  assert.match(reserve, /for update/);
  assert.match(reserve, /v_receipt\.requests_used >= v_receipt\.max_requests/);
  assert.match(reserve, /least\(v_source\.rate_limit_per_minute, v_scope\.rate_limit_per_minute\)/);
  assert.match(reserve, /consume_discovery_pilot_activation_request/);
  assert.match(migration, /set enabled = false, updated_by = v_receipt\.approved_by/);
  assert.match(migration, /status = 'cancelled'.*activation_receipt_id = p_receipt_id/);
});

test("control plane requires receipt for Property Loans enablement, search and E04 enqueue", () => {
  assert.match(handler, /action === "pilot\.activation\.create"/);
  assert.match(handler, /action === "pilot\.activation\.revoke"/);
  assert.match(handler, /assertPilotActivationCoversSources\(/);
  assert.match(handler, /An active, unexpired Property Loans pilot activation receipt/);
  assert.match(handler, /activationReceiptId: activation\.receipt\.id/);
  assert.match(handler, /pilotRetentionDays: scope\.retention_days/);
  assert.match(handler, /activationAllowedFields: scope\.allowed_fields/);
  assert.match(handler, /Property Loans search requires a matching rights-approved non-manual source|Property Loans pilot receipt/);
});

test("owner/admin interface shows exact scope, request usage, expiry and typed approval", () => {
  assert.match(manager, /Bounded pilot activation receipt/);
  assert.match(manager, /AUTHORIZE PROPERTY LOANS PILOT/);
  assert.match(manager, /Approve bounded activation receipt/);
  assert.match(manager, /Revoke receipt and stop pilot/);
  assert.match(manager, /requests_used/);
  assert.match(manager, /monitoring_owner|Monitoring owner/);
  assert.match(manager, /rollback_owner|Rollback owner/);
  assert.match(manager, /activationReceipts/);
});

test("fetch evidence snapshots the receipt's narrower fields and retention period", () => {
  assert.match(worker, /job\.payload\?\.activationAllowedFields/);
  assert.match(worker, /job\.payload\?\.activationAllowedPaths/);
  assert.match(worker, /job\.payload\?\.pilotRetentionDays/);
});
