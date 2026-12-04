import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const manager = await readFile(new URL("../../../src/DiscoverySourceManager.tsx", import.meta.url), "utf8");
const queue = await readFile(new URL("../../../src/DiscoveryJobQueue.tsx", import.meta.url), "utf8");
const profiles = await readFile(new URL("../../../src/lib/discovery-profiles.mjs", import.meta.url), "utf8");
const control = await readFile(new URL("../../../supabase/functions/discovery-control/index.ts", import.meta.url), "utf8");
const policy = await readFile(new URL("../../../supabase/functions/_shared/discovery-policy.mjs", import.meta.url), "utf8");

test("workspace profile creation saves validated criteria instead of an empty object", () => {
  assert.match(manager, /getDefaultWorkspaceCriteria/);
  assert.match(manager, /validateWorkspaceCriteria\(JSON\.parse\(criteriaText\)/);
  assert.match(manager, /criteria\s*\n\s*\}\);/);
  assert.doesNotMatch(manager, /criteria:\s*\{\s*\}/);
});

test("existing workspace profile criteria can be edited and saved without overwriting source links", () => {
  assert.match(manager, /const saveProfileCriteria/);
  assert.match(manager, /criteriaEditors\[profile\.id\]/);
  assert.match(manager, /Workspace-specific discovery criteria saved/);
  assert.match(manager, /Save criteria/);
  assert.match(manager, /profiles\.upsert/);
});

test("discovery manager exposes full 16-workspace by 2-mode profile coverage", () => {
  assert.match(manager, /discovery-profile-coverage/);
  assert.match(manager, /WORKSPACES\.map/);
  assert.match(manager, /renderStatus\("LENDER"\)/);
  assert.match(manager, /renderStatus\("CUSTOMER"\)/);
  assert.match(manager, /Not configured/);
  assert.match(manager, /Configured · disabled/);
  assert.match(manager, /Policy restricted/);
  assert.match(manager, /enrichment-purpose/);
});

test("queued jobs carry their exact workspace/mode profile criteria to the server", () => {
  assert.match(queue, /criteria:\s*selectedProfile\.criteria \|\| \{\}/);
  assert.match(queue, /buildDiscoveryQueryHints/);
  assert.match(queue, /PROFILE-DRIVEN SEARCH PLAN/);
  assert.match(queue, /does not crawl links or expand scope/);
  assert.match(queue, /searchPublicDirectories/);
  assert.match(queue, /results remain unverified and are never fetched automatically/);
});

test("profile catalogue encodes separate lender and customer target classes with policy guardrails", () => {
  assert.match(profiles, /property_loans:/);
  assert.match(profiles, /investor_relations:/);
  assert.match(profiles, /compliance_kyc:/);
  assert.match(profiles, /disabledByPolicy/);
  assert.match(profiles, /Equity investors are not debt lenders/);
});

