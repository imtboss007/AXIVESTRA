import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BadgeCheck, CalendarClock, ClipboardList, FileCheck2, HandCoins, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { isSourceEligible } from "./lib/capital-intelligence.mjs";
import {
  FUNDING_APPLICATION_STATUSES, FUNDING_TYPES, evaluateFundingFit,
  summarizeGrantFunding, validateFundingApplication, validateFundingOpportunity
} from "./lib/grant-funding-discovery.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; companyRole?: string };
const makeId = () => globalThis.crypto?.randomUUID?.() || "fund-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const label = (value: unknown) => String(value ?? "").split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const words = (value: string) => value.split(/[,;\n]+/).map(item => item.trim()).filter(Boolean);
const dateToday = () => new Date().toISOString().slice(0, 10);
const emptyOpportunity = {
  sourceId: "", name: "", providerName: "", fundingType: "grant", status: "unknown",
  jurisdictions: "", sectors: "", stages: "", eligibleEntityTypes: "startup, company",
  minimumAward: "", maximumAward: "", currency: "INR", coFundingRequired: false,
  coFundingNotes: "", openingDate: "", closingDate: "", applicationUrl: "", evidenceRef: "",
  programmeNotes: ""
};
const emptyApplication = {
  opportunityId: "", startupEntityId: "", status: "research", requestedAmount: "",
  currency: "INR", followUpDate: "", nextAction: "", applicationReference: "", notes: ""
};

