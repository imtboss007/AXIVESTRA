import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BadgeCheck, BookOpenCheck, FileText, ShieldCheck, Target, Users } from "lucide-react";
import {
  FOUNDER_READINESS_SECTIONS, assessFounderReadiness, validateFounderReadinessProfile
} from "./lib/founder-readiness.mjs";
import type { FounderReadinessAssessment } from "./lib/founder-readiness.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
const makeId = () => globalThis.crypto?.randomUUID?.() || "readiness-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const asTextMap = (value: unknown): Record<string, string> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, String(item ?? "")]));
};

export default function FounderReadiness({ records, onChange, entities, companyRole }: Props) {
  const [startupId, setStartupId] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const readOnly = companyRole === "read_only";
  const canReview = !companyRole || companyRole === "owner" || companyRole === "admin";
  const startups = useMemo(() => entities.filter(row => ["startup", "company"].includes(String(row.entityType || ""))), [entities]);
  const profiles = useMemo(() => records.filter(row => row.kind === "founder_readiness_profile"), [records]);
  const selectedStartupId = startups.some(row => row.id === startupId) ? startupId : String(startups[0]?.id || "");
  const selectedProfile = profiles.find(row => row.startupEntityId === selectedStartupId);
  const startupName = (id: string) => String(startups.find(row => row.id === id)?.name || "Unknown startup");
  const assessment: FounderReadinessAssessment = useMemo(
    () => assessFounderReadiness({ answers, evidence }),
    [answers, evidence]
  );

  useEffect(() => {
    setAnswers(asTextMap(selectedProfile?.answers));
    setEvidence(asTextMap(selectedProfile?.evidence));
  }, [selectedStartupId, selectedProfile?.id, selectedProfile?.updatedAt]);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedStartupId) { setNotice("Create a canonical startup or company in Investor & Fund Directory first."); return; }
    const input = { startupEntityId: selectedStartupId, answers, evidence };
    const issues = validateFounderReadinessProfile(input, startups);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    if (selectedProfile) {
      onChange(records.map(row => row.id === selectedProfile.id
        ? { ...row, ...input, reviewStatus: "founder_updated", reviewedAt: null, updatedAt: now }
        : row));
      setNotice("Founder readiness profile updated. Any earlier reviewer check has been reset.");
    } else {
      onChange([...records, { id: makeId(), kind: "founder_readiness_profile", ...input, reviewStatus: "not_reviewed", reviewedAt: null, createdAt: now, updatedAt: now }]);
      setNotice("Founder readiness profile saved in Capital Intelligence. No investor contact or data sharing occurred.");
    }
  };

  const recordHumanReview = () => {
    if (!selectedProfile || assessment.status !== "ready_for_human_review" || !canReview || readOnly) return;
    const now = new Date().toISOString();
    onChange(records.map(row => row.id === selectedProfile.id ? { ...row, reviewStatus: "reviewed", reviewedAt: now, updatedAt: now } : row));
    setNotice("Human readiness review recorded. This is an internal checklist review, not an investment, legal or financial certification.");
  };

  return <section className="ax-capital-page" aria-label="Founder fundraising readiness">
    <div className="ax-capital-discovery-note">
      <Target size={21}/>
      <div><strong>Founder Fundraising Readiness</strong><p>Prepare the company profile, customer proof, financial plan, fundraising ask and diligence index before investor conversations. This is a founder-preparation checklist, not an investor rating, valuation, legal certification or funding guarantee.</p></div>
    </div>

    {notice && <div className="notice"><BadgeCheck size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}

    <div className="ax-capital-kpis">
      <article><span><BookOpenCheck size={14}/> READINESS SECTIONS</span><strong>{assessment.completedSections}/{assessment.totalSections}</strong><small>Complete including required evidence references</small></article>
      <article><span><FileText size={14}/> CONTENT COVERAGE</span><strong>{assessment.completenessPercent}%</strong><small>{assessment.completedFields} of {assessment.totalFields} fields populated</small></article>
      <article><span><ShieldCheck size={14}/> EVIDENCE COVERAGE</span><strong>{assessment.evidenceCoveragePercent}%</strong><small>{assessment.evidenceProvided} of {assessment.evidenceRequired} required evidence locators</small></article>
      <article><span><Users size={14}/> FOUNDERS / STARTUPS</span><strong>{profiles.length}</strong><small>Saved readiness profiles</small></article>
    </div>

    <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Company readiness workspace</h2><p>Choose a canonical company record. Drafts can be saved with gaps and completed later.</p></div><FileText size={20}/></div>
      {startups.length ? <>
        <label className="ax-capital-form">Startup / company<select value={selectedStartupId} onChange={event=>setStartupId(event.target.value)}>{startups.map(row=><option key={row.id} value={row.id}>{String(row.name || "Unnamed startup")}</option>)}</select></label>
        <div className="ax-capital-row-actions">
          <span className="ax-capital-tag">Status: {assessment.status === "ready_for_human_review" ? "Ready for human review" : assessment.status === "in_progress" ? "In progress" : "Not started"}</span>
          {selectedProfile?.reviewStatus === "reviewed" && <span className="ax-capital-tag">Internal review recorded</span>}
          {assessment.missingCount > 0 && <span className="ax-capital-tag">{assessment.missingCount} outstanding items</span>}
        </div>
        <form className="ax-capital-form" onSubmit={save}>
          <div className="ax-capital-grid">
            {FOUNDER_READINESS_SECTIONS.map(section => {
              const result = assessment.sections.find(item => item.id === section.id);
              return <section className="data-panel ax-capital-panel" key={section.id}>
                <div className="section-heading">
                  <div><h2>{section.title}</h2><p>{section.description}</p></div>
                  <span className="ax-capital-tag">{result?.complete ? "Complete" : (result?.completedFields || 0) + "/" + section.fields.length + " fields"}</span>
                </div>
                {section.fields.map(field => <label key={field.key}>{field.label}<textarea rows={2} maxLength={6000} value={answers[field.key] || ""} onChange={event=>setAnswers(current=>({...current,[field.key]:event.target.value}))} placeholder={field.placeholder}/></label>)}
                <label>Evidence locator {section.evidenceRequired ? "*" : "(optional)"}<input maxLength={2000} value={evidence[section.id] || ""} onChange={event=>setEvidence(current=>({...current,[section.id]:event.target.value}))} placeholder="Document title, approved source URL or internal file/reference ID"/></label>
                {result && !result.complete && <small className="ax-capital-muted">Outstanding: {[...result.missingFields, ...(result.evidenceMissing ? ["Evidence locator"] : [])].join(" · ")}</small>}
              </section>;
            })}
          </div>
          <div className="ax-capital-row-actions">
            <button className="primary-button" type="submit" disabled={readOnly}>Save founder readiness</button>
            {selectedProfile && canReview && <button className="secondary-button" type="button" onClick={recordHumanReview} disabled={readOnly || assessment.status !== "ready_for_human_review"}>Record human review</button>}
          </div>
          <p className="ax-capital-footnote">Evidence locators identify supporting material; they do not upload files or establish that a claim is true. Do not enter passwords, bank credentials, private keys or other access secrets.</p>
        </form>
      </> : <p className="ax-capital-empty">No canonical startup or company exists yet. Add the entity in Investor & Fund Directory, then return here to create its readiness profile.</p>}
    </section>

    <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Saved founder readiness profiles</h2><p>One profile per canonical startup identity. Records stay inside the existing Capital Intelligence collection.</p></div><BadgeCheck size={20}/></div>
      <div className="ax-capital-record-list">
        {profiles.map(profile => {
          const saved = assessFounderReadiness({ answers: asTextMap(profile.answers), evidence: asTextMap(profile.evidence) });
          return <article key={profile.id}>
            <div><strong>{startupName(String(profile.startupEntityId))}</strong>
              <small>{saved.status === "ready_for_human_review" ? "Ready for human review" : saved.status === "in_progress" ? "In progress" : "Not started"} · {saved.completenessPercent}% content · {saved.evidenceCoveragePercent}% evidence</small>
              <small>Internal review: {String(profile.reviewStatus || "not reviewed")}{profile.reviewedAt ? " · " + String(profile.reviewedAt) : ""}</small>
            </div>
            <div className="ax-capital-row-actions"><button type="button" className="secondary-button" onClick={()=>{setStartupId(String(profile.startupEntityId));setNotice("Selected saved founder readiness profile.");}}>Open profile</button></div>
          </article>;
        })}
        {profiles.length === 0 && <p className="ax-capital-empty">No founder readiness profiles saved yet.</p>}
      </div>
    </section>
  </section>;
}
