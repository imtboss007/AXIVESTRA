import { assertAllowedSourceUrl } from "../../supabase/functions/_shared/discovery-policy.mjs";

/**
 * AXIVESTRA E10 provider-waterfall adapter.
 *
 * Adapted from the company-level provider waterfall design in
 * clawnify/OpenProspector (MIT), reviewed at commit
 * 925d8df2f4cb7742c59f43eeafaf1cfe49862cce.
 *
 * This module intentionally contains no provider credentials, vendor HTTP
 * clients, or default providers. Only explicitly injected adapters can run.
 */

const ALLOWED_SOURCE_TYPES = new Set(["official_api", "licensed_api", "open_dataset"]);
const BAD_LICENCE_MARKERS = new Set(["", "unknown", "unreviewed", "pending", "pending review", "not reviewed"]);
const SENSITIVE_FIELD = /(?:^|_)(?:email|phone|mobile|telephone|contact_person|personal_name|date_of_birth|dob|pan|aadhaar|passport)(?:$|_)/i;
const HEX_256 = /^[a-f0-9]{64}$/i;
const MAX_FIELD_VALUE_BYTES = 20_000;

const text = value => typeof value === "string" ? value.trim() : "";
const isRecord = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
const isAbort = signal => signal?.aborted === true;

function normalizedJson(value) {
  try { return JSON.stringify(value); } catch { return ""; }
}

function validFieldValue(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0 && value.length <= MAX_FIELD_VALUE_BYTES;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return true;
  const encoded = normalizedJson(value);
  return Boolean(encoded) && encoded.length <= MAX_FIELD_VALUE_BYTES;
}

function validateSourceForEnrichment(source, companyId) {
  if (!source || source.company_id !== companyId || source.status !== "approved") return false;
  if (!ALLOWED_SOURCE_TYPES.has(source.source_type)) return false;
  if (!Array.isArray(source.allowed_purposes) || !source.allowed_purposes.includes("enrichment")) return false;
  if (!Array.isArray(source.allowed_fields) || source.allowed_fields.length === 0) return false;
  if (!text(source.terms_url).startsWith("https://")) return false;
  if (BAD_LICENCE_MARKERS.has(text(source.license_ref).toLowerCase())) return false;
  return true;
}

function evidenceReceipt(source, evidence) {
  if (!isRecord(evidence)) return null;
  const id = text(evidence.id);
  const contentHash = text(evidence.contentHash).toLowerCase();
  const capturedAt = text(evidence.capturedAt);
  if (!id || id.length > 128 || !HEX_256.test(contentHash) || !Number.isFinite(Date.parse(capturedAt))) return null;
  try {
    const url = assertAllowedSourceUrl(source, evidence.url).toString();
    return { id, contentHash, capturedAt, url };
  } catch {
    return null;
  }
}

function missingFields(requiredFields, values) {
  return requiredFields.filter(field => !Object.hasOwn(values, field));
}

function makeAttempt(provider, outcome, detail, creditsUsed = 0, durationMs = 0) {
  return {
    providerId: provider.id,
    sourceId: provider.sourceId,
    outcome,
    detail: text(detail).slice(0, 500),
    creditsUsed: Number.isFinite(creditsUsed) && creditsUsed >= 0 ? creditsUsed : 0,
    durationMs: Math.max(0, Math.min(300_000, Math.round(durationMs)))
  };
}

function safeSubject(subject, companyId) {
  if (!isRecord(subject) || subject.companyId !== companyId || !text(subject.canonicalEntityId)) {
    throw new Error("A company-scoped canonical organisation is required.");
  }
  if (subject.entityKind !== "organization" || subject.entityStatus !== "active") {
    throw new Error("Only an active canonical organisation may be enriched.");
  }
  return {
    canonicalEntityId: text(subject.canonicalEntityId),
    entityKind: "organization",
    legalName: text(subject.legalName).slice(0, 300),
    domain: text(subject.domain).toLowerCase().slice(0, 253),
    jurisdiction: text(subject.jurisdiction).toUpperCase().slice(0, 80)
  };
}

/**
 * Runs explicitly configured company-level official/licensed source adapters.
 *
 * - Source terms, company ownership, enrichment purpose and field allow-lists
 *   are checked before credential resolution or adapter invocation.
 * - Only fields in both the source allow-list and provider coverage are kept.
 * - Evidence must point to the exact approved source origin/path.
 * - Earlier configured providers fill gaps first; later values never overwrite.
 * - Conflicting observations are returned for human review, never auto-merged.
 * - No default adapter, provider key, network call or live worker is configured.
 */
