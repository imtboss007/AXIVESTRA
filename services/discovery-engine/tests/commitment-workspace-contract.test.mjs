import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration=await readFile(new URL("../../../supabase/migrations/20261204080500_axivestra_commitment_workspace.sql",import.meta.url),"utf8");
const ui=await readFile(new URL("../../../src/CompanyCommitmentWorkspace.tsx",import.meta.url),"utf8");

test("E18 creates typed company commitments with optional canonical deal and party links",()=>{
  assert.match(migration,/create table if not exists public\.company_action_commitments/);
  assert.match(migration,/commitment_type in \('task','promise','obligation','milestone'\)/);
  assert.match(migration,/foreign key\(company_id,deal_record_type,deal_record_key\)/);
  assert.match(migration,/foreign key\(company_id,party_record_type,party_record_key\)/);
  assert.match(migration,/foreign key\(company_id,relationship_id\)/);
  assert.match(migration,/p\.effective_from<=current_date/);
  assert.match(migration,/foreign key\(company_id,source_task_record_type,source_task_record_key\)/);
});

test("E18 protects company membership, responsible-member assignment and staff permissions",()=>{
  assert.match(migration,/public\.is_company_member\(company_id\)/);
  assert.match(migration,/public\.has_company_role\(company_id,array\['owner','admin','manager','staff'\]\)/);
  assert.match(migration,/Responsible user must be a member of this company/);
  assert.match(migration,/Staff can only assign commitments to themselves/);
  assert.match(migration,/Staff can only update commitments assigned to them or created by them/);
  assert.match(migration,/Commitments cannot be hard-deleted/);
});

test("E18 guards lifecycle transitions, explicit reopen and close timestamps",()=>{
  assert.match(migration,/Commitment status transition is not allowed/);
  assert.match(migration,/Completed commitments can only be reopened to in_progress with a reason/);
  assert.match(migration,/Cancelled commitments are terminal/);
  assert.match(migration,/new\.closed_at:=case when new\.status in \('completed','cancelled'\)/);
  assert.match(migration,/change_reason_code/);
});

test("E18 captures immutable creation, status, assignment and due-date history",()=>{
  assert.match(migration,/create table if not exists public\.company_commitment_events/);
  for(const event of ["commitment_created","status_changed","assignee_changed","due_date_changed","details_changed"])
    assert.match(migration,new RegExp("'" + event + "'"));
  assert.match(migration,/Commitment event history is immutable/);
  assert.match(migration,/after insert or update on public\.company_action_commitments/);
  for(const field of ["changed_fields","previous_title","new_title","previous_summary","new_summary","previous_next_action_code","new_next_action_code","previous_relationship_id","new_relationship_id"])
    assert.match(migration,new RegExp("add column if not exists "+field));
  assert.match(migration,/v_changed_fields:=array_remove/);
});

test("E18 inbox derives due states from stored due dates without an automatic worker",()=>{
  assert.match(migration,/create or replace view public\.company_commitment_inbox/);
  for(const state of ["closed","no_due_date","due_today","overdue","upcoming"])
    assert.match(migration,new RegExp("'" + state + "'"));
  assert.match(migration,/days_overdue/);
  assert.doesNotMatch(migration,/create extension.*cron|pg_cron|create.*worker|schedule.*job/i);
});

test("E18 does not overwrite the legacy local task register or delete prior records",()=>{
  assert.match(migration,/Existing local task collections are not rewritten or deleted/);
  assert.doesNotMatch(migration,/update public\.company_records|delete from public\.company_records/i);
  assert.match(migration,/source_task_record_key/);
  assert.match(migration,/old\.source_task_record_key is distinct from new\.source_task_record_key/);
});

