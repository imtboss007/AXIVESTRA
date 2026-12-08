import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Activity, CalendarClock, CheckCircle2, ClipboardList, Plus, ShieldCheck, Users } from "lucide-react";
import {
  FUNDRAISING_PIPELINE_STAGES, FUNDRAISING_ACTIVITY_TYPES, FUNDRAISING_ACTIVITY_DIRECTIONS,
  FUNDRAISING_PRIORITIES, findFundraisingPipeline, fundraisingStageLabel,
  summarizeFundraisingCrm, validateFundraisingActivity, validateFundraisingPipeline
} from "./lib/fundraising-crm.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
const makeId = () => globalThis.crypto?.randomUUID?.() || "crm-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const dateToday = () => new Date().toISOString().slice(0, 10);
const label = (value: unknown) => String(value ?? "").split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const money = (amount: unknown, currency: unknown) => {
  if (amount === null || amount === undefined || String(amount).trim() === "") return "Ask not recorded";
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: String(currency || "INR"), maximumFractionDigits: 0 }).format(Number(amount)); }
  catch { return String(amount) + " " + String(currency || ""); }
};
const emptyPipeline = {
  startupEntityId: "", investorEntityId: "", stage: "identified", priority: "normal",
  askAmount: "", currency: "INR", expectedCloseDate: "", contactName: "", contactRole: "",
  owner: "", notes: "", evidenceRef: ""
};
const emptyActivity = {
  pipelineId: "", activityType: "meeting", direction: "inbound", subject: "",
  occurredOn: dateToday(), contactName: "", summary: "", outcome: "",
  nextAction: "", followUpDate: "", evidenceRef: ""
};

