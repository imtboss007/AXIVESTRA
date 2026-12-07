import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Atom, BadgeCheck, Building2, ClipboardCheck, Plus, ShieldCheck, Trash2 } from "lucide-react";
import {
  TECHNOLOGY_DEPLOYMENT_STATES, TECHNOLOGY_IP_STATES, TECHNOLOGY_LINK_TYPES,
  summarizeStartupTechnology, validateStartupProfile, validateTechnologyAssessment,
  validateTechnologyProfile
} from "./lib/startup-technology-intelligence.mjs";

type IntelligenceRecord = Record<string, unknown> & { id: string; kind: string };
type Props = {
  records: IntelligenceRecord[];
  onChange: (records: IntelligenceRecord[]) => void;
  entities: IntelligenceRecord[];
  companyRole?: string;
};
const makeId = () => globalThis.crypto?.randomUUID?.() || "sti-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const label = (value: unknown) => String(value ?? "").split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const safeHref = (value: unknown) => String(value || "").trim().toLowerCase().startsWith("https://") ? String(value).trim() : "";

const emptyStartup = {
  startupEntityId: "", problem: "", solution: "", productOrService: "", industry: "",
  targetCustomers: "", businessModel: "", commercialStage: "idea", operatingGeography: "",
  foundedYear: "", tractionSummary: "", sourceType: "founder_supplied", evidenceRef: "", notes: ""
};
const emptyTechnology = {
  name: "", category: "", domain: "", principle: "", capabilities: "", applications: "",
  limitations: "", technologyReadinessLevel: "1", deploymentState: "planned",
  ipStatus: "not_assessed", patentReferences: "", sourceType: "technical_documentation",
  evidenceRef: "", notes: ""
};
const emptyAssessment = {
  startupEntityId: "", technologyId: "", relationshipType: "develops",
  deploymentState: "in_development", assessmentNotes: "", evidenceRef: ""
};

