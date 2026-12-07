import assert from "node:assert/strict";
import {
  evaluateFundingFit, validateFundingOpportunity, validateFundingApplication,
  summarizeGrantFunding, FUNDING_APPLICATION_STATUSES
} from "../src/lib/grant-funding-discovery.mjs";

const sources = [{ id: "src-1", kind: "source", name: "Official programme directory" }];
const opportunity = {
  id: "grant-1", kind: "funding_opportunity", jurisdictions: ["India"], sectors: ["manufacturing", "AI"],
  stages: ["pilot"], eligibleEntityTypes: ["startup"], status: "open", closingDate: "2027-03-31",
  currency: "INR", applicationUrl: "https://example.org/apply", evidenceRef: "OFFICIAL-NOTICE-001", fundingType: "grant"
};
const startup = { id: "startup-1", kind: "entity", entityType: "startup", name: "Factory AI", jurisdiction: "India", sectors: ["manufacturing"] };
const profile = { id: "profile-1", kind: "startup_profile", startupEntityId: "startup-1", industry: "manufacturing", commercialStage: "pilot", operatingGeography: "India" };
assert.deepEqual(validateFundingOpportunity({ ...opportunity, sourceId: "src-1", name: "Prototype Grant", minimumAward: 100, maximumAward: 1000 }, sources), []);
assert.ok(validateFundingOpportunity({ ...opportunity, sourceId: "", name: "", minimumAward: 1000, maximumAward: 100 }, sources).length >= 3);
assert.ok(validateFundingOpportunity({ ...opportunity, openingDate: "2027-02-31" }, sources).some(issue => issue.includes("valid calendar date")));
assert.equal(evaluateFundingFit(opportunity, startup, profile).status, "potential_fit");
const targetSectorStartup = { ...startup, sectors: [], targetSector: "manufacturing" };
assert.equal(evaluateFundingFit(opportunity, targetSectorStartup, { ...profile, industry: "" }).status, "potential_fit", "startup targetSector is included in funding eligibility screening");
assert.equal(evaluateFundingFit({ ...opportunity, status: "closed" }, startup, profile).status, "needs_review");
assert.equal(evaluateFundingFit({ ...opportunity, closingDate: "2020-01-01" }, startup, profile).status, "needs_review");
assert.equal(evaluateFundingFit({ ...opportunity, sectors: ["biotech"] }, startup, profile).status, "mismatch");
assert.equal(evaluateFundingFit({ ...opportunity, stages: ["pre-seed"] }, startup, null).status, "needs_review");
assert.equal(evaluateFundingFit({ ...opportunity, eligibleEntityTypes: ["nonprofit"] }, startup, profile).status, "mismatch");
assert.equal(evaluateFundingFit({ ...opportunity, jurisdictions: [], sectors: [], stages: [], eligibleEntityTypes: [] }, startup, profile).status, "needs_review");
const applications = [{ id: "app-1", kind: "funding_application" }];
assert.deepEqual(validateFundingApplication({ opportunityId: "grant-1", startupEntityId: "startup-1", status: "drafting", requestedAmount: 500, currency: "INR" }, [opportunity], [startup]), []);
assert.ok(validateFundingApplication({ opportunityId: "bad", startupEntityId: "bad", status: "unknown" }, [opportunity], [startup]).length >= 3);
assert.ok(validateFundingApplication({ opportunityId: "grant-1", startupEntityId: "startup-1", status: "drafting", currency: "rupees" }, [opportunity], [startup]).some(issue => issue.includes("three-letter code")));
assert.ok(FUNDING_APPLICATION_STATUSES.includes("submitted"));
const summary = summarizeGrantFunding([
  opportunity,
  { ...opportunity, id: "grant-2", closingDate: "2020-01-01", verificationStatus: "unverified" },
  { id: "app-1", kind: "funding_application", status: "submitted" },
  { id: "app-2", kind: "funding_application", status: "approved" }
]);
assert.equal(summary.opportunities, 2);
assert.equal(summary.openOpportunities, 1);
assert.equal(summary.pastDeadlines, 1);
assert.equal(summary.activeApplications, 1);
assert.equal(summary.approvedApplications, 1);
process.stdout.write("Grant & Funding Discovery validation tests passed.\n");
