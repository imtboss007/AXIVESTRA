import assert from "node:assert/strict";
import {
  validateStartupProfile, validateTechnologyProfile, validateTechnologyAssessment,
  summarizeStartupTechnology, TECHNOLOGY_LINK_TYPES
} from "../src/lib/startup-technology-intelligence.mjs";

const startups = [{ id: "startup-1", entityType: "startup", name: "Factory AI" }];
const techs = [{ id: "tech-1", kind: "technology_profile", name: "Machine vision platform" }];
assert.deepEqual(validateStartupProfile({ startupEntityId: "startup-1", problem: "Inspection variation", evidenceRef: "founder interview 2026-12-05" }, startups), []);
assert.ok(validateStartupProfile({ startupEntityId: "missing", solution: "Automated inspection", evidenceRef: "" }, startups).length >= 2);
assert.ok(validateStartupProfile({ startupEntityId: "startup-1", productOrService: "Inspection platform", foundedYear: "19x2", evidenceRef: "STARTUP-DOC-1" }, startups).some(issue => issue.includes("Founded year")));
assert.deepEqual(validateTechnologyProfile({ name: "Machine vision", domain: "Industrial AI", technologyReadinessLevel: 6, deploymentState: "pilot", ipStatus: "filed", evidenceRef: "TECH-REPORT-001" }), []);
assert.ok(validateTechnologyProfile({ name: "", domain: "", technologyReadinessLevel: 10, deploymentState: "unknown", ipStatus: "unknown", evidenceRef: "" }).length >= 5);
assert.deepEqual(validateTechnologyAssessment({ startupEntityId: "startup-1", technologyId: "tech-1", relationshipType: "develops", deploymentState: "pilot", evidenceRef: "PILOT-REPORT-7" }, startups, techs), []);
assert.ok(validateTechnologyAssessment({ startupEntityId: "x", technologyId: "y", relationshipType: "made_up", deploymentState: "unknown", evidenceRef: "" }, startups, techs).length >= 5);
assert.ok(TECHNOLOGY_LINK_TYPES.includes("licenses"));
const summary = summarizeStartupTechnology([
  { id: "s1", kind: "startup_profile", verificationStatus: "unverified" },
  { id: "t1", kind: "technology_profile", technologyReadinessLevel: 4, verificationStatus: "verified" },
  { id: "t2", kind: "technology_profile", technologyReadinessLevel: 4, verificationStatus: "unverified" },
  { id: "a1", kind: "technology_assessment", verificationStatus: "unverified" }
]);
assert.equal(summary.startupProfiles, 1);
assert.equal(summary.technologies, 2);
assert.equal(summary.assessments, 1);
assert.equal(summary.unreviewed, 3);
assert.equal(summary.trlDistribution.find(row => row.level === 4).count, 2);
process.stdout.write("Startup & Technology Intelligence validation tests passed.\n");
