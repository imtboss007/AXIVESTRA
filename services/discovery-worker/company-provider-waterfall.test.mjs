import test from "node:test";
import assert from "node:assert/strict";
import { runCompanyProviderWaterfall } from "./company-provider-waterfall.mjs";

const COMPANY = {
  companyId: "company-1",
  canonicalEntityId: "entity-1",
  entityKind: "organization",
  entityStatus: "active",
  legalName: "Acme Components Private Limited",
  domain: "acme.example",
  jurisdiction: "IN"
};
const SOURCE = {
  id: "source-1",
  company_id: "company-1",
  status: "approved",
  source_type: "licensed_api",
  allowed_purposes: ["enrichment"],
  allowed_fields: ["industry", "annual_turnover", "employee_count"],
  canonical_url: "https://api.vendor.example/v1/company",
  domain: "api.vendor.example",
  allowed_paths: ["/v1/company"],
  terms_url: "https://vendor.example/terms",
  license_ref: "contract-reviewed-2026-11"
};
const evidence = {
  id: "evidence-1",
  contentHash: "a".repeat(64),
  capturedAt: "2026-11-29T10:00:00.000Z",
  url: "https://api.vendor.example/v1/company/acme"
};
const provider = (overrides = {}) => ({
  id: "provider-a",
  sourceId: "source-1",
  enabled: true,
  requiresCredential: false,
  covers: ["industry", "annual_turnover"],
  enrich: async () => ({ outcome: "hit", data: { industry: "Manufacturing" }, evidence, creditsUsed: 1 }),
  ...overrides
});

test("disabled providers and non-approved company sources cannot run", async () => {
  let calls = 0;
  const disabled = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [SOURCE],
    providers: [provider({ enabled: false, enrich: async () => { calls += 1; return { outcome: "hit", data: { industry: "X" }, evidence }; } })],
    providerOrder: ["provider-a"]
  });
  assert.equal(calls, 0);
  assert.equal(disabled.attempts.length, 0);

  const pending = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [{ ...SOURCE, status: "pending" }],
    providers: [provider({ enrich: async () => { calls += 1; return { outcome: "hit", data: { industry: "X" }, evidence }; } })],
    providerOrder: ["provider-a"]
  });
  assert.equal(calls, 0);
  assert.equal(pending.attempts[0].outcome, "ineligible");
});

test("credential lookup happens only after source and field policy pass", async () => {
  let credentialLookups = 0;
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [{ ...SOURCE, allowed_purposes: ["company identity discovery"] }],
    providers: [provider({ requiresCredential: true })],
    providerOrder: ["provider-a"],
    resolveCredential: async () => { credentialLookups += 1; return "secret"; }
  });
  assert.equal(credentialLookups, 0);
  assert.equal(result.attempts[0].outcome, "ineligible");
});

test("approved provider fills only missing allowed fields and stops when complete", async () => {
  const invoked = [];
  const providers = [
    provider({ id: "provider-a", covers: ["industry"], enrich: async ({ fields, credential }) => {
      invoked.push({ id: "a", fields, credential });
      return { outcome: "hit", data: { industry: "Manufacturing", personal_email: "x@example.com" }, evidence, creditsUsed: 1 };
    } }),
    provider({ id: "provider-b", covers: ["industry"], sourceId: "source-2", enrich: async () => {
      invoked.push({ id: "b" });
      return { outcome: "hit", data: { industry: "Other" }, evidence, creditsUsed: 2 };
    } })
  ];
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [SOURCE, { ...SOURCE, id: "source-2", canonical_url: "https://api.other.example/v1/company", domain: "api.other.example" }],
    providers,
    providerOrder: ["provider-a", "provider-b"]
  });
  assert.equal(invoked.length, 1);
  assert.equal(invoked[0].id, "a");
  assert.deepEqual(invoked[0].fields, ["industry"]);
  assert.equal(result.values.industry, "Manufacturing");
  assert.equal(result.values.personal_email, undefined);
  assert.equal(result.attempts[0].outcome, "hit");
  assert.equal(result.missingRequiredFields.length, 0);
});

