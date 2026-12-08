export const FUNDRAISING_PIPELINE_STAGES = Object.freeze([
  "identified", "qualified", "intro_requested", "contacted", "meeting_scheduled",
  "due_diligence", "term_sheet", "committed", "passed", "on_hold"
]);
export const FUNDRAISING_ACTIVITY_TYPES = Object.freeze([
  "email", "call", "meeting", "referral", "event", "data_room", "stage_change", "other"
]);
export const FUNDRAISING_ACTIVITY_DIRECTIONS = Object.freeze(["inbound", "outbound", "internal"]);
export const FUNDRAISING_PRIORITIES = Object.freeze(["low", "normal", "high"]);

const clean = value => String(value ?? "").trim();
const validDate = value => {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parsed = new Date(text + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text;
};
const entities = records => records.filter(row => row?.kind === "entity");
export const fundraisingStageLabel = value => clean(value).split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");

export function validateFundraisingPipeline(input, records = []) {
  const issues = [];
  const rows = entities(records);
  if (!rows.some(row => row.id === clean(input?.startupEntityId) && ["startup", "company"].includes(clean(row.entityType)))) {
    issues.push("Choose an existing canonical startup or company.");
  }
  if (!rows.some(row => row.id === clean(input?.investorEntityId) && ["investor", "fund"].includes(clean(row.entityType)))) {
    issues.push("Choose an existing canonical investor or fund.");
  }
  if (!FUNDRAISING_PIPELINE_STAGES.includes(clean(input?.stage))) issues.push("Choose a supported fundraising pipeline stage.");
  if (!FUNDRAISING_PRIORITIES.includes(clean(input?.priority))) issues.push("Choose a supported priority.");
  if (clean(input?.askAmount) && (!Number.isFinite(Number(input.askAmount)) || Number(input.askAmount) <= 0)) {
    issues.push("Target ask must be a positive number when provided.");
  }
  if (!/^[A-Z]{3}$/.test(clean(input?.currency).toUpperCase())) issues.push("Pipeline currency must be a three-letter ISO code.");
  if (clean(input?.expectedCloseDate) && !validDate(input.expectedCloseDate)) issues.push("Expected close date must be a valid calendar date.");
  for (const key of ["contactName", "contactRole", "owner", "notes", "evidenceRef"]) {
    if (clean(input?.[key]).length > 4000) issues.push(key + " is limited to 4,000 characters.");
  }
  return [...new Set(issues)];
}

export function findFundraisingPipeline(records = [], startupEntityId = "", investorEntityId = "") {
  return records.find(row => row?.kind === "fundraising_pipeline"
    && row.startupEntityId === startupEntityId
    && row.investorEntityId === investorEntityId) || null;
}

export function validateFundraisingActivity(input, pipelines = []) {
  const issues = [];
  if (!pipelines.some(row => row?.kind === "fundraising_pipeline" && row.id === clean(input?.pipelineId))) {
    issues.push("Choose an existing fundraising pipeline record.");
  }
  if (!FUNDRAISING_ACTIVITY_TYPES.includes(clean(input?.activityType))) issues.push("Choose a supported activity type.");
  if (!FUNDRAISING_ACTIVITY_DIRECTIONS.includes(clean(input?.direction))) issues.push("Choose a supported activity direction.");
  if (!clean(input?.subject)) issues.push("Activity subject is required.");
  if (!clean(input?.summary)) issues.push("Activity summary is required.");
  if (!validDate(input?.occurredOn)) issues.push("Activity date must be a valid calendar date.");
  if (clean(input?.followUpDate) && !validDate(input.followUpDate)) issues.push("Follow-up date must be a valid calendar date.");
  if (clean(input?.subject).length > 240) issues.push("Activity subject is limited to 240 characters.");
  for (const key of ["summary", "outcome", "nextAction", "contactName", "evidenceRef"]) {
    if (clean(input?.[key]).length > 4000) issues.push(key + " is limited to 4,000 characters.");
  }
  if (clean(input?.followUpDate) && !clean(input?.nextAction)) issues.push("Add the next action when setting a follow-up date.");
  return [...new Set(issues)];
}

export function summarizeFundraisingCrm(records = [], today = new Date().toISOString().slice(0, 10)) {
  const pipelines = records.filter(row => row?.kind === "fundraising_pipeline");
  const activities = records.filter(row => row?.kind === "fundraising_activity");
  const active = pipelines.filter(row => !["committed", "passed"].includes(row.stage));
  const followUps = activities.filter(row => row.followUpDate && row.followUpDate <= today && row.nextAction);
  return {
    pipelines: pipelines.length,
    active: active.length,
    meetings: pipelines.filter(row => row.stage === "meeting_scheduled").length,
    diligence: pipelines.filter(row => row.stage === "due_diligence").length,
    committed: pipelines.filter(row => row.stage === "committed").length,
    passed: pipelines.filter(row => row.stage === "passed").length,
    overdueFollowUps: followUps.filter(row => row.followUpDate < today).length,
    dueToday: followUps.filter(row => row.followUpDate === today).length,
    activityCount: activities.length
  };
}
