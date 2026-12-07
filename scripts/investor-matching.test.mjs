import assert from "node:assert/strict";
import {
  INVESTOR_MATCH_WEIGHTS, MATCH_DECISION_STATUSES, evaluateInvestorStartupMatch,
  rankInvestorMatches, validateInvestorMatchProfile, validateMatchDecision
} from "../src/lib/investor-matching.mjs";

const investor = {
  id: "inv-1", kind: "entity", entityType: "investor", name: "Industrial Growth Fund",
  sectors: ["manufacturing", "industrial AI"], stages: ["seed", "series a"],
  geographies: ["India"], ticketMin: 10000000, ticketMax: 100000000, ticketCurrency: "INR",
  sourceRef: "INVESTOR-REGISTER-001", verificationStatus: "verified"
};
const startup = {
  id: "startup-1", kind: "entity", entityType: "startup", name: "Factory Vision",
  targetSector: "manufacturing", targetStage: "seed", jurisdiction: "India",
  targetAmount: 50000000, targetCurrency: "INR",
  sourceRef: "STARTUP-REGISTER-001", verificationStatus: "verified"
};
const profile = {
  id: "startup-profile-1", kind: "startup_profile", startupEntityId: "startup-1",
  industry: "manufacturing", commercialStage: "seed", evidenceRef: "FOUNDER-DOC-001",
  verificationStatus: "verified"
};
const matchingProfile = {
  id: "match-profile-1", kind: "investor_match_profile", investorId: "inv-1",
  technologyFocus: "machine vision, industrial AI", excludedSectors: "biotech",
  restrictedGeographies: "North Korea", notes: "Only evidenced theses."
};
const technology = {
  id: "technology-1", kind: "technology_profile", name: "Machine Vision",
  domain: "industrial AI", category: "computer vision", capabilities: "machine vision inspection"
};
const link = {
  id: "assessment-1", kind: "technology_assessment", startupEntityId: "startup-1",
  technologyId: "technology-1", relationshipType: "develops", verificationStatus: "verified"
};
const records = [investor, startup, profile, matchingProfile, technology, link];

assert.equal(INVESTOR_MATCH_WEIGHTS.sector + INVESTOR_MATCH_WEIGHTS.stage + INVESTOR_MATCH_WEIGHTS.geography + INVESTOR_MATCH_WEIGHTS.ticket + INVESTOR_MATCH_WEIGHTS.technology + INVESTOR_MATCH_WEIGHTS.evidence, 100);
const result = evaluateInvestorStartupMatch(records, investor, startup);
assert.equal(result.status, "ranked");
assert.equal(result.score, 100);
assert.equal(result.coveragePercent, 100);
assert.equal(result.confidence, "high");
assert.ok(result.factors.some(item => item.status === "verified"));
assert.ok(result.reasons.some(item => item.includes("Technology")));

const noGeo = evaluateInvestorStartupMatch(records, investor, { ...startup, jurisdiction: "" });
assert.equal(noGeo.factors.find(item => item.weight === INVESTOR_MATCH_WEIGHTS.geography).status, "unknown");
assert.ok(noGeo.missing.includes("geography"));
assert.ok(noGeo.coveragePercent < result.coveragePercent);

const lowCoverage = evaluateInvestorStartupMatch(
  [{ ...investor, sourceRef: "", sectors: [], stages: [], geographies: [], ticketMin: null, ticketMax: null }, { ...startup, sourceRef: "", targetSector: "", targetStage: "", jurisdiction: "", targetAmount: null }],
  { ...investor, sourceRef: "", sectors: [], stages: [], geographies: [], ticketMin: null, ticketMax: null }, { ...startup, sourceRef: "", targetSector: "", targetStage: "", jurisdiction: "", targetAmount: null }
);
assert.equal(lowCoverage.confidence, "low");
assert.equal(lowCoverage.score, null);

const currencyMismatch = evaluateInvestorStartupMatch(records, investor, { ...startup, targetCurrency: "USD" });
assert.ok(currencyMismatch.factors.some(item => item.weight === INVESTOR_MATCH_WEIGHTS.ticket && item.status === "mismatch"));

const excluded = evaluateInvestorStartupMatch(
  records.map(item => item.id === matchingProfile.id ? { ...item, excludedSectors: "manufacturing" } : item),
  investor, startup
);
assert.equal(excluded.status, "excluded");
assert.ok(excluded.exclusions[0].includes("manufacturing"));

const ranked = rankInvestorMatches([
  ...records,
  { ...investor, id: "inv-2", name: "Sector-only fund", stages: [], geographies: [], ticketMin: null, ticketMax: null, sourceRef: "" }
], "startup-1");
assert.equal(ranked[0].investorId, "inv-1");
assert.equal(ranked[1].investorId, "inv-2");

assert.deepEqual(validateInvestorMatchProfile({ investorId: "inv-1", technologyFocus: "AI" }, [investor]), []);
assert.ok(validateInvestorMatchProfile({ investorId: "missing" }, [investor]).length > 0);
assert.deepEqual(validateMatchDecision({ investorId: "inv-1", startupId: "startup-1", status: "shortlisted", score: 90 }, records), []);
assert.ok(validateMatchDecision({ investorId: "bad", startupId: "bad", status: "unknown", score: 150 }, records).length >= 3);
assert.ok(MATCH_DECISION_STATUSES.includes("meeting_scheduled"));
process.stdout.write("Investor Matching Phase 9 validation tests passed.\\n");