test("provider order fills gaps without overwriting earlier values and exposes conflicts for review", async () => {
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry", "employee_count"],
    sources: [SOURCE, { ...SOURCE, id: "source-2", canonical_url: "https://api.other.example/v1/company", domain: "api.other.example", allowed_fields: ["industry", "employee_count"] }],
    providers: [
      provider({ id: "first", covers: ["industry"], enrich: async () => ({ outcome: "hit", data: { industry: "Manufacturing" }, evidence, creditsUsed: 1 }) }),
      provider({ id: "second", sourceId: "source-2", covers: ["industry", "employee_count"], enrich: async () => ({
        outcome: "hit", data: { industry: "Trading", employee_count: 250 }, evidence: { ...evidence, id: "evidence-2", url: "https://api.other.example/v1/company/acme" }, creditsUsed: 2
      }) })
    ],
    providerOrder: ["first", "second"]
  });
  assert.equal(result.values.industry, "Manufacturing");
  assert.equal(result.values.employee_count, 250);
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].resolution, "pending_human_review");
  assert.equal(result.conflicts[0].automaticOverwritePermitted, false);
  assert.equal(result.totalCredits, 3);
});

test("unapproved paths and evidence without provenance are rejected", async () => {
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [{ ...SOURCE, allowed_paths: ["/v2/company"] }],
    providers: [provider()],
    providerOrder: ["provider-a"]
  });
  assert.equal(result.attempts[0].outcome, "unmapped");
  assert.equal(Object.keys(result.values).length, 0);
});

test("public-page crawlers, unreviewed licences and personal-data fields are not eligible", async () => {
  let calls = 0;
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [{ ...SOURCE, source_type: "permitted_public_page", license_ref: "unreviewed" }],
    providers: [provider({ enrich: async () => { calls += 1; return { outcome: "hit", data: { industry: "X" }, evidence }; } })],
    providerOrder: ["provider-a"]
  });
  assert.equal(calls, 0);
  assert.equal(result.attempts[0].outcome, "ineligible");
  await assert.rejects(() => runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["email"],
    sources: [SOURCE], providers: [provider()], providerOrder: ["provider-a"]
  }), /exclude personal\/contact identifiers/);
});


test("missing server credential records an unconfigured attempt without calling the provider", async () => {
  let calls = 0;
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry"],
    sources: [SOURCE],
    providers: [provider({ requiresCredential: true, enrich: async () => { calls += 1; return { outcome: "hit", data: { industry: "Manufacturing" }, evidence }; } })],
    providerOrder: ["provider-a"],
    resolveCredential: async () => null
  });
  assert.equal(calls, 0);
  assert.equal(result.attempts[0].outcome, "unconfigured");
});

test("provider errors are visible without exposing secrets", async () => {
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry", "annual_turnover"],
    sources: [SOURCE],
    providers: [
      provider({ id: "first", requiresCredential: true, enrich: async () => { throw new Error("secret=do-not-log"); } }),
      provider({ id: "second", covers: ["annual_turnover"], enrich: async () => ({ outcome: "miss", creditsUsed: 0 }) })
    ],
    providerOrder: ["first", "second"],
    resolveCredential: async () => "private-key"
  });
  assert.deepEqual(result.attempts.map(item => item.outcome), ["error", "miss"]);
  assert.ok(!JSON.stringify(result).includes("do-not-log"));
  assert.ok(!JSON.stringify(result).includes("private-key"));
});

test("execution is bounded by configured provider call count", async () => {
  let calls = 0;
  const providers = Array.from({ length: 4 }, (_, index) => provider({
    id: "p" + index,
    sourceId: "source-1",
    covers: ["industry", "annual_turnover"],
    enrich: async () => { calls += 1; return { outcome: "miss", creditsUsed: 0 }; }
  }));
  const result = await runCompanyProviderWaterfall({
    companyId: "company-1", subject: COMPANY,
    requiredFields: ["industry", "annual_turnover"],
    sources: [SOURCE],
    providers,
    providerOrder: ["p0", "p1", "p2", "p3"],
    maxCalls: 2
  });
  assert.equal(calls, 2);
  assert.equal(result.calls, 2);
});
