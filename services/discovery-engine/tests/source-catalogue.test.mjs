import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getEnrichmentAttribute } from "../../discovery-worker/enrichment.mjs";
import { OFFICIAL_SOURCE_STARTERS, toSourceDraft } from "../../../src/lib/discovery-source-catalogue.mjs";

test("official source starters are limited to reviewed RBI, NHB, MCA and SEBI public entry points", () => {
  assert.deepEqual(OFFICIAL_SOURCE_STARTERS.map(source => source.id), [
    "rbi-bank-links", "rbi-nbfc-register", "nhb-hfc-register", "mca-company-master", "sebi-registered-aifs"
  ]);
  for (const source of OFFICIAL_SOURCE_STARTERS) {
    assert.match(source.canonicalUrl, /^https:\/\//);
    assert.ok(["www.rbi.org.in", "www.nhb.org.in", "www.mcacdm.nic.in", "www.sebi.gov.in"].includes(source.domain));
    assert.ok(source.allowedPaths.length > 0);
    assert.ok(source.allowedPurposes.length > 0);
    assert.ok(source.allowedFields.length > 0);
  }
});

test("official source starter attributes reach the E10 enrichment registry", async () => {
  const migration = await readFile(new URL("../../../supabase/migrations/20261124002500_discovery_e11_matching_dimensions.sql", import.meta.url), "utf8");
  for (const source of OFFICIAL_SOURCE_STARTERS) {
    assert.ok(source.allowedPurposes.includes("enrichment"), source.id + " must request a separately reviewed enrichment purpose");
    const mappable = source.allowedFields.filter(field => getEnrichmentAttribute(field));
    assert.ok(mappable.length > 0, source.id + " must map at least one allowed source field into E10");
    for (const field of mappable) {
      assert.match(migration, new RegExp("'" + field + "'"), field + " must exist in the database-side enrichment registry");
    }
  }
});

test("starter sources remain pending and require an administrator to complete terms review", () => {
  for (const source of OFFICIAL_SOURCE_STARTERS) {
    const draft = toSourceDraft(source);
    assert.equal(draft.termsUrl, "");
    assert.match(draft.licenseRef, /Pending/);
    assert.match(draft.policyNotes, /review/i);
    assert.deepEqual(draft.allowedPaths.split("\n"), source.allowedPaths);
  }
});

test("RBI/NHB are lender registers, MCA is company identity research and SEBI AIF is a fund register", () => {
  assert.equal(OFFICIAL_SOURCE_STARTERS.filter(x => x.category === "LENDER").length, 3);
  const mca = OFFICIAL_SOURCE_STARTERS.find(x => x.id === "mca-company-master");
  const aif = OFFICIAL_SOURCE_STARTERS.find(x => x.id === "sebi-registered-aifs");
  assert.equal(mca.category, "CUSTOMER");
  assert.equal(aif.category, "FUND");
  assert.ok(!mca.allowedFields.some(field => /phone|email|mobile/i.test(field)));
  assert.ok(!aif.allowedFields.some(field => /phone|email|mobile|contact_person/i.test(field)));
  assert.match(mca.policyNotes, /Do not bypass forms, authentication or access controls/);
  assert.match(aif.policyNotes, /personal email and contact-person fields.*excluded/i);
});

test("source draft helper rejects arbitrary or substituted sources", () => {
  assert.throws(() => toSourceDraft({ id: "lookalike", canonicalUrl: "https://example.com" }), /known AXIVESTRA/);
});