export default function StartupTechnologyIntelligence({ records, onChange, entities, companyRole }: Props) {
  const [section, setSection] = useState<"startups" | "technologies" | "assessments">("startups");
  const [startupForm, setStartupForm] = useState(emptyStartup);
  const [technologyForm, setTechnologyForm] = useState(emptyTechnology);
  const [assessmentForm, setAssessmentForm] = useState(emptyAssessment);
  const [editingStartupId, setEditingStartupId] = useState("");
  const [editingTechnologyId, setEditingTechnologyId] = useState("");
  const [notice, setNotice] = useState("");
  const readOnly = companyRole === "read_only";
  const canReview = !companyRole || companyRole === "owner" || companyRole === "admin";
  const startupEntities = useMemo(() => entities.filter(row => ["startup", "company"].includes(String(row.entityType || ""))).map(row => ({ id: row.id, entityType: String(row.entityType), name: String(row.name || "Unnamed startup") })), [entities]);
  const startupProfiles = records.filter(row => row.kind === "startup_profile");
  const technologies = records.filter(row => row.kind === "technology_profile");
  const assessments = records.filter(row => row.kind === "technology_assessment");
  const summary = summarizeStartupTechnology(records);
  const startupName = (id: string) => String(startupEntities.find(row => row.id === id)?.name || "Unknown startup");
  const technologyName = (id: string) => String(technologies.find(row => row.id === id)?.name || "Unknown technology");
  const saveStartup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issues = validateStartupProfile(startupForm, startupEntities);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const duplicate = startupProfiles.find(row => row.startupEntityId === startupForm.startupEntityId && row.id !== editingStartupId);
    if (duplicate) { setNotice("This canonical startup already has a dossier. Edit the existing dossier instead of creating a duplicate."); return; }
    const now = new Date().toISOString();
    if (editingStartupId) {
      onChange(records.map(row => row.id === editingStartupId ? { ...row, ...startupForm, foundedYear: startupForm.foundedYear ? Number(startupForm.foundedYear) : null, verificationStatus: "unverified", verifiedAt: null, updatedAt: now } : row));
      setNotice("Startup dossier updated. Its existing evidence and creation date are retained.");
    } else {
      onChange([...records, { id: makeId(), kind: "startup_profile", ...startupForm, foundedYear: startupForm.foundedYear ? Number(startupForm.foundedYear) : null, verificationStatus: "unverified", createdAt: now, updatedAt: now }]);
      setNotice("Startup dossier saved as user/source-attributed information and remains unverified.");
    }
    setStartupForm(emptyStartup); setEditingStartupId("");
  };
  const saveTechnology = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issues = validateTechnologyProfile(technologyForm);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    const payload = { ...technologyForm, technologyReadinessLevel: Number(technologyForm.technologyReadinessLevel) };
    if (editingTechnologyId) {
      onChange(records.map(row => row.id === editingTechnologyId ? { ...row, ...payload, verificationStatus: "unverified", verifiedAt: null, updatedAt: now } : row));
      setNotice("Technology dossier updated and remains in its recorded review state.");
    } else {
      onChange([...records, { id: makeId(), kind: "technology_profile", ...payload, verificationStatus: "unverified", createdAt: now, updatedAt: now }]);
      setNotice("Technology profile saved. TRL is a recorded assessment, not an independent certification.");
    }
    setTechnologyForm(emptyTechnology); setEditingTechnologyId("");
  };
  const saveAssessment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issues = validateTechnologyAssessment(assessmentForm, startupEntities, technologies);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    onChange([...records, { id: makeId(), kind: "technology_assessment", ...assessmentForm, verificationStatus: "unverified", createdAt: now, updatedAt: now }]);
    setAssessmentForm(emptyAssessment);
    setNotice("Startup–technology assessment saved with its evidence locator; the relationship remains unverified.");
  };
  const review = (record: IntelligenceRecord) => {
    if (!canReview || !String(record.evidenceRef || "").trim()) { setNotice("An authorised reviewer and an evidence locator are required before verification."); return; }
    const now = new Date().toISOString();
    onChange(records.map(row => row.id === record.id ? { ...row, verificationStatus: "verified", verifiedAt: now, updatedAt: now } : row));
    setNotice("Marked reviewed against the recorded evidence locator. This is an internal review state, not external certification.");
  };
  const remove = (record: IntelligenceRecord) => {
    if (record.kind === "startup_profile" && assessments.some(row => row.startupEntityId === record.startupEntityId)) { setNotice("This startup dossier is referenced by technology assessments. Remove those assessments first."); return; }
    if (record.kind === "technology_profile" && assessments.some(row => row.technologyId === record.id)) { setNotice("This technology is referenced by startup assessments. Remove those assessments first."); return; }
    onChange(records.filter(row => row.id !== record.id));
    setNotice("Record removed from this workspace collection.");
  };
  const startEditStartup = (record: IntelligenceRecord) => {
    setStartupForm({ ...emptyStartup, ...Object.fromEntries(Object.keys(emptyStartup).map(key => [key, String(record[key] ?? emptyStartup[key as keyof typeof emptyStartup])])) });
    setEditingStartupId(record.id); setSection("startups");
  };
  const startEditTechnology = (record: IntelligenceRecord) => {
    setTechnologyForm({ ...emptyTechnology, ...Object.fromEntries(Object.keys(emptyTechnology).map(key => [key, String(record[key] ?? emptyTechnology[key as keyof typeof emptyTechnology])])) });
    setEditingTechnologyId(record.id); setSection("technologies");
  };
  const cancelStartupEdit = () => { setStartupForm(emptyStartup); setEditingStartupId(""); };
  const cancelTechnologyEdit = () => { setTechnologyForm(emptyTechnology); setEditingTechnologyId(""); };

  return <section className="ax-capital-page" aria-label="Startup and technology intelligence">
    <div className="ax-capital-discovery-note">
      <Atom size={21}/>
      <div><strong>Startup & Technology Intelligence</strong><p>Structured startup dossiers, technology records, TRL assessments and evidence-linked deployment relationships. The system does not infer patents, customers, technical performance or commercial traction.</p></div>
    </div>
    <div className="ax-capital-kpis">
      <article><span><Building2 size={14}/> STARTUP DOSSIERS</span><strong>{summary.startupProfiles}</strong><small>Enriched canonical startup records</small></article>
      <article><span><Atom size={14}/> TECHNOLOGIES</span><strong>{summary.technologies}</strong><small>Technology catalogue entries</small></article>
      <article><span><ClipboardCheck size={14}/> ASSESSMENTS</span><strong>{summary.assessments}</strong><small>Explicit startup–technology links</small></article>
      <article><span><ShieldCheck size={14}/> UNREVIEWED</span><strong>{summary.unreviewed}</strong><small>Not marked reviewed against evidence</small></article>
    </div>
    <nav className="ax-capital-tabs" aria-label="Startup and technology sections">
      {([["startups","Startup Dossiers"],["technologies","Technology Catalogue"],["assessments","Technology Assessments"]] as const).map(([key,title]) =>
        <button key={key} type="button" className={section===key?"active":""} onClick={()=>setSection(key)}>{title}</button>)}
    </nav>
    {notice && <div className="notice"><BadgeCheck size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}

    {section === "startups" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>{editingStartupId ? "Edit startup dossier" : "Enrich a canonical startup"}</h2><p>Start with a startup/company identity already held in Capital Intelligence.</p></div><Building2 size={20}/></div>
        {startupEntities.length ? <form className="ax-capital-form" onSubmit={saveStartup}>
          <label>Startup / company *<select required value={startupForm.startupEntityId} disabled={Boolean(editingStartupId)} onChange={event=>setStartupForm({...startupForm,startupEntityId:event.target.value})}><option value="">Choose an existing startup</option>{startupEntities.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
          <label>Problem being addressed<textarea rows={2} value={startupForm.problem} onChange={event=>setStartupForm({...startupForm,problem:event.target.value})}/></label>
          <label>Solution approach<textarea rows={2} value={startupForm.solution} onChange={event=>setStartupForm({...startupForm,solution:event.target.value})}/></label>
          <label>Product / service<textarea rows={2} value={startupForm.productOrService} onChange={event=>setStartupForm({...startupForm,productOrService:event.target.value})}/></label>
          <div className="form-two"><label>Industry / domain<input value={startupForm.industry} onChange={event=>setStartupForm({...startupForm,industry:event.target.value})}/></label><label>Target customers<input value={startupForm.targetCustomers} onChange={event=>setStartupForm({...startupForm,targetCustomers:event.target.value})}/></label></div>
          <div className="form-two"><label>Business model<input value={startupForm.businessModel} onChange={event=>setStartupForm({...startupForm,businessModel:event.target.value})}/></label><label>Commercial stage<select value={startupForm.commercialStage} onChange={event=>setStartupForm({...startupForm,commercialStage:event.target.value})}>{["idea","research_and_development","prototype","pilot","early_revenue","scaling","mature"].map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label></div>
          <div className="form-two"><label>Operating geography<input value={startupForm.operatingGeography} onChange={event=>setStartupForm({...startupForm,operatingGeography:event.target.value})}/></label><label>Founded year<input type="number" min="1800" max={new Date().getFullYear()} value={startupForm.foundedYear} onChange={event=>setStartupForm({...startupForm,foundedYear:event.target.value})}/></label></div>
          <label>Traction / deployment notes<textarea rows={2} value={startupForm.tractionSummary} onChange={event=>setStartupForm({...startupForm,tractionSummary:event.target.value})} placeholder="Use exact, attributable claims only."/></label>
          <div className="form-two"><label>Source type<select value={startupForm.sourceType} onChange={event=>setStartupForm({...startupForm,sourceType:event.target.value})}>{["founder_supplied","company_website","public_registry","customer_evidence","technical_document","other"].map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Evidence locator *<input required value={startupForm.evidenceRef} onChange={event=>setStartupForm({...startupForm,evidenceRef:event.target.value})} placeholder="HTTPS URL or document/interview reference"/></label></div>
          <label>Internal notes<textarea rows={2} value={startupForm.notes} onChange={event=>setStartupForm({...startupForm,notes:event.target.value})}/></label>
          <div className="ax-capital-row-actions"><button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/>{editingStartupId?"Update startup dossier":"Save startup dossier"}</button>{editingStartupId && <button className="secondary-button" type="button" onClick={cancelStartupEdit}>Cancel edit</button>}</div>
        </form> : <p className="ax-capital-empty">No canonical startup or company entities exist yet. Create one in Investor & Fund Directory first, then return here to enrich it.</p>}
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Startup intelligence records</h2><p>One current dossier per canonical startup identity.</p></div><ShieldCheck size={20}/></div>
        <div className="ax-capital-record-list">{startupProfiles.map(record=><article key={record.id}><div><strong>{startupName(String(record.startupEntityId))}</strong><small>{label(record.commercialStage)} · {String(record.industry||"Industry not stated")} · {label(record.verificationStatus)}</small><small>{String(record.productOrService||record.solution||record.problem||"No product or solution detail recorded")}</small><small>Source type: {label(record.sourceType)} · Evidence: {String(record.evidenceRef)}</small>{safeHref(record.evidenceRef) && <small><a href={safeHref(record.evidenceRef)} target="_blank" rel="noreferrer">Open source evidence</a></small>}{Boolean(record.tractionSummary) && <small>Traction note: {String(record.tractionSummary)}</small>}</div><div className="ax-capital-row-actions">{record.verificationStatus!=="verified" && canReview && !readOnly && <button className="secondary-button" type="button" onClick={()=>review(record)}>Review evidence</button>}{!readOnly && <><button className="secondary-button" type="button" onClick={()=>startEditStartup(record)}>Edit</button><button className="delete-button" type="button" onClick={()=>remove(record)} aria-label={"Delete startup dossier "+startupName(String(record.startupEntityId))}><Trash2 size={15}/></button></>}</div></article>)}{startupProfiles.length===0 && <p className="ax-capital-empty">No enriched startup dossiers yet.</p>}</div>
      </section>
    </div>}

    {section === "technologies" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>{editingTechnologyId?"Edit technology profile":"Add technology profile"}</h2><p>Record the technology and its current evidence-backed maturity level.</p></div><Atom size={20}/></div>
        <form className="ax-capital-form" onSubmit={saveTechnology}>
          <label>Technology / system name *<input required value={technologyForm.name} onChange={event=>setTechnologyForm({...technologyForm,name:event.target.value})}/></label>
          <div className="form-two"><label>Category<input value={technologyForm.category} onChange={event=>setTechnologyForm({...technologyForm,category:event.target.value})} placeholder="Hardware, software, material, process…"/></label><label>Technology domain *<input required value={technologyForm.domain} onChange={event=>setTechnologyForm({...technologyForm,domain:event.target.value})}/></label></div>
          <label>Underlying principle / architecture<textarea rows={2} value={technologyForm.principle} onChange={event=>setTechnologyForm({...technologyForm,principle:event.target.value})}/></label>
          <label>Capabilities<textarea rows={2} value={technologyForm.capabilities} onChange={event=>setTechnologyForm({...technologyForm,capabilities:event.target.value})}/></label>
          <label>Applications<textarea rows={2} value={technologyForm.applications} onChange={event=>setTechnologyForm({...technologyForm,applications:event.target.value})}/></label>
          <label>Known limitations / dependencies<textarea rows={2} value={technologyForm.limitations} onChange={event=>setTechnologyForm({...technologyForm,limitations:event.target.value})}/></label>
          <div className="form-two"><label>Technology Readiness Level (TRL) *<select value={technologyForm.technologyReadinessLevel} onChange={event=>setTechnologyForm({...technologyForm,technologyReadinessLevel:event.target.value})}>{Array.from({length:9},(_,index)=>index+1).map(value=><option key={value} value={value}>TRL {value}</option>)}</select></label><label>Deployment state<select value={technologyForm.deploymentState} onChange={event=>setTechnologyForm({...technologyForm,deploymentState:event.target.value})}>{TECHNOLOGY_DEPLOYMENT_STATES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label></div>
          <div className="form-two"><label>IP / patent status<select value={technologyForm.ipStatus} onChange={event=>setTechnologyForm({...technologyForm,ipStatus:event.target.value})}>{TECHNOLOGY_IP_STATES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Patent / IP references<input value={technologyForm.patentReferences} onChange={event=>setTechnologyForm({...technologyForm,patentReferences:event.target.value})} placeholder="Patent number or document reference"/></label></div>
          <div className="form-two"><label>Source type<select value={technologyForm.sourceType} onChange={event=>setTechnologyForm({...technologyForm,sourceType:event.target.value})}>{["technical_documentation","patent_office","research_publication","company_website","founder_supplied","other"].map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Evidence locator *<input required value={technologyForm.evidenceRef} onChange={event=>setTechnologyForm({...technologyForm,evidenceRef:event.target.value})} placeholder="HTTPS URL or document reference"/></label></div>
          <label>Research / analyst notes<textarea rows={2} value={technologyForm.notes} onChange={event=>setTechnologyForm({...technologyForm,notes:event.target.value})}/></label>
          <div className="ax-capital-row-actions"><button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/>{editingTechnologyId?"Update technology":"Save technology profile"}</button>{editingTechnologyId && <button className="secondary-button" type="button" onClick={cancelTechnologyEdit}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Technology catalogue</h2><p>TRL is stored as the entered assessment; it is not certified by AXIVESTRA.</p></div><Atom size={20}/></div>
        <div className="ax-capital-record-list">{technologies.map(record=><article key={record.id}><div><strong>{String(record.name)}</strong><small>{String(record.domain)} · {String(record.category||"Category not stated")} · TRL {String(record.technologyReadinessLevel)}</small><small>{label(record.deploymentState)} · IP: {label(record.ipStatus)} · {label(record.verificationStatus)}</small>{Boolean(record.applications) && <small>Applications: {String(record.applications)}</small>}{Boolean(record.limitations) && <small>Limitations: {String(record.limitations)}</small>}<small>Evidence: {String(record.evidenceRef)}</small>{safeHref(record.evidenceRef) && <small><a href={safeHref(record.evidenceRef)} target="_blank" rel="noreferrer">Open source evidence</a></small>}{Boolean(record.patentReferences) && <small>IP reference: {String(record.patentReferences)}</small>}</div><div className="ax-capital-row-actions">{record.verificationStatus!=="verified" && canReview && !readOnly && <button className="secondary-button" type="button" onClick={()=>review(record)}>Review evidence</button>}{!readOnly && <><button className="secondary-button" type="button" onClick={()=>startEditTechnology(record)}>Edit</button><button className="delete-button" type="button" onClick={()=>remove(record)} aria-label={"Delete technology "+String(record.name)}><Trash2 size={15}/></button></>}</div></article>)}{technologies.length===0 && <p className="ax-capital-empty">No technology entries yet. Add only information you can attribute to a source.</p>}</div>
      </section>
    </div>}

    {section === "assessments" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Connect a startup to a technology</h2><p>Use an explicit relationship and evidence locator; no automatic entity linking.</p></div><ClipboardCheck size={20}/></div>
        {startupEntities.length && technologies.length ? <form className="ax-capital-form" onSubmit={saveAssessment}>
          <label>Startup / company *<select required value={assessmentForm.startupEntityId} onChange={event=>setAssessmentForm({...assessmentForm,startupEntityId:event.target.value})}><option value="">Choose startup</option>{startupEntities.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
          <label>Technology *<select required value={assessmentForm.technologyId} onChange={event=>setAssessmentForm({...assessmentForm,technologyId:event.target.value})}><option value="">Choose technology</option>{technologies.map(row=><option key={row.id} value={row.id}>{String(row.name)} · TRL {String(row.technologyReadinessLevel)}</option>)}</select></label>
          <div className="form-two"><label>Relationship *<select value={assessmentForm.relationshipType} onChange={event=>setAssessmentForm({...assessmentForm,relationshipType:event.target.value})}>{TECHNOLOGY_LINK_TYPES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label><label>Deployment state<select value={assessmentForm.deploymentState} onChange={event=>setAssessmentForm({...assessmentForm,deploymentState:event.target.value})}>{TECHNOLOGY_DEPLOYMENT_STATES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label></div>
          <label>Assessment notes<textarea rows={3} value={assessmentForm.assessmentNotes} onChange={event=>setAssessmentForm({...assessmentForm,assessmentNotes:event.target.value})}/></label>
          <label>Evidence locator *<input required value={assessmentForm.evidenceRef} onChange={event=>setAssessmentForm({...assessmentForm,evidenceRef:event.target.value})} placeholder="Source URL, contract, technical report or test record"/></label>
          <button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/> Save assessment</button>
        </form> : <p className="ax-capital-empty">Create a canonical startup/company in the Investor & Fund Directory and add at least one technology profile before recording a relationship.</p>}
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Technology assessments</h2><p>Explicit links only. Evidence and reviewer state remain attached to each assessment.</p></div><ClipboardCheck size={20}/></div>
        <div className="ax-capital-record-list">{assessments.map(record=><article key={record.id}><div><strong>{startupName(String(record.startupEntityId))} → {technologyName(String(record.technologyId))}</strong><small>{label(record.relationshipType)} · {label(record.deploymentState)} · {label(record.verificationStatus)}</small><small>{String(record.assessmentNotes||"No assessment notes recorded")}</small><small>Evidence: {String(record.evidenceRef)}</small>{safeHref(record.evidenceRef) && <small><a href={safeHref(record.evidenceRef)} target="_blank" rel="noreferrer">Open source evidence</a></small>}</div><div className="ax-capital-row-actions">{record.verificationStatus!=="verified" && canReview && !readOnly && <button className="secondary-button" type="button" onClick={()=>review(record)}>Review evidence</button>}{!readOnly && <button className="delete-button" type="button" onClick={()=>remove(record)} aria-label="Delete assessment"><Trash2 size={15}/></button>}</div></article>)}{assessments.length===0 && <p className="ax-capital-empty">No startup–technology assessments yet.</p>}</div>
      </section>
    </div>}
    <p className="ax-capital-footnote">Evidence references are retained with each record. "Verified" means an authorised internal reviewer checked the supplied locator; it is not a patent opinion, technical certification, independent TRL audit, customer validation or investment recommendation.</p>
  </section>;
}
// Phase 7 mainline integration: this module remains additive to Capital Intelligence.
