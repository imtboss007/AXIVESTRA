import test from "node:test";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";

const migrationDir = new URL("../../../supabase/migrations/", import.meta.url);
const files = (await readdir(migrationDir)).filter(file => file.endsWith(".sql"));
const fileSet = new Set(files);
const entries = files.map(file => {
  const match = /^(\d{14})_([a-z0-9_]+)\.sql$/.exec(file);
  assert.ok(match, "Migration filename must use a 14-digit version: " + file);
  return { version: match[1], name: match[2], file };
}).sort((a, b) => a.version.localeCompare(b.version));

test("migration history contains the reconciled 51-file inventory", () => {
  assert.equal(files.length, 51, "Expected 38 live-ledger sources plus 13 forward migrations");
});

test("migration history files use unique 14-digit versions", () => {
  const versions = entries.map(item => item.version);
  assert.equal(new Set(versions).size, versions.length, "No duplicate migration versions are allowed");
  assert.deepEqual(entries.map(item => item.version), [...versions].sort());
});

test("every version in the live Supabase ledger has a matching source file", () => {
  const applied = [
    ["20261030164420","auth_company_rbac"],
    ["20261030164546","rbac_hardening"],
    ["20261030164550","metadata_audit_hardening"],
    ["20261030164556","approval_permissions"],
    ["20261031054337","security_definer_least_privilege"],
    ["20261031065632","whatsapp_cloud_scheduler"],
    ["20261104175757","aximach_shared_data_store"],
    ["20261104182712","remove_unused_aximach_cloud_staging"],
    ["20261105210412","axivestra_personal_workspaces"],
    ["20261105210944","axivestra_personal_trigger_grants"],
    ["20261114035526","axivestra_custom_module_sync"],
    ["20261127210850","discovery_source_governance"],
    ["20261127210904","discovery_source_metadata"],
    ["20261127210907","discovery_search_preview_audit"],
    ["20261127210911","discovery_search_candidate_persistence"],
    ["20261127211222","secure_discovery_search_gateway_token"],
    ["20261127212625","discovery_durable_queue"],
    ["20261127212630","discovery_fetch_evidence"],
    ["20261127212635","discovery_extraction"],
    ["20261127212642","discovery_entity_intelligence"],
    ["20261127212647","discovery_matching"],
    ["20261127212652","axivestra_e22_ai_matching_review"],
    ["20261127213038","discovery_professional_roles"],
    ["20261127213043","discovery_contact_validation"],
    ["20261127213048","discovery_geo_resolution"],
    ["20261127213052","discovery_enrichment"],
    ["20261127213057","discovery_deduplication"],
    ["20261127213105","discovery_provenance_ledger"],
    ["20261127213114","axivestra_agent_orchestration"],
    ["20261127213118","axivestra_orchestration_preflight"],
    ["20261127213123","axivestra_orchestration_execution_contracts"],
    ["20261127213128","axivestra_orchestration_context_binding"],
    ["20261127213133","axivestra_orchestration_worker_identity_leases"],
    ["20261127213138","axivestra_orchestration_adapter_approvals"],
    ["20261127213142","axivestra_orchestration_retry_recovery"],
    ["20261127213147","axivestra_orchestration_execution_console"],
    ["20261127213152","axivestra_evidence_pack_management"],
    ["20261204072926","axivestra_orchestration_view_access_hardening"]
  ];
  for (const [version, name] of applied) {
    assert.ok(fileSet.has(version + "_" + name + ".sql"), "Missing applied migration source: " + version + "_" + name + ".sql");
  }
});

test("new migrations are forward-only, after the latest live version, and have unique names", () => {
  const pending = [
    "20261204080000_discovery_deduplication_queue.sql",
    "20261204080100_discovery_privacy_compliance.sql",
    "20261204080200_discovery_lead_workspace.sql",
    "20261204080300_axivestra_deal_party_relationships.sql",
    "20261204080400_axivestra_relationship_graph.sql",
    "20261204080500_axivestra_commitment_workspace.sql",
    "20261204080600_axivestra_verification_confidence.sql",
    "20261204080700_discovery_extracted_contact_encryption.sql",
    "20261204080800_discovery_e11_matching_dimensions.sql",
    "20261204080900_discovery_match_scoring_runner.sql",
    "20261204081000_axivestra_legacy_relationship_backfill.sql",
    "20261204081100_discovery_source_rights_review.sql",
    "20261204081200_discovery_pilot_activation_receipts.sql"
  ];
  for (const file of pending) {
    assert.ok(fileSet.has(file), "Missing forward migration: " + file);
    assert.ok(file.slice(0,14) > "20261204072926", "New migration must follow the latest live version: " + file);
  }
});

test("obsolete repository-only migration aliases are absent", () => {
  const oldNames = [
    "20261122150000_discovery_source_governance.sql",
    "20261122170000_discovery_durable_queue.sql",
    "20261122180000_discovery_fetch_evidence.sql",
    "20261122190000_discovery_extraction.sql",
    "20261122200000_discovery_entity_intelligence.sql",
    "20261122210000_discovery_professional_roles.sql",
    "20261122220000_discovery_contact_validation.sql",
    "20261122230000_discovery_geo_resolution.sql",
    "20261122240000_discovery_enrichment.sql",
    "20261122250000_discovery_matching.sql",
    "20261122260000_discovery_deduplication.sql",
    "20261122280000_discovery_provenance_ledger.sql",
    "20261123270000_axivestra_e22_ai_matching_review.sql",
    "20261123130000_axivestra_agent_orchestration.sql",
    "20261123150000_axivestra_orchestration_preflight.sql",
    "20261123170000_axivestra_orchestration_execution_contracts.sql",
    "20261123190000_axivestra_orchestration_context_binding.sql",
    "20261123210000_axivestra_orchestration_worker_identity_leases.sql",
    "20261123230000_axivestra_orchestration_adapter_approvals.sql",
    "20261123240000_axivestra_orchestration_retry_recovery.sql",
    "20261123250000_axivestra_orchestration_execution_console.sql",
    "20261123260000_axivestra_evidence_pack_management.sql",
    "20261124002000_discovery_search_preview_audit.sql",
    "20261128001000_discovery_search_candidate_persistence.sql",
    "20261129150000_axivestra_orchestration_view_access_hardening.sql",
    "20261122270000_discovery_deduplication_queue.sql",
    "20261122290000_discovery_privacy_compliance.sql",
    "20261122300000_discovery_lead_workspace.sql",
    "20261122310000_axivestra_deal_party_relationships.sql",
    "20261122320000_axivestra_relationship_graph.sql",
    "20261122330000_axivestra_commitment_workspace.sql",
    "20261123110000_axivestra_verification_confidence.sql",
    "20261124001000_discovery_extracted_contact_encryption.sql",
    "20261124002500_discovery_e11_matching_dimensions.sql",
    "20261124003000_discovery_match_scoring_runner.sql",
    "20261125110000_axivestra_legacy_relationship_backfill.sql",
    "20261130001000_discovery_source_rights_review.sql",
    "20261130002000_discovery_pilot_activation_receipts.sql"
  ];
  for (const file of oldNames) {
    assert.ok(!fileSet.has(file), "Stale migration filename must not remain: " + file);
  }
});