test("new profiles use a selected-module default purpose with an optional advanced override", () => {
  assert.match(manager, /Public " \+ discoveryMode\.toLowerCase\(\) \+ " discovery for "/);
  assert.match(manager, /Purpose override/);
  assert.match(manager, /list="axivestra-discovery-purposes"/);
  assert.match(manager, /Create and enable search profile/);
  assert.doesNotMatch(manager, /Exact permitted purpose/);
});

test("Property Loans profile is prepared disabled and quick search cannot auto-enable it", () => {
  const searchStart = control.indexOf('if (action === "search.preview")');
  const searchEnd = control.indexOf('if (action === "search.candidates.list")', searchStart);
  const searchAction = control.slice(searchStart, searchEnd);
  assert.match(searchAction, /isManualResearchSource\(source\)/);
  assert.match(searchAction, /if \(isPropertyLoansLender\(profile\)\)/);
  assert.match(searchAction, /assertPilotActivationCoversSources\(/);
  assert.match(searchAction, /getActivePilotActivation\(admin, companyId, profile\.id\)/);
  assert.match(searchAction, /eligibleSources = policyEligibleSources\.filter\(source => receiptSourceIds\.has\(String\(source\.id\)\)\)/);
  assert.match(control, /An active, unexpired Property Loans pilot activation receipt with request capacity is required/);
  assert.match(control, /if \(propertyLoansLender && payload\.enabled === true\)/);
  assert.match(manager, /const enabled = criteria\.disabledByPolicy !== true && !propertyLoansPilot;/);
  assert.match(searchAction, /assertSourceCanBeAttached\(profile, source\)/);
  assert.match(searchAction, /assertPilotActivationCoversSources\(/);
  assert.match(searchAction, /getActivePilotActivation\(admin, companyId, profile\.id\)/);
  assert.match(policy, /export function assertSourceCanBeAttached/);
  assert.match(policy, /assertSourceRightsAllowUse\(source, "profile use"\)/);
  assert.match(policy, /assertSourceRightsAllowUse\(source, "automated fetching"\)/);
  assert.match(policy, /automation_access/);
  assert.match(policy, /internal_use/);
  assert.match(policy, /commercial_use/);
  assert.match(policy, /redistribution/);
  assert.match(manager, /propertyLoansPilot/);
  assert.match(manager, /Prepare disabled profile/);
  assert.match(manager, /\(propertyLoansPilot\s*\?\s*"lender institution discovery"/);
  assert.match(manager, /Property Loans pilot search is locked/);
  assert.match(manager, /rights-approved source must be attached before an owner\/admin can separately enable the pilot/);
  assert.match(manager, /Property Loans cannot be enabled until a matching rights-approved source is attached/);
  assert.match(control, /compatibleApprovedSources\.filter\(\(source: Record<string, unknown>\) => !isManualResearchSource\(source\)\)\.length/);
  assert.match(manager, /source\.source_type !== "manual_research"/);
  assert.match(manager, /source\.connector_key !== "manual_research"/);
  assert.match(manager, /source\.automation_access === "allowed"/);
  assert.match(manager, /source\.internal_use === "allowed"/);
  assert.match(manager, /source\.commercial_use === "allowed"/);
  assert.match(manager, /source\.redistribution === "allowed"/);
  const toggleStart = manager.indexOf("const toggleProfile =");
  const toggleEnd = manager.indexOf("const attachSource =", toggleStart);
  const toggleAction = manager.slice(toggleStart, toggleEnd);
  assert.match(toggleAction, /profile\.discovery_mode === "LENDER"/);
  assert.match(manager, /source\.source_type === "manual_research" \|\| source\.connector_key === "manual_research"/);
});

test("source review UI captures four explicit rights decisions before approval", () => {
  assert.match(manager, /Automated access/);
  assert.match(manager, /Internal use/);
  assert.match(manager, /Commercial use/);
  assert.match(manager, /Redistribution/);
  assert.match(manager, /automationAccess: draft\.automationAccess/);
  assert.match(manager, /internalUse: draft\.internalUse/);
  assert.match(manager, /commercialUse: draft\.commercialUse/);
  assert.match(manager, /redistribution: draft\.redistribution/);
  assert.match(manager, /Approval is blocked until every right is explicitly allowed/);
  assert.match(manager, /approvalRightsReady/);
  assert.match(manager, /source.status === "pending" \|\| source.status === "paused"/);
});

test("append-only source review audit receipts record every rights decision", () => {
  const start = control.indexOf('const actionName = review.status');
  const end = control.indexOf('if (action === "profiles.upsert")', start);
  const action = control.slice(start, end);
  assert.match(action, /sourceType: data\.source_type/);
  assert.match(action, /reviewedAt: data\.reviewed_at/);
  assert.match(action, /canonicalUrl: data\.canonical_url/);
  assert.match(action, /termsUrl: data\.terms_url/);
  assert.match(action, /licenseRef: data\.license_ref/);
  assert.match(action, /legalBasis: data\.legal_basis/);
  assert.match(action, /attribution: data\.attribution/);
  assert.match(action, /allowedPaths: data\.allowed_paths/);
  assert.match(action, /allowedPurposes: data\.allowed_purposes/);
  assert.match(action, /allowedFields: data\.allowed_fields/);
  assert.match(action, /rateLimitPerMinute: data\.rate_limit_per_minute/);
  assert.match(action, /maxPagesPerJob: data\.max_pages_per_job/);
  assert.match(action, /retentionDays: data\.retention_days/);
  assert.match(action, /automationAccess: data\.automation_access/);
  assert.match(action, /internalUse: data\.internal_use/);
  assert.match(action, /commercialUse: data\.commercial_use/);
  assert.match(action, /redistribution: data\.redistribution/);
});

test("profile activation is independent from target-source attachment, while E04 remains source-gated", () => {
  assert.match(manager, /Search-only profile enabled/);
  assert.match(manager, /E04 stays blocked until an exact target source is approved and attached/);
  assert.doesNotMatch(manager, /!profile\.enabled && attached\.filter\(source => source\.status === "approved"\)\.length === 0/);
});