export async function runCompanyProviderWaterfall({
  companyId,
  subject,
  requiredFields,
  sources = [],
  providers = [],
  providerOrder = [],
  resolveCredential = async () => null,
  maxCalls = 8,
  maxCredits = 100,
  signal
} = {}) {
  if (!text(companyId)) throw new Error("A company ID is required.");
  const canonicalSubject = safeSubject(subject, companyId);
  if (!Array.isArray(requiredFields) || requiredFields.length === 0 || requiredFields.length > 100) {
    throw new Error("Between 1 and 100 required enrichment fields must be supplied.");
  }
  const fields = [...new Set(requiredFields.map(text).filter(Boolean))];
  if (!fields.length || fields.some(field => SENSITIVE_FIELD.test(field))) {
    throw new Error("Enrichment fields must be organisation-level and must exclude personal/contact identifiers.");
  }
  if (!Array.isArray(providers) || !Array.isArray(sources) || !Array.isArray(providerOrder)) {
    throw new Error("Provider, source and order inputs must be arrays.");
  }
  if (!Number.isInteger(maxCalls) || maxCalls < 1 || maxCalls > 25) throw new Error("Provider call limit must be between 1 and 25.");
  if (!Number.isFinite(maxCredits) || maxCredits < 0 || maxCredits > 1_000_000) throw new Error("Credit budget must be between 0 and 1,000,000.");

  const sourceById = new Map(sources.filter(isRecord).map(source => [source.id, source]));
  const providerById = new Map(providers.filter(isRecord).map(provider => [provider.id, provider]));
  const values = {};
  const provenance = {};
  const conflicts = [];
  const attempts = [];
  const contributors = [];
  let totalCredits = 0;
  let calls = 0;

  for (const providerId of providerOrder) {
    if (isAbort(signal)) {
      attempts.push({ providerId: text(providerId), sourceId: null, outcome: "cancelled", detail: "Execution was cancelled.", creditsUsed: 0, durationMs: 0 });
      break;
    }
    if (missingFields(fields, values).length === 0) break;
    if (calls >= maxCalls || totalCredits >= maxCredits) break;

    const provider = providerById.get(providerId);
    if (!provider || provider.enabled !== true || typeof provider.enrich !== "function") continue;
    const source = sourceById.get(provider.sourceId);
    if (!validateSourceForEnrichment(source, companyId)) {
      attempts.push(makeAttempt(provider, "ineligible", "Source is not company-scoped, approved, licensed/official, or approved for enrichment."));
      continue;
    }
    const allowed = new Set(source.allowed_fields.filter(field => typeof field === "string" && !SENSITIVE_FIELD.test(field)));
    const covered = new Set(Array.isArray(provider.covers) ? provider.covers.filter(field => typeof field === "string" && !SENSITIVE_FIELD.test(field)) : []);
    const missing = missingFields(fields, values);
    const providerFields = missing.filter(field => allowed.has(field) && covered.has(field));
    if (!providerFields.length) {
      attempts.push(makeAttempt(provider, "ineligible", "This source/provider cannot contribute any remaining approved fields."));
      continue;
    }

    let credential = null;
    if (provider.requiresCredential !== false) {
      try { credential = await resolveCredential(source, provider); } catch { credential = null; }
      if (!text(credential)) {
        attempts.push(makeAttempt(provider, "unconfigured", "No approved server-side credential is configured."));
        continue;
      }
    }

    calls += 1;
    const started = Date.now();
    let result;
    try {
      result = await provider.enrich({
        subject: canonicalSubject,
        source,
        fields: providerFields,
        credential,
        signal,
        maxCreditsRemaining: Math.max(0, maxCredits - totalCredits)
      });
    } catch {
      attempts.push(makeAttempt(provider, "error", "Provider adapter failed; secret and response details were suppressed.", 0, Date.now() - started));
      continue;
    }
    const duration = Date.now() - started;
    const outcome = text(result?.outcome);
    const charged = Number(result?.creditsUsed ?? 0);
    const creditsUsed = Number.isFinite(charged) && charged >= 0 && charged <= 1_000_000 ? charged : 0;
    totalCredits += creditsUsed;

    if (outcome === "miss" || outcome === "no_credits") {
      attempts.push(makeAttempt(provider, outcome, result?.detail || outcome, creditsUsed, duration));
      continue;
    }
    if (outcome !== "hit" || !isRecord(result?.data)) {
      attempts.push(makeAttempt(provider, "error", "Provider returned an unsupported result contract.", creditsUsed, duration));
      continue;
    }

    const evidence = evidenceReceipt(source, result.evidence);
    if (!evidence) {
      attempts.push(makeAttempt(provider, "unmapped", "Provider result lacked valid evidence provenance within the approved source path.", creditsUsed, duration));
      continue;
    }

    const accepted = {};
    const rejectedKeys = [];
    for (const [field, value] of Object.entries(result.data)) {
      if (!providerFields.includes(field) || !allowed.has(field) || !covered.has(field)) {
        rejectedKeys.push(field);
        continue;
      }
      if (!validFieldValue(value)) continue;
      accepted[field] = value;
    }
    if (!Object.keys(accepted).length) {
      attempts.push(makeAttempt(provider, "unmapped", rejectedKeys.length ? "Provider returned fields outside its approved field coverage." : "Provider returned no usable approved field values.", creditsUsed, duration));
      continue;
    }

    let contributed = false;
    for (const [field, value] of Object.entries(accepted)) {
      const observation = {
        field,
        value,
        sourceId: source.id,
        providerId: provider.id,
        evidenceId: evidence.id,
        evidenceUrl: evidence.url,
        evidenceContentHash: evidence.contentHash,
        evidenceCapturedAt: evidence.capturedAt,
        verificationStatus: "unverified_observation",
        humanReviewRequired: true
      };
      if (!Object.hasOwn(values, field)) {
        values[field] = value;
        provenance[field] = observation;
        contributed = true;
        continue;
      }
      if (normalizedJson(values[field]) !== normalizedJson(value)) {
        conflicts.push({
          field,
          existing: provenance[field],
          proposed: observation,
          resolution: "pending_human_review",
          automaticOverwritePermitted: false
        });
      }
    }
    if (contributed) contributors.push(provider.id);
    attempts.push(makeAttempt(provider, "hit", rejectedKeys.length ? "Approved values retained; out-of-scope fields ignored." : "Approved values recorded as unverified observations.", creditsUsed, duration));
  }

  return {
    canonicalEntityId: canonicalSubject.canonicalEntityId,
    values,
    provenance,
    conflicts,
    missingRequiredFields: missingFields(fields, values),
    contributors: [...new Set(contributors)],
    attempts,
    totalCredits,
    calls,
    verificationStatus: "unverified_observations",
    automaticCanonicalEntityUpdatePermitted: false
  };
}
