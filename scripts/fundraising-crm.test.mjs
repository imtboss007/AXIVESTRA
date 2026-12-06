import assert from "node:assert/strict";
import {
  FUNDRAISING_PIPELINE_STAGES, FUNDRAISING_ACTIVITY_TYPES,
  validateFundraisingPipeline, findFundraisingPipeline,
  validateFundraisingActivity, summarizeFundraisingCrm
} from "../src/lib/fundraising-crm.mjs";

const investor = { id: "i1", kind: "entity", entityType: "investor", name: "Fund A" };
const startup = { id: "s1", kind: "entity", entityType: "startup", name: "Startup A" };
const entities = [investor, startup];
const pipeline = {
  id: "p1", kind: "fundraising_pipeline", startupEntityId: "s1", investorEntityId: "i1",
  stage: "qualified", priority: "high", askAmount: 25000000, currency: "INR",
  expectedCloseDate: "2027-06-30", contactName: "Founder contact", owner: "Founder"
};
assert.equal(FUNDRAISING_PIPELINE_STAGES.includes("term_sheet"), true);
assert.equal(FUNDRAISING_ACTIVITY_TYPES.includes("meeting"), true);
assert.deepEqual(validateFundraisingPipeline(pipeline, entities), []);
assert.ok(validateFundraisingPipeline({ ...pipeline, startupEntityId: "unknown" }, entities).some(issue => issue.includes("canonical startup")));
assert.ok(validateFundraisingPipeline({ ...pipeline, investorEntityId: "unknown" }, entities).some(issue => issue.includes("canonical investor")));
assert.ok(validateFundraisingPipeline({ ...pipeline, currency: "rupees" }, entities).some(issue => issue.includes("ISO code")));
assert.ok(validateFundraisingPipeline({ ...pipeline, expectedCloseDate: "2027-02-31" }, entities).some(issue => issue.includes("valid calendar date")));
assert.ok(validateFundraisingPipeline({ ...pipeline, stage: "automatic_outreach" }, entities).some(issue => issue.includes("stage")));
assert.equal(findFundraisingPipeline([pipeline], "s1", "i1").id, "p1");
assert.equal(findFundraisingPipeline([pipeline], "s1", "i2"), null);

const activity = {
  id: "a1", kind: "fundraising_activity", pipelineId: "p1", activityType: "meeting",
  direction: "inbound", subject: "Initial founder meeting", summary: "Investor requested product and customer details",
  outcome: "Follow-up diligence discussion", occurredOn: "2026-12-06",
  followUpDate: "2026-12-10", nextAction: "Prepare and share approved product brief"
};
assert.deepEqual(validateFundraisingActivity(activity, [pipeline]), []);
assert.ok(validateFundraisingActivity({ ...activity, occurredOn: "2026-02-31" }, [pipeline]).some(issue => issue.includes("valid calendar date")));
assert.ok(validateFundraisingActivity({ ...activity, followUpDate: "2026-12-09", nextAction: "" }, [pipeline]).some(issue => issue.includes("next action")));
assert.ok(validateFundraisingActivity({ ...activity, pipelineId: "missing" }, [pipeline]).some(issue => issue.includes("existing fundraising pipeline")));

const summary = summarizeFundraisingCrm([
  pipeline,
  { ...pipeline, id: "p2", stage: "meeting_scheduled" },
  { ...pipeline, id: "p3", stage: "due_diligence" },
  { ...pipeline, id: "p4", stage: "committed" },
  { ...pipeline, id: "p5", stage: "passed" },
  activity,
  { ...activity, id: "a2", followUpDate: "2026-12-05" },
  { ...activity, id: "a3", followUpDate: "2026-12-06" }
], "2026-12-06");
assert.equal(summary.pipelines, 5);
assert.equal(summary.active, 3);
assert.equal(summary.meetings, 1);
assert.equal(summary.diligence, 1);
assert.equal(summary.committed, 1);
assert.equal(summary.passed, 1);
assert.equal(summary.overdueFollowUps, 1);
assert.equal(summary.dueToday, 1);
assert.equal(summary.activityCount, 3);

process.stdout.write("Fundraising CRM validation and summary tests passed.\n");