test("E18 overview workspace creates and manages typed commitments with saved membership and due-state context",()=>{
  for(const action of ["company_action_commitments","company_commitment_inbox","responsible_user_id","change_reason_code","due_at"])
    assert.match(ui,new RegExp(action));
  assert.match(ui,/commitment_type:kind/);
  assert.match(ui,/getUser\(\)/);
  assert.match(ui,/Save status/);
  assert.match(ui,/Save date/);
  assert.match(ui,/Save status|changeAssignee/);
  assert.match(ui,/recurring reminders and message delivery are not enabled/);
  for(const field of ["summary","relationship_id","source_task_record_key","company_deal_parties","company_records"])
    assert.match(ui,new RegExp(field));
  assert.match(ui,/Legacy task reconciliation/);
  assert.match(ui,/Link \/ import selected task/);
  assert.match(ui,/Save details/);
  assert.match(ui,/change_reason_code:"details_updated"/);
  assert.match(ui,/task\.done/);
  assert.match(ui,/source_task_record_key:source\.record_key/);
  assert.match(ui,/No active relationship for this deal and party/);
  assert.match(ui,/unsyncedLocalTaskCount/);
  assert.match(ui,/readAllPages\(\(from,to\)=>client\.from\("company_commitment_inbox"\)/);
  assert.match(ui,/readAllPages\(\(from,to\)=>client\.from\("company_records"\)/);
  assert.doesNotMatch(ui,/from\("company_records"\)\.update/);
});

test("E18 protects linked deals, parties and source tasks from deletion while commitments remain open",()=>{
  assert.match(migration,/prevent_company_record_soft_delete_with_commitments/);
  assert.match(migration,/Active commitments prevent soft deletion of a linked deal, party or source task/);
  assert.match(migration,/Deleted source task records cannot receive active commitments/);
  assert.match(migration,/c\.status not in \('completed','cancelled'\)/);
});

test("E18 UI excludes future and expired E16 relationships from commitment linking",()=>{
  assert.match(ui,/effective_from:string/);
  assert.match(ui,/effective_from,effective_to/);
  assert.match(ui,/link\.effective_from<=today/);
  assert.match(ui,/!link\.effective_to\|\|link\.effective_to>=today/);
});

test("E18 UI reports updates only when the target commitment row was actually changed",()=>{
  assert.match(ui,/select\("id"\)\.maybeSingle\(\)/);
  assert.match(ui,/if\(!updatedRow\)throw new Error/);
  assert.match(ui,/if\(!closedRow\)throw new Error/);
});

test("E18 refreshes ignore older responses after a newer request or company switch",()=>{
  assert.match(ui,/const requestSequence=useRef\(0\)/);
  assert.match(ui,/requestId!==requestSequence\.current/);
  assert.match(ui,/requestSequence\.current\+=1/);
});
test("E18 staff edit controls are shown only for commitments created by or assigned to that staff member",()=>{
  assert.match(ui,/created_by:string/);
  assert.match(ui,/const canManageRow=\["owner","admin","manager"\]\.includes/);
  assert.match(ui,/row\.created_by===currentUserId/);
  assert.match(ui,/row\.responsible_user_id===currentUserId/);
  assert.match(ui,/{canManageRow&&<div className="ax-commitment-card-controls">/);
});
test("E18 displays immutable before/after history for each commitment",()=>{
  assert.match(ui,/company_commitment_events/);
  assert.match(ui,/View history/);
  assert.match(ui,/previous_title/);
  assert.match(ui,/new_title/);
  assert.match(ui,/previous_summary/);
  assert.match(ui,/new_summary/);
  assert.match(ui,/changed_fields\.includes\("summary"\)/);
  assert.match(ui,/event\.actor_user_id/);
});

test("E18 refreshes the visible audit history after a commitment is edited",()=>{
  assert.match(ui,/setHistories\(old=>\{const next=\{\.\.\.old\};delete next\[id\];return next;\}\)/);
  assert.match(ui,/setHistoryOpen\(old=>\(\{\.\.\.old,\[id\]:false\}\)\)/);
});