export default function FundraisingCrm({ records, onChange, entities, companyRole }: Props) {
  const [section, setSection] = useState<"pipeline" | "followups" | "activity">("pipeline");
  const [pipelineForm, setPipelineForm] = useState(emptyPipeline);
  const [activityForm, setActivityForm] = useState(emptyActivity);
  const [selectedPipelineId, setSelectedPipelineId] = useState("");
  const [notice, setNotice] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const readOnly = companyRole === "read_only";
  const startups = useMemo(() => entities.filter(row => ["startup", "company"].includes(String(row.entityType || ""))), [entities]);
  const investors = useMemo(() => entities.filter(row => ["investor", "fund"].includes(String(row.entityType || ""))), [entities]);
  const pipelines = useMemo(() => records.filter(row => row.kind === "fundraising_pipeline"), [records]);
  const activities = useMemo(() => records.filter(row => row.kind === "fundraising_activity"), [records]);
  const summary = summarizeFundraisingCrm(records);
  const selectedPipeline = pipelines.find(row => row.id === selectedPipelineId) || pipelines[0] || null;
  const startupName = (id: string) => String(startups.find(row => row.id === id)?.name || "Unknown startup");
  const investorName = (id: string) => String(investors.find(row => row.id === id)?.name || "Unknown investor");
  const activitiesFor = (id: string) => activities.filter(row => row.pipelineId === id)
    .sort((a,b) => String(b.occurredOn || "").localeCompare(String(a.occurredOn || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const filteredPipelines = pipelines.filter(row => stageFilter === "all" || row.stage === stageFilter)
    .sort((a,b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  const followUps = activities.filter(row => row.followUpDate && row.nextAction)
    .sort((a,b) => String(a.followUpDate).localeCompare(String(b.followUpDate)));

  const savePipeline = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const duplicate = findFundraisingPipeline(records, pipelineForm.startupEntityId, pipelineForm.investorEntityId);
    if (duplicate) {
      setNotice("A pipeline already exists for this startup/investor pair. Open the existing record rather than creating a duplicate.");
      setSelectedPipelineId(String(duplicate.id));
      return;
    }
    const input = {
      ...pipelineForm,
      askAmount: pipelineForm.askAmount.trim() ? Number(pipelineForm.askAmount) : null,
      currency: pipelineForm.currency.toUpperCase(),
      expectedCloseDate: pipelineForm.expectedCloseDate || ""
    };
    const issues = validateFundraisingPipeline(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    const record = { id: makeId(), kind: "fundraising_pipeline", ...input, createdAt: now, updatedAt: now };
    onChange([...records, record]);
    setPipelineForm(emptyPipeline);
    setSelectedPipelineId(record.id);
    setSection("activity");
    setNotice("Fundraising pipeline record saved. No investor was contacted and no message was sent.");
  };

  const changeStage = (pipeline: RecordItem, event: ChangeEvent<HTMLSelectElement>) => {
    if (readOnly) return;
    const nextStage = event.target.value;
    if (nextStage === pipeline.stage) return;
    if (!FUNDRAISING_PIPELINE_STAGES.some(stage => stage === nextStage)) return;
    const now = new Date().toISOString();
    const log = {
      id: makeId(), kind: "fundraising_activity", pipelineId: pipeline.id,
      activityType: "stage_change", direction: "internal", subject: "Pipeline stage changed",
      occurredOn: dateToday(), contactName: "", summary: "Stage changed from " + fundraisingStageLabel(pipeline.stage) + " to " + fundraisingStageLabel(nextStage) + ".",
      outcome: "", nextAction: "", followUpDate: "", evidenceRef: "", createdAt: now, updatedAt: now
    };
    onChange(records.map(row => row.id === pipeline.id ? { ...row, stage: nextStage, updatedAt: now } : row).concat(log));
    setNotice("Pipeline stage updated and recorded in its internal activity history.");
  };

  const logActivity = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { ...activityForm, pipelineId: activityForm.pipelineId || String(selectedPipeline?.id || "") };
    const issues = validateFundraisingActivity(input, pipelines);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    onChange([...records, { id: makeId(), kind: "fundraising_activity", ...input, createdAt: now, updatedAt: now }]);
    setActivityForm({ ...emptyActivity, pipelineId: input.pipelineId });
    setSelectedPipelineId(input.pipelineId);
    setNotice("Activity logged manually. AXIVESTRA has not sent a message, shared a document or created a calendar event.");
  };

  const updateActivityField = (key: string, value: string) => setActivityForm(current => ({ ...current, [key]: value }));
  const activityForFollowUp = (row: RecordItem) => pipelines.find(item => item.id === row.pipelineId);
  const openPipeline = (id: string) => { setSelectedPipelineId(id); setActivityForm(current => ({ ...current, pipelineId: id })); setSection("activity"); };

  return <section className="ax-capital-page" aria-label="Fundraising CRM">
    <div className="ax-capital-discovery-note">
      <Activity size={21}/>
      <div><strong>Fundraising CRM</strong><p>Track investor relationships from identification through qualification, meetings, diligence, term sheets and close. Every interaction is logged by a person; this module never sends messages or contacts investors automatically.</p></div>
    </div>

    {notice && <div className="notice"><CheckCircle2 size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}

    <div className="ax-capital-kpis">
      <article><span><Users size={14}/> PIPELINES</span><strong>{summary.pipelines}</strong><small>{summary.active} active relationships</small></article>
      <article><span><CalendarClock size={14}/> MEETINGS</span><strong>{summary.meetings}</strong><small>Currently at meeting stage</small></article>
      <article><span><ShieldCheck size={14}/> DUE DILIGENCE</span><strong>{summary.diligence}</strong><small>Currently in diligence</small></article>
      <article><span><ClipboardList size={14}/> FOLLOW-UPS</span><strong>{summary.overdueFollowUps + summary.dueToday}</strong><small>{summary.overdueFollowUps} overdue · {summary.dueToday} due today</small></article>
    </div>

    <nav className="ax-capital-tabs" aria-label="Fundraising CRM sections">
      {([[ "pipeline", "Pipeline" ], [ "followups", "Follow-ups" ], [ "activity", "Activity Log" ]] as const).map(([key,title]) =>
        <button key={key} type="button" className={section===key ? "active" : ""} onClick={()=>setSection(key)}>{title}</button>)}
    </nav>

    {section === "pipeline" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Create investor pipeline</h2><p>Link one existing startup/company to one existing investor/fund.</p></div><Plus size={20}/></div>
        {startups.length && investors.length ? <form className="ax-capital-form" onSubmit={savePipeline}>
          <label>Startup / company *<select required value={pipelineForm.startupEntityId} onChange={event=>setPipelineForm({...pipelineForm,startupEntityId:event.target.value})}><option value="">Choose a startup</option>{startups.map(row=><option key={row.id} value={row.id}>{String(row.name)}</option>)}</select></label>
          <label>Investor / fund *<select required value={pipelineForm.investorEntityId} onChange={event=>setPipelineForm({...pipelineForm,investorEntityId:event.target.value})}><option value="">Choose an investor</option>{investors.map(row=><option key={row.id} value={row.id}>{String(row.name)}</option>)}</select></label>
          <div className="form-two">
            <label>Pipeline stage<select value={pipelineForm.stage} onChange={event=>setPipelineForm({...pipelineForm,stage:event.target.value})}>{FUNDRAISING_PIPELINE_STAGES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
            <label>Priority<select value={pipelineForm.priority} onChange={event=>setPipelineForm({...pipelineForm,priority:event.target.value})}>{FUNDRAISING_PRIORITIES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
          </div>
          <div className="form-two"><label>Target ask amount<input type="number" min="0.01" step="any" value={pipelineForm.askAmount} onChange={event=>setPipelineForm({...pipelineForm,askAmount:event.target.value})} placeholder="Optional"/></label><label>Currency<input maxLength={3} value={pipelineForm.currency} onChange={event=>setPipelineForm({...pipelineForm,currency:event.target.value.toUpperCase()})}/></label></div>
          <div className="form-two"><label>Expected close date<input type="date" value={pipelineForm.expectedCloseDate} onChange={event=>setPipelineForm({...pipelineForm,expectedCloseDate:event.target.value})}/></label><label>Pipeline owner<input value={pipelineForm.owner} onChange={event=>setPipelineForm({...pipelineForm,owner:event.target.value})} placeholder="Founder / team owner"/></label></div>
          <div className="form-two"><label>Investor contact name<input value={pipelineForm.contactName} onChange={event=>setPipelineForm({...pipelineForm,contactName:event.target.value})} placeholder="Manually recorded person"/></label><label>Contact role<input value={pipelineForm.contactRole} onChange={event=>setPipelineForm({...pipelineForm,contactRole:event.target.value})} placeholder="Partner / Principal / Analyst"/></label></div>
          <label>Pipeline notes<textarea rows={2} value={pipelineForm.notes} onChange={event=>setPipelineForm({...pipelineForm,notes:event.target.value})} placeholder="Founder notes, introduction context and open questions"/></label>
          <label>Evidence / source locator<input value={pipelineForm.evidenceRef} onChange={event=>setPipelineForm({...pipelineForm,evidenceRef:event.target.value})} placeholder="Existing source, referral or document reference"/></label>
          <button className="primary-button" type="submit" disabled={readOnly}>Save pipeline record</button>
        </form> : <p className="ax-capital-empty">Create a canonical startup/company and investor/fund record in Investor & Fund Directory first.</p>}
      </section>

      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Investor pipeline register</h2><p>{pipelines.length} saved startup–investor relationships · duplicate pairs are blocked.</p></div><ClipboardList size={20}/></div>
        <label className="ax-capital-form">Filter by stage<select value={stageFilter} onChange={event=>setStageFilter(event.target.value)}><option value="all">All stages</option>{FUNDRAISING_PIPELINE_STAGES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
        <div className="ax-capital-record-list">
          {filteredPipelines.map(pipeline=><article key={pipeline.id}>
            <div><strong>{startupName(String(pipeline.startupEntityId))} → {investorName(String(pipeline.investorEntityId))}</strong>
              <small>{label(pipeline.stage)} · {label(pipeline.priority)} priority</small>
              <small>{money(pipeline.askAmount,pipeline.currency)}{pipeline.expectedCloseDate ? " · Expected close " + String(pipeline.expectedCloseDate) : ""}</small>
              <small>{String(pipeline.contactName || "Contact not recorded")}{pipeline.contactRole ? " · " + String(pipeline.contactRole) : ""}{pipeline.owner ? " · Owner: " + String(pipeline.owner) : ""}</small>
            </div>
            <div className="ax-capital-row-actions">
              <select aria-label={"Change stage for " + startupName(String(pipeline.startupEntityId)) + " and " + investorName(String(pipeline.investorEntityId))} value={String(pipeline.stage)} disabled={readOnly} onChange={event=>changeStage(pipeline,event)}>
                {FUNDRAISING_PIPELINE_STAGES.map(value=><option key={value} value={value}>{label(value)}</option>)}
              </select>
              <button type="button" className="secondary-button" onClick={()=>openPipeline(pipeline.id)}>Open timeline</button>
            </div>
          </article>)}
          {filteredPipelines.length===0 && <p className="ax-capital-empty">No pipeline records match this filter.</p>}
        </div>
      </section>
    </div>}

    {section === "followups" && <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Follow-up register</h2><p>Follow-ups are created from manually logged activities. Due dates are not sent as notifications by this module.</p></div><CalendarClock size={20}/></div>
      <div className="ax-capital-record-list">
        {followUps.map(item=>{
          const pipeline=activityForFollowUp(item);
          const due=String(item.followUpDate);
          const state=due < dateToday() ? "Overdue" : due === dateToday() ? "Due today" : "Upcoming";
          return <article key={item.id}>
            <div><strong>{String(item.nextAction)}</strong>
              <small>{state} · {due} · {String(item.subject)}</small>
              <small>{pipeline ? startupName(String(pipeline.startupEntityId)) + " → " + investorName(String(pipeline.investorEntityId)) : "Pipeline not found"}</small>
            </div>
            {pipeline && <div className="ax-capital-row-actions"><button className="secondary-button" type="button" onClick={()=>openPipeline(pipeline.id)}>Open pipeline</button></div>}
          </article>;
        })}
        {followUps.length===0 && <p className="ax-capital-empty">No follow-ups have been recorded yet. Add a next action and follow-up date from the Activity Log.</p>}
      </div>
    </section>}

    {section === "activity" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Log an investor interaction</h2><p>Record what actually happened. This form does not send or schedule anything.</p></div><Activity size={20}/></div>
        {pipelines.length ? <form className="ax-capital-form" onSubmit={logActivity}>
          <label>Startup → investor pipeline *<select required value={activityForm.pipelineId || String(selectedPipeline?.id || "")} onChange={event=>updateActivityField("pipelineId",event.target.value)}><option value="">Choose pipeline</option>{pipelines.map(row=><option key={row.id} value={row.id}>{startupName(String(row.startupEntityId))} → {investorName(String(row.investorEntityId))}</option>)}</select></label>
          <div className="form-two"><label>Activity type<select value={activityForm.activityType} onChange={event=>updateActivityField("activityType",event.target.value)}>{FUNDRAISING_ACTIVITY_TYPES.filter(value=>value!=="stage_change").map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Direction<select value={activityForm.direction} onChange={event=>updateActivityField("direction",event.target.value)}>{FUNDRAISING_ACTIVITY_DIRECTIONS.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label></div>
          <div className="form-two"><label>Activity date *<input type="date" required value={activityForm.occurredOn} onChange={event=>updateActivityField("occurredOn",event.target.value)}/></label><label>Contact name<input value={activityForm.contactName} onChange={event=>updateActivityField("contactName",event.target.value)} placeholder="Person involved (optional)"/></label></div>
          <label>Subject *<input required maxLength={240} value={activityForm.subject} onChange={event=>updateActivityField("subject",event.target.value)} placeholder="Intro call, investor email received, partner meeting…"/></label>
          <label>Interaction summary *<textarea required rows={3} value={activityForm.summary} onChange={event=>updateActivityField("summary",event.target.value)} placeholder="Concise factual notes about the interaction"/></label>
          <label>Outcome / response<textarea rows={2} value={activityForm.outcome} onChange={event=>updateActivityField("outcome",event.target.value)} placeholder="What was decided or requested?"/></label>
          <label>Next action<textarea rows={2} value={activityForm.nextAction} onChange={event=>updateActivityField("nextAction",event.target.value)} placeholder="What should the founder/team do next?"/></label>
          <div className="form-two"><label>Follow-up date<input type="date" value={activityForm.followUpDate} onChange={event=>updateActivityField("followUpDate",event.target.value)}/></label><label>Evidence / document locator<input value={activityForm.evidenceRef} onChange={event=>updateActivityField("evidenceRef",event.target.value)} placeholder="Optional reference ID or approved URL"/></label></div>
          <button className="primary-button" type="submit" disabled={readOnly}>Save activity record</button>
        </form> : <p className="ax-capital-empty">Create a pipeline record before logging investor interactions.</p>}
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Interaction timeline</h2><p>{activitiesFor(String(selectedPipeline?.id || "")).length} dated entries for the selected pipeline.</p></div><Activity size={20}/></div>
        {pipelines.length ? <label className="ax-capital-form">Select pipeline<select value={String(selectedPipeline?.id || "")} onChange={event=>{setSelectedPipelineId(event.target.value);setActivityForm(current=>({...current,pipelineId:event.target.value}));}}>{pipelines.map(row=><option key={row.id} value={row.id}>{startupName(String(row.startupEntityId))} → {investorName(String(row.investorEntityId))}</option>)}</select></label> : null}
        <div className="ax-capital-record-list">
          {selectedPipeline && activitiesFor(selectedPipeline.id).map(item=><article key={item.id}>
            <div><strong>{String(item.subject)}</strong><small>{String(item.occurredOn)} · {label(item.activityType)} · {label(item.direction)}</small>
              <small>{String(item.summary)}</small>
              {String(item.outcome || "").length > 0 && <small>Outcome: {String(item.outcome)}</small>}
              {String(item.nextAction || "").length > 0 && <small>Next: {String(item.nextAction)}{item.followUpDate ? " · Follow up " + String(item.followUpDate) : ""}</small>}
            </div>
          </article>)}
          {(!selectedPipeline || activitiesFor(selectedPipeline.id).length===0) && <p className="ax-capital-empty">No timeline entries yet. Log a call, meeting, referral or manually sent/received communication.</p>}
        </div>
      </section>
    </div>}
    <p className="ax-capital-footnote">CRM stages and interaction notes are user-entered operational records. “Committed” is a pipeline stage, not verified cash received; record actual transfers separately in the Capital Ledger. No outreach, message dispatch, calendar creation or notification is automated.</p>
  </section>;
}