export default function GrantFundingDiscovery({ records, onChange, companyRole }: Props) {
  const [section, setSection] = useState<"opportunities" | "eligibility" | "applications">("opportunities");
  const [opportunityForm, setOpportunityForm] = useState(emptyOpportunity);
  const [applicationForm, setApplicationForm] = useState(emptyApplication);
  const [editingApplicationId, setEditingApplicationId] = useState("");
  const [editingOpportunityId, setEditingOpportunityId] = useState("");
  const [notice, setNotice] = useState("");
  const readOnly = companyRole === "read_only";
  const canReview = !companyRole || companyRole === "owner" || companyRole === "admin";
  const sources = records.filter(row => row.kind === "source");
  const approvedSources = sources.filter(source => isSourceEligible(source, "manual"));
  const entities = useMemo(() => records.filter(row => row.kind === "entity"), [records]);
  const startups = entities.filter(row => ["startup", "company"].includes(String(row.entityType)));
  const startupProfiles = records.filter(row => row.kind === "startup_profile");
  const opportunities = records.filter(row => row.kind === "funding_opportunity");
  const applications = records.filter(row => row.kind === "funding_application");
  const summary = summarizeGrantFunding(records);
  const sourceName = (id: string) => String(sources.find(row => row.id === id)?.name || "Unknown source");
  const startupName = (id: string) => String(startups.find(row => row.id === id)?.name || "Unknown startup");
  const opportunityName = (id: string) => String(opportunities.find(row => row.id === id)?.name || "Unknown programme");
  const profileFor = (id: string) => startupProfiles.find(row => row.startupEntityId === id) || null;
  const fits = opportunities.flatMap(opportunity => startups.map(startup => ({
    opportunity, startup, fit: evaluateFundingFit(opportunity, startup, profileFor(startup.id))
  })));
  const saveOpportunity = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { ...opportunityForm, minimumAward: opportunityForm.minimumAward.trim() ? Number(opportunityForm.minimumAward) : null, maximumAward: opportunityForm.maximumAward.trim() ? Number(opportunityForm.maximumAward) : null, currency: opportunityForm.currency.toUpperCase(), jurisdictions: words(opportunityForm.jurisdictions), sectors: words(opportunityForm.sectors), stages: words(opportunityForm.stages), eligibleEntityTypes: words(opportunityForm.eligibleEntityTypes) };
    const source = approvedSources.find(row => row.id === opportunityForm.sourceId);
    if (!source) { setNotice("Select an existing source approved for manual internal and commercial use."); return; }
    const issues = validateFundingOpportunity({ ...input, applicationUrl: opportunityForm.applicationUrl }, sources);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    if (editingOpportunityId) {
      onChange(records.map(row => row.id === editingOpportunityId ? { ...row, ...input, sourceName: source.name, sourceUrl: source.url, verificationStatus: "unverified", verifiedAt: null, updatedAt: now } : row));
      setNotice("Funding programme updated. Its evidence review has been reset and must be repeated.");
    } else {
      onChange([...records, { id: makeId(), kind: "funding_opportunity", ...input, sourceName: source.name, sourceUrl: source.url, verificationStatus: "unverified", createdAt: now, updatedAt: now }]);
      setNotice("Funding programme saved with source provenance. Its status and eligibility remain unverified until reviewed.");
    }
    setOpportunityForm(emptyOpportunity); setEditingOpportunityId("");
  };
  const editOpportunity = (record: RecordItem) => {
    setOpportunityForm({
      sourceId: String(record.sourceId || ""), name: String(record.name || ""), providerName: String(record.providerName || ""),
      fundingType: String(record.fundingType || "grant"), status: String(record.status || "unknown"),
      jurisdictions: Array.isArray(record.jurisdictions) ? record.jurisdictions.join(", ") : String(record.jurisdictions || ""),
      sectors: Array.isArray(record.sectors) ? record.sectors.join(", ") : String(record.sectors || ""),
      stages: Array.isArray(record.stages) ? record.stages.join(", ") : String(record.stages || ""),
      eligibleEntityTypes: Array.isArray(record.eligibleEntityTypes) ? record.eligibleEntityTypes.join(", ") : String(record.eligibleEntityTypes || ""),
      minimumAward: record.minimumAward == null ? "" : String(record.minimumAward), maximumAward: record.maximumAward == null ? "" : String(record.maximumAward),
      currency: String(record.currency || "INR"), coFundingRequired: Boolean(record.coFundingRequired), coFundingNotes: String(record.coFundingNotes || ""),
      openingDate: String(record.openingDate || ""), closingDate: String(record.closingDate || ""),
      applicationUrl: String(record.applicationUrl || ""), evidenceRef: String(record.evidenceRef || ""), programmeNotes: String(record.programmeNotes || "")
    });
    setEditingOpportunityId(record.id); setSection("opportunities");
  };
  const reviewOpportunity = (opportunity: RecordItem) => {
    const source = sources.find(row => row.id === opportunity.sourceId);
    if (!canReview || !source || !isSourceEligible(source, "manual") || !String(opportunity.evidenceRef || "").trim()) {
      setNotice("An authorised reviewer, an approved source and an evidence locator are required.");
      return;
    }
    onChange(records.map(row => row.id === opportunity.id ? { ...row, verificationStatus: "verified", verifiedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : row));
    setNotice("Programme evidence reviewed internally. This does not guarantee current availability or eligibility.");
  };
  const saveApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { ...applicationForm, requestedAmount: applicationForm.requestedAmount.trim() ? Number(applicationForm.requestedAmount) : null };
    const issues = validateFundingApplication(input, opportunities, startups);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    if (editingApplicationId) {
      onChange(records.map(row => row.id === editingApplicationId ? { ...row, ...input, updatedAt: now } : row));
      setNotice("Funding application tracker updated.");
    } else {
      onChange([...records, { id: makeId(), kind: "funding_application", ...input, createdAt: now, updatedAt: now }]);
      setNotice("Funding application tracker entry created. No submission or external contact was made.");
    }
    setApplicationForm(emptyApplication);
    setEditingApplicationId("");
  };
  const editApplication = (record: RecordItem) => {
    setApplicationForm({
      opportunityId: String(record.opportunityId || ""), startupEntityId: String(record.startupEntityId || ""),
      status: String(record.status || "research"), requestedAmount: record.requestedAmount == null ? "" : String(record.requestedAmount),
      currency: String(record.currency || "INR"), followUpDate: String(record.followUpDate || ""),
      nextAction: String(record.nextAction || ""), applicationReference: String(record.applicationReference || ""), notes: String(record.notes || "")
    });
    setEditingApplicationId(record.id); setSection("applications");
  };
  const remove = (record: RecordItem) => {
    if (record.kind === "funding_opportunity" && applications.some(item => item.opportunityId === record.id)) {
      setNotice("This programme is referenced by an application tracker entry. Close or remove the application entry first."); return;
    }
    if (record.kind === "funding_application" && readOnly) return;
    onChange(records.filter(item => item.id !== record.id));
    setNotice("Funding record removed from this workspace collection.");
  };
  const fitLabel = (status: string) => status === "potential_fit" ? "Potential fit — review required" : status === "mismatch" ? "Criteria mismatch" : "Needs more information";
  const dueLabel = (date: unknown) => {
    const value = String(date || "");
    if (!value) return "No closing date recorded";
    return value < dateToday() ? "Past deadline: " + value : "Closes: " + value;
  };

  return <section className="ax-capital-page" aria-label="Grant and funding discovery">
    <div className="ax-capital-discovery-note">
      <HandCoins size={21}/>
      <div><strong>Grant & Funding Discovery</strong><p>Capture source-attributed public programmes, screen published criteria against recorded startup facts, and track applications. Preliminary fit is not a grant award, eligibility ruling or funding guarantee.</p></div>
    </div>
    <div className="ax-capital-kpis">
      <article><span><ClipboardList size={14}/> PROGRAMMES</span><strong>{summary.opportunities}</strong><small>Source-linked funding programmes</small></article>
      <article><span><CalendarClock size={14}/> OPEN PROGRAMMES</span><strong>{summary.openOpportunities}</strong><small>Recorded as open and not past deadline</small></article>
      <article><span><FileCheck2 size={14}/> ACTIVE APPLICATIONS</span><strong>{summary.activeApplications}</strong><small>Research through shortlisted</small></article>
      <article><span><ShieldCheck size={14}/> NEEDS REVIEW</span><strong>{summary.unreviewed}</strong><small>Programme evidence not internally reviewed</small></article>
    </div>
    <nav className="ax-capital-tabs" aria-label="Grant funding sections">
      {([["opportunities","Programme Directory"],["eligibility","Eligibility Screening"],["applications","Application Tracker"]] as const).map(([key,title]) => <button key={key} type="button" className={section===key?"active":""} onClick={()=>setSection(key)}>{title}</button>)}
    </nav>
    {notice && <div className="notice"><BadgeCheck size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}

    {section==="opportunities" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Add grant or funding programme</h2><p>Only enter a programme from an approved, attributable source.</p></div><Plus size={20}/></div>
        {approvedSources.length ? <form className="ax-capital-form" onSubmit={saveOpportunity}>
          <label>Approved source *<select required value={opportunityForm.sourceId} onChange={event=>setOpportunityForm({...opportunityForm,sourceId:event.target.value})}><option value="">Choose approved source</option>{approvedSources.map(row=><option key={row.id} value={row.id}>{String(row.name)} · {String(row.jurisdiction||"")}</option>)}</select></label>
          <label>Programme name *<input required value={opportunityForm.name} onChange={event=>setOpportunityForm({...opportunityForm,name:event.target.value})}/></label>
          <div className="form-two"><label>Provider / agency<input value={opportunityForm.providerName} onChange={event=>setOpportunityForm({...opportunityForm,providerName:event.target.value})}/></label><label>Funding type<select value={opportunityForm.fundingType} onChange={event=>setOpportunityForm({...opportunityForm,fundingType:event.target.value})}>{FUNDING_TYPES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label></div>
          <div className="form-two"><label>Published status<select value={opportunityForm.status} onChange={event=>setOpportunityForm({...opportunityForm,status:event.target.value})}><option value="unknown">Not checked</option><option value="open">Open</option><option value="closed">Closed</option></select></label><label>Currency<input maxLength={3} value={opportunityForm.currency} onChange={event=>setOpportunityForm({...opportunityForm,currency:event.target.value.toUpperCase()})}/></label></div>
          <div className="form-two"><label>Minimum award<input type="number" min="0" value={opportunityForm.minimumAward} onChange={event=>setOpportunityForm({...opportunityForm,minimumAward:event.target.value})}/></label><label>Maximum award<input type="number" min="0" value={opportunityForm.maximumAward} onChange={event=>setOpportunityForm({...opportunityForm,maximumAward:event.target.value})}/></label></div>
          <div className="form-two"><label>Opening date<input type="date" value={opportunityForm.openingDate} onChange={event=>setOpportunityForm({...opportunityForm,openingDate:event.target.value})}/></label><label>Closing deadline<input type="date" value={opportunityForm.closingDate} onChange={event=>setOpportunityForm({...opportunityForm,closingDate:event.target.value})}/></label></div>
          <label>Eligible jurisdictions / countries<input value={opportunityForm.jurisdictions} onChange={event=>setOpportunityForm({...opportunityForm,jurisdictions:event.target.value})} placeholder="India, Tamil Nadu, Global"/></label>
          <label>Eligible sectors / domains<input value={opportunityForm.sectors} onChange={event=>setOpportunityForm({...opportunityForm,sectors:event.target.value})} placeholder="Manufacturing, AI, clean energy"/></label>
          <div className="form-two"><label>Eligible startup stages<input value={opportunityForm.stages} onChange={event=>setOpportunityForm({...opportunityForm,stages:event.target.value})} placeholder="Idea, prototype, pilot"/></label><label>Eligible entity types<input value={opportunityForm.eligibleEntityTypes} onChange={event=>setOpportunityForm({...opportunityForm,eligibleEntityTypes:event.target.value})}/></label></div>
          <label className="ax-capital-check"><input type="checkbox" checked={opportunityForm.coFundingRequired} onChange={event=>setOpportunityForm({...opportunityForm,coFundingRequired:event.target.checked})}/> Co-funding / matching contribution required</label>
          <label>Co-funding details<input value={opportunityForm.coFundingNotes} onChange={event=>setOpportunityForm({...opportunityForm,coFundingNotes:event.target.value})}/></label>
          <label>Official application page *<input type="url" required value={opportunityForm.applicationUrl} onChange={event=>setOpportunityForm({...opportunityForm,applicationUrl:event.target.value})} placeholder="https://"/></label>
          <label>Evidence locator *<input required value={opportunityForm.evidenceRef} onChange={event=>setOpportunityForm({...opportunityForm,evidenceRef:event.target.value})} placeholder="Official guideline, notification or programme page"/></label>
          <label>Programme notes<textarea rows={2} value={opportunityForm.programmeNotes} onChange={event=>setOpportunityForm({...opportunityForm,programmeNotes:event.target.value})}/></label>
          <div className="ax-capital-row-actions"><button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/>{editingOpportunityId?"Update funding programme":"Save funding programme"}</button>{editingOpportunityId && <button className="secondary-button" type="button" onClick={()=>{setEditingOpportunityId("");setOpportunityForm(emptyOpportunity);}}>Cancel edit</button>}</div>
        </form> : <p className="ax-capital-empty">No funding source has been approved for manual use. Add and review a source in Discovery & Matching first.</p>}
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Programme directory</h2><p>Every entry carries its source, evidence, published status and deadline.</p></div><CalendarClock size={20}/></div>
        <div className="ax-capital-record-list">{opportunities.map(row=><article key={row.id}><div><strong>{String(row.name)}</strong><small>{String(row.providerName||"Provider not stated")} · {label(row.fundingType)} · {label(row.status)}</small><small>{String(row.currency)} {row.minimumAward==null?"":String(row.minimumAward)} – {row.maximumAward==null?"":String(row.maximumAward)} · {dueLabel(row.closingDate)}</small><small>Eligibility: {words(Array.isArray(row.jurisdictions)?row.jurisdictions.join(","):String(row.jurisdictions||"")).join(", ") || "Jurisdiction not stated"} · {words(Array.isArray(row.sectors)?row.sectors.join(","):String(row.sectors||"")).join(", ") || "Sector not stated"}</small><small>Source: {sourceName(String(row.sourceId))} · {label(row.verificationStatus)}</small>{Boolean(row.coFundingRequired) && <small>Co-funding required: {String(row.coFundingNotes||"Details not recorded")}</small>}<small><a href={String(row.applicationUrl)} target="_blank" rel="noreferrer">Open official application page</a></small></div><div className="ax-capital-row-actions">{row.verificationStatus!=="verified" && canReview && !readOnly && <button className="secondary-button" type="button" onClick={()=>reviewOpportunity(row)}>Review evidence</button>}{!readOnly && <><button className="secondary-button" type="button" onClick={()=>editOpportunity(row)}>Edit</button><button className="delete-button" type="button" onClick={()=>remove(row)} aria-label={"Delete funding programme "+String(row.name)}><Trash2 size={15}/></button></>}</div></article>)}{opportunities.length===0 && <p className="ax-capital-empty">No funding programmes recorded yet. No live grants are assumed or fabricated.</p>}</div>
      </section>
    </div>}

    {section==="eligibility" && <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Startup–programme screening</h2><p>Rule-based comparison against recorded criteria. Missing information stays visible.</p></div><BadgeCheck size={20}/></div>
      {fits.length ? <div className="ax-capital-matches">{fits.map(({opportunity,startup,fit})=><article key={opportunity.id+":"+startup.id}><div><strong>{String(startup.name || "Unnamed startup")} → {String(opportunity.name)}</strong><span>{fitLabel(fit.status)}</span></div><b>{fit.status==="potential_fit"?"Review":fit.status==="mismatch"?"Mismatch":"Incomplete"}</b>{fit.reasons.map(reason=><small key={reason}>{reason}</small>)}{fit.conflicts.map(reason=><small className="ax-capital-muted" key={reason}>{reason}</small>)}{fit.missing.map(reason=><small className="ax-capital-muted" key={reason}>Missing: {reason}</small>)}</article>)}</div> : <p className="ax-capital-empty">Add a canonical startup/company and at least one funding programme to screen published eligibility criteria.</p>}
    </section>}

    {section==="applications" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>{editingApplicationId?"Update application tracker":"Track a funding application"}</h2><p>Track work locally; AXIVESTRA does not submit applications or contact funders.</p></div><FileCheck2 size={20}/></div>
        {opportunities.length && startups.length ? <form className="ax-capital-form" onSubmit={saveApplication}>
          <label>Programme *<select required value={applicationForm.opportunityId} onChange={event=>setApplicationForm({...applicationForm,opportunityId:event.target.value})}><option value="">Choose programme</option>{opportunities.map(row=><option key={row.id} value={row.id}>{String(row.name)}</option>)}</select></label>
          <label>Startup / company *<select required value={applicationForm.startupEntityId} onChange={event=>setApplicationForm({...applicationForm,startupEntityId:event.target.value})}><option value="">Choose startup</option>{startups.map(row=><option key={row.id} value={row.id}>{String(row.name)}</option>)}</select></label>
          <div className="form-two"><label>Application status<select value={applicationForm.status} onChange={event=>setApplicationForm({...applicationForm,status:event.target.value})}>{FUNDING_APPLICATION_STATUSES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Requested amount<input type="number" min="0" value={applicationForm.requestedAmount} onChange={event=>setApplicationForm({...applicationForm,requestedAmount:event.target.value})}/></label></div>
          <div className="form-two"><label>Currency<input maxLength={3} value={applicationForm.currency} onChange={event=>setApplicationForm({...applicationForm,currency:event.target.value.toUpperCase()})}/></label><label>Next follow-up date<input type="date" value={applicationForm.followUpDate} onChange={event=>setApplicationForm({...applicationForm,followUpDate:event.target.value})}/></label></div>
          <label>Next action<input value={applicationForm.nextAction} onChange={event=>setApplicationForm({...applicationForm,nextAction:event.target.value})} placeholder="Complete technical annex, request clarification…"/></label>
          <label>Application reference<input value={applicationForm.applicationReference} onChange={event=>setApplicationForm({...applicationForm,applicationReference:event.target.value})}/></label>
          <label>Notes<textarea rows={2} value={applicationForm.notes} onChange={event=>setApplicationForm({...applicationForm,notes:event.target.value})}/></label>
          <div className="ax-capital-row-actions"><button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/>{editingApplicationId?"Save tracker update":"Create application tracker"}</button>{editingApplicationId && <button type="button" className="secondary-button" onClick={()=>{setEditingApplicationId("");setApplicationForm(emptyApplication);}}>Cancel edit</button>}</div>
        </form> : <p className="ax-capital-empty">Create a funding programme and a canonical startup/company before tracking an application.</p>}
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Application pipeline</h2><p>Statuses are entered by the workspace user; no external application status is checked.</p></div><ClipboardList size={20}/></div>
        <div className="ax-capital-record-list">{applications.map(row=><article key={row.id}><div><strong>{startupName(String(row.startupEntityId))} → {opportunityName(String(row.opportunityId))}</strong><small>{label(row.status)} · {row.requestedAmount==null?"Amount not stated":String(row.requestedAmount)+" "+String(row.currency||"")} · Follow-up: {String(row.followUpDate||"Not set")}</small><small>{String(row.nextAction||"No next action recorded")}</small>{Boolean(row.applicationReference) && <small>Reference: {String(row.applicationReference)}</small>}{Boolean(row.notes) && <small>{String(row.notes)}</small>}</div><div className="ax-capital-row-actions">{!readOnly && <><button className="secondary-button" type="button" onClick={()=>editApplication(row)}>Edit</button><button className="delete-button" type="button" onClick={()=>remove(row)} aria-label="Delete funding application"><Trash2 size={15}/></button></>}</div></article>)}{applications.length===0 && <p className="ax-capital-empty">No funding applications tracked yet.</p>}</div>
      </section>
    </div>}
    <p className="ax-capital-footnote">A "potential fit" only means recorded facts overlap entered criteria. It is not a formal eligibility determination. Programme availability, rules, award amounts and deadlines must be reconfirmed with the official provider before applying.</p>
  </section>;
}
// Phase 8 mainline integration: grant discovery remains source-rights gated and manual-only.
