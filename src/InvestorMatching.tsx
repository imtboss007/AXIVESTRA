import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BadgeCheck, ClipboardCheck, Filter, Network, Plus, ShieldAlert, ShieldCheck, SlidersHorizontal, Target } from "lucide-react";
import { rankInvestorMatches, validateInvestorMatchProfile, validateMatchDecision } from "./lib/investor-matching.mjs";
import type { InvestorMatchFactor, InvestorMatchResult } from "./lib/investor-matching.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; companyRole?: string };
const makeId = () => globalThis.crypto?.randomUUID?.() || "match-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const label = (value: unknown) => String(value ?? "").split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const emptyProfile = { technologyFocus: "", excludedSectors: "", restrictedGeographies: "", notes: "" };

export default function InvestorMatching({ records, onChange, companyRole }: Props) {
  const [section, setSection] = useState<"ranked" | "criteria" | "decisions">("ranked");
  const [startupId, setStartupId] = useState("");
  const [profileInvestorId, setProfileInvestorId] = useState("");
  const [profileForm, setProfileForm] = useState(emptyProfile);
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const readOnly = companyRole === "read_only";
  const entities = useMemo(() => records.filter(row => row.kind === "entity"), [records]);
  const startups = entities.filter(row => ["startup", "company"].includes(String(row.entityType)));
  const investors = entities.filter(row => ["investor", "fund"].includes(String(row.entityType)));
  const investorProfiles = records.filter(row => row.kind === "investor_match_profile");
  const decisions = records.filter(row => row.kind === "match_decision");
  const selectedStartupId = startups.some(row => row.id === startupId) ? startupId : String(startups[0]?.id || "");
  const matches = useMemo(() => selectedStartupId ? rankInvestorMatches(records, selectedStartupId) : [], [records, selectedStartupId]);
  const shortlistCount = decisions.filter(row => row.status === "shortlisted").length;
  const excludedCount = matches.filter(row => row.status === "excluded").length;
  const lowConfidenceCount = matches.filter(row => row.confidence === "low").length;

  const selectProfileInvestor = (id: string) => {
    setProfileInvestorId(id);
    const profile = investorProfiles.find(row => row.investorId === id);
    setProfileForm({
      technologyFocus: String(profile?.technologyFocus || ""),
      excludedSectors: String(profile?.excludedSectors || ""),
      restrictedGeographies: String(profile?.restrictedGeographies || ""),
      notes: String(profile?.notes || "")
    });
  };
  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issues = validateInvestorMatchProfile({ investorId: profileInvestorId, ...profileForm }, investors);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const existing = investorProfiles.find(row => row.investorId === profileInvestorId);
    const now = new Date().toISOString();
    if (existing) {
      onChange(records.map(row => row.id === existing.id ? { ...row, ...profileForm, updatedAt: now } : row));
      setNotice("Advanced matching criteria updated. The investor's original directory mandate is unchanged.");
    } else {
      onChange([...records, { id: makeId(), kind: "investor_match_profile", investorId: profileInvestorId, ...profileForm, createdAt: now, updatedAt: now }]);
      setNotice("Advanced matching profile saved separately from the canonical investor record.");
    }
  };
  const saveDecision = (match: InvestorMatchResult, status: string) => {
    const input = {
      investorId: match.investorId, startupId: match.startupId, status,
      score: match.score, coveragePercent: match.coveragePercent, confidence: match.confidence,
      notes: decisionNotes[match.investorId] || ""
    };
    const issues = validateMatchDecision(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const existing = decisions.find(row => row.investorId === match.investorId && row.startupId === match.startupId);
    const now = new Date().toISOString();
    const snapshot = { ...input, algorithmVersion: "phase-9.1", factorSnapshot: match.factors, exclusionsAtDecision: match.exclusions };
    if (existing) {
      onChange(records.map(row => row.id === existing.id ? { ...row, ...snapshot, updatedAt: now } : row));
      setNotice("Match decision updated. The previous decision record identity is retained.");
    } else {
      onChange([...records, { id: makeId(), kind: "match_decision", ...snapshot, createdAt: now, updatedAt: now }]);
      setNotice("Match decision saved. AXIVESTRA has not contacted the investor or shared startup data.");
    }
  };
  const removeDecision = (record: RecordItem) => {
    if (readOnly) return;
    onChange(records.filter(row => row.id !== record.id));
    setNotice("Match decision removed from this workspace.");
  };
  const fitStatus = (status: string) => status === "excluded" ? "Excluded by investor restriction" : status === "needs_review" ? "Insufficient matching data" : "Ranked comparison";
  const decisionFor = (investorId: string) => decisions.find(row => row.investorId === investorId && row.startupId === selectedStartupId);

  return <section className="ax-capital-page" aria-label="Advanced investor matching">
    <div className="ax-capital-discovery-note">
      <Target size={21}/>
      <div><strong>Advanced Investor Matching</strong><p>Rank investor/startup fit against saved mandates, show which evidence supports each dimension, and record human decisions. Scores are deterministic comparisons, not predictions of investment, return or investor interest.</p></div>
    </div>
    <div className="ax-capital-kpis">
      <article><span><Network size={14}/> INVESTORS COMPARED</span><strong>{matches.length}</strong><small>For the selected startup</small></article>
      <article><span><ClipboardCheck size={14}/> SHORTLISTED</span><strong>{shortlistCount}</strong><small>Saved human decisions</small></article>
      <article><span><ShieldAlert size={14}/> RESTRICTION GATES</span><strong>{excludedCount}</strong><small>Excluded by explicit criteria</small></article>
      <article><span><ShieldCheck size={14}/> LOW CONFIDENCE</span><strong>{lowConfidenceCount}</strong><small>Insufficient comparable data coverage</small></article>
    </div>
    <nav className="ax-capital-tabs" aria-label="Investor matching sections">
      {([["ranked","Ranked Matches"],["criteria","Investor Criteria"],["decisions","Match Decisions"]] as const).map(([key,title])=><button key={key} type="button" className={section===key?"active":""} onClick={()=>setSection(key)}>{title}</button>)}
    </nav>
    {notice && <div className="notice"><BadgeCheck size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}

    {section==="ranked" && <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Rank investors against a startup</h2><p>Select a canonical startup/company already held in Capital Intelligence.</p></div><Filter size={20}/></div>
      {startups.length && investors.length ? <>
        <label className="ax-capital-form">Startup / company<select value={selectedStartupId} onChange={event=>setStartupId(event.target.value)}>{startups.map(row=><option key={row.id} value={row.id}>{String(row.name)}</option>)}</select></label>
        <div className="ax-capital-record-list">
          {matches.map((match,index)=>{
            const prior = decisionFor(match.investorId);
            return <article key={match.investorId+":"+match.startupId}>
              <div>
                <strong>{index+1}. {match.investorName}</strong>
                <small>{fitStatus(match.status)} · {match.confidence.toUpperCase()} confidence · {match.coveragePercent}% data coverage</small>
                <div className="ax-capital-row-actions"><span className="ax-capital-tag">{match.score===null?"No score":match.score+"/100"}</span>{prior && <span className="ax-capital-tag">Decision: {label(prior.status)}</span>}</div>
                <div className="ax-capital-kpis">
                  {match.factors.map((factor: InvestorMatchFactor)=><article key={factor.reason}><span>{label(factor.status)} · {factor.weight} weight</span><strong>{factor.points}/{factor.weight}</strong><small>{factor.reason}</small></article>)}
                </div>
                {match.exclusions.map((reason: string)=><small className="ax-capital-muted" key={reason}>{reason}</small>)}
                {match.missing.length>0 && <small className="ax-capital-muted">Missing: {match.missing.join(", ")}</small>}
                <label>Decision note<textarea rows={2} value={decisionNotes[match.investorId] ?? String(prior?.notes || "")} onChange={event=>setDecisionNotes(current=>({...current,[match.investorId]:event.target.value}))} placeholder="Record why this investor should be shortlisted, revisited or declined."/></label>
                {!readOnly && match.status!=="excluded" && <div className="ax-capital-row-actions">
                  <button type="button" className="primary-button" onClick={()=>saveDecision(match,"shortlisted")}>Shortlist</button>
                  <button type="button" className="secondary-button" onClick={()=>saveDecision(match,"revisit")}>Revisit</button>
                  <button type="button" className="secondary-button" onClick={()=>saveDecision(match,"not_a_fit")}>Not a fit</button>
                </div>}
              </div>
            </article>;
          })}
        </div>
      </> : <p className="ax-capital-empty">Create at least one canonical startup/company and one investor/fund profile in Investor & Fund Directory to compare fit.</p>}
      <p className="ax-capital-footnote">Weights: sector 25, stage 20, geography 15, ticket 20, technology 10 and evidence coverage 10. Missing dimensions are omitted from the score denominator and shown separately; confidence is based on comparable data coverage. Currency mismatches are not converted. Explicit excluded sectors or restricted geographies block a match.</p>
    </section>}

    {section==="criteria" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Advanced investor matching profile</h2><p>These are add-on screening preferences. They do not overwrite the original investor mandate.</p></div><SlidersHorizontal size={20}/></div>
        {investors.length ? <form className="ax-capital-form" onSubmit={saveProfile}>
          <label>Investor / fund *<select required value={profileInvestorId} onChange={event=>selectProfileInvestor(event.target.value)}><option value="">Choose investor</option>{investors.map(row=><option key={row.id} value={row.id}>{String(row.name)}</option>)}</select></label>
          <label>Technology focus<input value={profileForm.technologyFocus} onChange={event=>setProfileForm({...profileForm,technologyFocus:event.target.value})} placeholder="Industrial AI, robotics, machine vision"/></label>
          <label>Excluded sectors<textarea rows={2} value={profileForm.excludedSectors} onChange={event=>setProfileForm({...profileForm,excludedSectors:event.target.value})} placeholder="Sectors explicitly outside the mandate"/></label>
          <label>Restricted geographies<textarea rows={2} value={profileForm.restrictedGeographies} onChange={event=>setProfileForm({...profileForm,restrictedGeographies:event.target.value})} placeholder="Countries or regions explicitly outside the mandate"/></label>
          <label>Internal rationale / evidence notes<textarea rows={3} value={profileForm.notes} onChange={event=>setProfileForm({...profileForm,notes:event.target.value})}/></label>
          <button className="primary-button" type="submit" disabled={readOnly || !profileInvestorId}><Plus size={15}/> Save advanced matching profile</button>
        </form> : <p className="ax-capital-empty">No canonical investor or fund profiles exist yet.</p>}
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Saved matching criteria</h2><p>Explicit exclusions are applied as hard gates during ranking.</p></div><ShieldAlert size={20}/></div>
        <div className="ax-capital-record-list">{investorProfiles.map(profile=><article key={profile.id}><div><strong>{String(investors.find(row=>row.id===profile.investorId)?.name || "Unknown investor")}</strong><small>Technology focus: {String(profile.technologyFocus || "Not set")}</small><small>Excluded sectors: {String(profile.excludedSectors || "None recorded")}</small><small>Restricted geographies: {String(profile.restrictedGeographies || "None recorded")}</small><small>{String(profile.notes || "")}</small></div></article>)}{investorProfiles.length===0 && <p className="ax-capital-empty">No advanced matching profiles recorded.</p>}</div>
      </section>
    </div>}

    {section==="decisions" && <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Investor matching decisions</h2><p>Human decisions are stored with the score and factor snapshot at the time of decision.</p></div><ClipboardCheck size={20}/></div>
      <div className="ax-capital-record-list">{decisions.map(row=><article key={row.id}><div><strong>{String(investors.find(item=>item.id===row.investorId)?.name || "Unknown investor")} → {String(startups.find(item=>item.id===row.startupId)?.name || "Unknown startup")}</strong><small>{label(row.status)} · Score at decision: {row.score==null?"Not scored":String(row.score)+"/100"} · {String(row.coveragePercent||0)}% coverage</small><small>{String(row.notes || "No decision note recorded.")}</small><small>Algorithm: {String(row.algorithmVersion || "Unknown")} · Updated: {String(row.updatedAt || row.createdAt || "")}</small></div>{!readOnly && <button type="button" className="delete-button" onClick={()=>removeDecision(row)} aria-label="Delete match decision">×</button>}</article>)}{decisions.length===0 && <p className="ax-capital-empty">No investor matching decisions saved yet. Shortlist, revisit or mark a match as not a fit from Ranked Matches.</p>}</div>
    </section>}
    <p className="ax-capital-footnote">No investor is contacted, no startup information is disclosed, and no funding outcome is predicted. Scores compare stored fields only; they are not an investment recommendation, due-diligence conclusion, or confirmation that an investor is active or accepting pitches.</p>
  </section>;
}
