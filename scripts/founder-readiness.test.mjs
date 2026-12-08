import assert from "node:assert/strict";
import { assessFounderReadiness, FOUNDER_READINESS_SECTIONS, validateFounderReadinessProfile } from "../src/lib/founder-readiness.mjs";

const startup = { id: "s1", kind: "entity", entityType: "startup", name: "Example Startup" };
const empty = assessFounderReadiness();
assert.equal(empty.status, "not_started");
assert.equal(empty.completenessPercent, 0);
assert.equal(empty.evidenceCoveragePercent, 0);
assert.equal(empty.totalSections, FOUNDER_READINESS_SECTIONS.length);

const partial = assessFounderReadiness({
  answers: { registeredLegalName: "Example Startup Private Limited", customerProblem: "Inspection variation" },
  evidence: { company_ownership: "INC-CERT-001" }
});
assert.equal(partial.status, "in_progress");
assert.equal(partial.completedFields, 2);
assert.equal(partial.evidenceProvided, 1);
assert.ok(partial.missingCount > 0);

const answers = {};
const evidence = {};
for (const section of FOUNDER_READINESS_SECTIONS) {
  for (const field of section.fields) answers[field.key] = "Founder-supplied test evidence";
  if (section.evidenceRequired) evidence[section.id] = "DOC-" + section.id.toUpperCase();
}
const complete = assessFounderReadiness({ answers, evidence });
assert.equal(complete.status, "ready_for_human_review");
assert.equal(complete.completenessPercent, 100);
assert.equal(complete.evidenceCoveragePercent, 100);
assert.equal(complete.missingCount, 0);
assert.equal(complete.completedSections, FOUNDER_READINESS_SECTIONS.length);

const missingProof = { ...evidence };
delete missingProof.financial_plan;
const evidenceGap = assessFounderReadiness({ answers, evidence: missingProof });
assert.equal(evidenceGap.status, "in_progress");
assert.equal(evidenceGap.completenessPercent, 100);
assert.ok(evidenceGap.missingCount > 0);

assert.deepEqual(validateFounderReadinessProfile({
  startupEntityId: "s1", answers: { registeredLegalName: "Example" }, evidence: {}
}, [startup]), []);
assert.ok(validateFounderReadinessProfile({ startupEntityId: "missing", answers: {}, evidence: {} }, [startup]).length > 0);
assert.ok(validateFounderReadinessProfile({ startupEntityId: "s1", answers: { invalidField: "x" }, evidence: {} }, [startup]).some(issue => issue.includes("unsupported answer")));
assert.ok(validateFounderReadinessProfile({ startupEntityId: "s1", answers: { registeredLegalName: "x".repeat(6001) }, evidence: {} }, [startup]).some(issue => issue.includes("6,000")));
assert.ok(validateFounderReadinessProfile({ startupEntityId: "s1", answers: {}, evidence: { invalid_section: "DOC" } }, [startup]).some(issue => issue.includes("unsupported evidence")));

process.stdout.write("Founder fundraising readiness assessment and validation tests passed.\n");
