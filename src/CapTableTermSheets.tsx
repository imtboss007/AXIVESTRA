import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BadgeCheck, Calculator, FileText, PieChart, Plus, ShieldCheck } from "lucide-react";
import {
  CAP_TABLE_HOLDER_TYPES, CAP_TABLE_SECURITY_TYPES, CAP_TABLE_HOLDING_STATUSES,
  TERM_SHEET_ANTI_DILUTION_TYPES, TERM_SHEET_INSTRUMENT_TYPES, TERM_SHEET_PARTICIPATION_TYPES, TERM_SHEET_STATUSES,
  calculateCapTableRound, nextTermSheetRevision, summarizeCapTable, summarizeTermSheets,
  validateCapTableHolding, validateCapTableRound, validateCapTableSnapshot, validateTermSheet
} from "./lib/cap-table-term-sheets.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
type SnapshotForm = { asOfDate: string; currency: string; notes: string; evidenceRef: string };
type HoldingForm = {
  holderName: string; holderEntityId: string; holderType: string; securityType: string; shareClass: string;
  shareCount: string; issueDate: string; pricePerShare: string; status: string; evidenceRef: string; notes: string;
};
type RoundForm = { newInvestorName: string; preMoneyValuation: string; investmentAmount: string; currency: string };
type TermForm = {
  investorEntityId: string; title: string; instrumentType: string; status: string; roundStage: string; currency: string;
  investmentAmount: string; preMoneyValuation: string; valuationCap: string; discountPercent: string;
  interestRatePercent: string; maturityMonths: string; liquidationPreferenceMultiple: string; participation: string;
  antiDilution: string; esopPoolPercent: string; founderVestingMonths: string; cliffMonths: string;
  expiryDate: string; protectiveProvisions: string; evidenceRef: string; notes: string;
};
const today = () => new Date().toISOString().slice(0, 10);
const makeId = () => globalThis.crypto?.randomUUID?.() || "cap-table-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const clean = (value: unknown) => String(value ?? "").trim();
const label = (value: unknown) => clean(value).split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const amount = (value: unknown, currency: unknown) => {
  if (value === null || value === undefined || clean(value) === "") return "—";
  const numeric = Number(value);
  const code = clean(currency || "INR").toUpperCase();
  if (!Number.isFinite(numeric)) return "—";
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: code, maximumFractionDigits: 2 }).format(numeric); }
  catch { return numeric.toLocaleString("en-IN") + " " + code; }
};
const emptySnapshot = (): SnapshotForm => ({ asOfDate: today(), currency: "INR", notes: "", evidenceRef: "" });
const emptyHolding = (): HoldingForm => ({
  holderName: "", holderEntityId: "", holderType: "founder", securityType: "common", shareClass: "Ordinary",
  shareCount: "", issueDate: "", pricePerShare: "", status: "active", evidenceRef: "", notes: ""
});
const emptyRound = (): RoundForm => ({ newInvestorName: "", preMoneyValuation: "", investmentAmount: "", currency: "INR" });
const emptyTerm = (): TermForm => ({
  investorEntityId: "", title: "", instrumentType: "priced_equity", status: "draft", roundStage: "Seed", currency: "INR",
  investmentAmount: "", preMoneyValuation: "", valuationCap: "", discountPercent: "", interestRatePercent: "",
  maturityMonths: "", liquidationPreferenceMultiple: "1", participation: "non_participating",
  antiDilution: "broad_based_weighted_average", esopPoolPercent: "", founderVestingMonths: "48",
  cliffMonths: "12", expiryDate: "", protectiveProvisions: "", evidenceRef: "", notes: ""
});
const termFields: Array<[keyof TermForm, string]> = [
  ["investmentAmount", "Investment amount"], ["preMoneyValuation", "Pre-money valuation"],
  ["valuationCap", "Valuation cap"], ["discountPercent", "Discount %"], ["interestRatePercent", "Interest rate %"],
  ["maturityMonths", "Maturity months"], ["liquidationPreferenceMultiple", "Liquidation preference multiple"],
  ["esopPoolPercent", "ESOP pool %"], ["founderVestingMonths", "Founder vesting months"], ["cliffMonths", "Cliff months"]
];
const numericOrNull = (value: string) => clean(value) === "" ? null : Number(value);

export default function CapTableTermSheets({ records, onChange, entities, companyRole }: Props) {
  const [section, setSection] = useState<"capTable" | "round" | "termSheets">("capTable");
  const [companyId, setCompanyId] = useState("");
  const [snapshotId, setSnapshotId] = useState("");
  const [snapshotForm, setSnapshotForm] = useState<SnapshotForm>(emptySnapshot);
  const [holdingForm, setHoldingForm] = useState<HoldingForm>(emptyHolding);
  const [roundForm, setRoundForm] = useState<RoundForm>(emptyRound);
  const [termForm, setTermForm] = useState<TermForm>(emptyTerm);
  const [notice, setNotice] = useState("");
  const readOnly = companyRole === "read_only";
  const canReview = !companyRole || companyRole === "owner" || companyRole === "admin";
  const companies = useMemo(() => entities.filter(row => ["startup", "company"].includes(clean(row.entityType))), [entities]);
  const investors = useMemo(() => entities.filter(row => ["investor", "fund"].includes(clean(row.entityType))), [entities]);
  const selectedCompanyId = companies.some(row => row.id === companyId) ? companyId : clean(companies[0]?.id);
  const selectedCompanyName = clean(companies.find(row => row.id === selectedCompanyId)?.name || "Selected company");
  const snapshots = useMemo(() => records.filter(row => row.kind === "cap_table_snapshot" && row.companyEntityId === selectedCompanyId)
    .sort((a, b) => clean(b.asOfDate).localeCompare(clean(a.asOfDate))), [records, selectedCompanyId]);
  const selectedSnapshotId = snapshots.some(row => row.id === snapshotId) ? snapshotId : clean(snapshots[0]?.id);
  const summary = summarizeCapTable(records, selectedSnapshotId);
  const terms = summarizeTermSheets(records, selectedCompanyId);
  const selectedSnapshot = snapshots.find(row => row.id === selectedSnapshotId);
  const roundResult = selectedSnapshot && roundForm.preMoneyValuation && roundForm.investmentAmount
    ? calculateCapTableRound({ snapshotId: selectedSnapshotId, ...roundForm, preMoneyValuation: Number(roundForm.preMoneyValuation), investmentAmount: Number(roundForm.investmentAmount) }, records)
    : { issues: [], result: null };

  const createSnapshot = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { ...snapshotForm, companyEntityId: selectedCompanyId, currency: snapshotForm.currency.toUpperCase() };
    const issues = validateCapTableSnapshot(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    const record = { id: makeId(), kind: "cap_table_snapshot", ...input, reviewStatus: "not_reviewed", createdAt: now, updatedAt: now };
    onChange([...records, record]);
    setSnapshotId(record.id);
    setHoldingForm(emptyHolding());
    setSnapshotForm(emptySnapshot());
    setNotice("Cap table snapshot created. Add the active and reserved share lines to complete the ownership schedule.");
  };

  const createHolding = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = {
      ...holdingForm, snapshotId: selectedSnapshotId, companyEntityId: selectedCompanyId,
      shareCount: Number(holdingForm.shareCount), pricePerShare: numericOrNull(holdingForm.pricePerShare)
    };
    const issues = validateCapTableHolding(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    onChange([...records, { id: makeId(), kind: "cap_table_holding", ...input, createdAt: now, updatedAt: now }]);
    setHoldingForm(emptyHolding());
    setNotice("Shareholding line added to the selected cap table snapshot.");
  };

  const saveRound = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { ...roundForm, snapshotId: selectedSnapshotId, preMoneyValuation: Number(roundForm.preMoneyValuation), investmentAmount: Number(roundForm.investmentAmount), currency: roundForm.currency.toUpperCase() };
    const issues = validateCapTableRound(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const calculated = calculateCapTableRound(input, records);
    if (!calculated.result) { setNotice(calculated.issues.join(" ")); return; }
    const now = new Date().toISOString();
    onChange([...records, { id: makeId(), kind: "cap_table_round_scenario", ...input, result: calculated.result, scenarioStatus: "illustrative_only", createdAt: now, updatedAt: now }]);
    setNotice("Illustrative priced-equity scenario saved. It is not an offer, valuation opinion or issuance instruction.");
  };

  const saveTermSheet = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input: Record<string, unknown> = { ...termForm, companyEntityId: selectedCompanyId };
    for (const field of ["investmentAmount", "preMoneyValuation", "valuationCap", "discountPercent", "interestRatePercent", "maturityMonths", "liquidationPreferenceMultiple", "esopPoolPercent", "founderVestingMonths", "cliffMonths"]) {
      input[field] = numericOrNull(String(input[field] ?? ""));
    }
    input.currency = termForm.currency.toUpperCase();
    const issues = validateTermSheet(input, entities);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    if (["accepted", "rejected", "expired"].includes(termForm.status) && !canReview) {
      setNotice("Only an owner or admin can record an accepted, rejected or expired review status."); return;
    }
    const revision = nextTermSheetRevision(records, input);
    const previous = terms.find(row => clean(row.title).toLowerCase() === termForm.title.trim().toLowerCase()
      && clean(row.investorEntityId) === clean(termForm.investorEntityId));
    const now = new Date().toISOString();
    onChange([...records, {
      id: makeId(), kind: "term_sheet", ...input, revision,
      supersedesTermSheetId: previous?.id || null, status: termForm.status,
      createdAt: now, updatedAt: now
    }]);
    setNotice("Term-sheet record saved as revision " + revision + ". Previous revisions remain unchanged; no legal document or signature was generated.");
    setTermForm(emptyTerm());
  };

  const changeHoldingStatus = (row: RecordItem, status: string) => {
    if (!CAP_TABLE_HOLDING_STATUSES.includes(status)) return;
    if (status === "cancelled" && !canReview) { setNotice("Only an owner or admin can cancel a cap-table holding."); return; }
    const now = new Date().toISOString();
    onChange(records.map(item => item.id === row.id ? { ...item, status, updatedAt: now } : item));
    setNotice("Holding status updated. Earlier snapshot data remains available in the record history.");
  };

  if (!companies.length) return <section className="ax-capital-panel"><div className="section-heading"><div><h2>Cap Table & Term-Sheet Tools</h2><p>Create a canonical startup or company first</p></div><ShieldCheck size={20}/></div><p className="ax-capital-empty">Create a startup or company in Investor & Fund Directory before creating cap tables or term-sheet records.</p></section>;

  return <section className="ax-capital-panel" aria-label="Cap table and term-sheet tools">
    <div className="section-heading"><div><h2>Cap Table & Term-Sheet Tools</h2><p>Ownership snapshots, illustrative priced-equity modelling and versioned term records for {selectedCompanyName}</p></div><ShieldCheck size={20}/></div>
    <div className="ax-capital-form">
      <label>Startup / company *
        <select value={selectedCompanyId} onChange={event => { setCompanyId(event.target.value); setSnapshotId(""); setNotice(""); }}>
          {companies.map(row => <option key={row.id} value={row.id}>{clean(row.name)}</option>)}
        </select>
      </label>
    </div>
    <nav className="ax-capital-tabs" aria-label="Cap table and term-sheet sections">
      <button type="button" className={section === "capTable" ? "active" : ""} onClick={() => setSection("capTable")}>Cap Table</button>
      <button type="button" className={section === "round" ? "active" : ""} onClick={() => setSection("round")}>Round Scenario</button>
      <button type="button" className={section === "termSheets" ? "active" : ""} onClick={() => setSection("termSheets")}>Term Sheets</button>
    </nav>
    {notice && <div className="notice"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">×</button></div>}

    {section === "capTable" && <>
      <form className="ax-capital-form" onSubmit={createSnapshot}>
        <h3>Create a dated cap table snapshot</h3>
        <div className="form-two">
          <label>As-of date *<input required type="date" value={snapshotForm.asOfDate} onChange={event => setSnapshotForm({ ...snapshotForm, asOfDate: event.target.value })}/></label>
          <label>Currency *<input required maxLength={3} value={snapshotForm.currency} onChange={event => setSnapshotForm({ ...snapshotForm, currency: event.target.value.toUpperCase() })}/></label>
        </div>
        <label>Snapshot evidence locator<input value={snapshotForm.evidenceRef} onChange={event => setSnapshotForm({ ...snapshotForm, evidenceRef: event.target.value })} placeholder="Share register / board-approved cap table URL or document ID"/></label>
        <label>Notes<textarea rows={2} value={snapshotForm.notes} onChange={event => setSnapshotForm({ ...snapshotForm, notes: event.target.value })}/></label>
        <button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/> Create cap table snapshot</button>
      </form>
      <div className="ax-capital-form">
        <label>Selected snapshot *
          <select value={selectedSnapshotId} onChange={event => setSnapshotId(event.target.value)}>
            {snapshots.map(row => <option key={row.id} value={row.id}>{clean(row.asOfDate)} · {clean(row.currency)}</option>)}
          </select>
        </label>
      </div>
      {selectedSnapshot ? <>
        <div className="ax-capital-kpis">
          <article><span><PieChart size={15}/> FULLY DILUTED SHARES</span><strong>{summary.totalFullyDilutedShares.toLocaleString("en-IN")}</strong><small>Active share lines in this snapshot</small></article>
          <article><span>HOLDER COUNT</span><strong>{summary.holders.length}</strong><small>Grouped by canonical holder or entered name</small></article>
          <article><span>SHARE LINES</span><strong>{summary.holdingCount}</strong><small>Cancelled lines are excluded</small></article>
          <article><span>AS OF</span><strong>{clean(selectedSnapshot.asOfDate)}</strong><small>{clean(selectedSnapshot.currency)}</small></article>
        </div>
        <form className="ax-capital-form" onSubmit={createHolding}>
          <h3>Add a shareholding line</h3>
          <div className="form-two">
            <label>Holder name *<input required value={holdingForm.holderName} onChange={event => setHoldingForm({ ...holdingForm, holderName: event.target.value })}/></label>
            <label>Canonical holder (optional)<select value={holdingForm.holderEntityId} onChange={event => setHoldingForm({ ...holdingForm, holderEntityId: event.target.value })}><option value="">Manual name only</option>{entities.map(row => <option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select></label>
          </div>
          <div className="form-two">
            <label>Holder type *<select value={holdingForm.holderType} onChange={event => setHoldingForm({ ...holdingForm, holderType: event.target.value })}>{CAP_TABLE_HOLDER_TYPES.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
            <label>Security type *<select value={holdingForm.securityType} onChange={event => setHoldingForm({ ...holdingForm, securityType: event.target.value })}>{CAP_TABLE_SECURITY_TYPES.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
          </div>
          <div className="form-two">
            <label>Share class<input value={holdingForm.shareClass} onChange={event => setHoldingForm({ ...holdingForm, shareClass: event.target.value })} placeholder="Ordinary / Series A"/></label>
            <label>Share count *<input required type="number" min="1" step="1" value={holdingForm.shareCount} onChange={event => setHoldingForm({ ...holdingForm, shareCount: event.target.value })}/></label>
          </div>
          <div className="form-two">
            <label>Issue date<input type="date" value={holdingForm.issueDate} onChange={event => setHoldingForm({ ...holdingForm, issueDate: event.target.value })}/></label>
            <label>Issue price per share<input type="number" min="0" step="any" value={holdingForm.pricePerShare} onChange={event => setHoldingForm({ ...holdingForm, pricePerShare: event.target.value })}/></label>
          </div>
          <label>Evidence locator<input value={holdingForm.evidenceRef} onChange={event => setHoldingForm({ ...holdingForm, evidenceRef: event.target.value })} placeholder="Share certificate / register / allotment reference"/></label>
          <label>Notes<textarea rows={2} value={holdingForm.notes} onChange={event => setHoldingForm({ ...holdingForm, notes: event.target.value })}/></label>
          <button type="submit" className="primary-button" disabled={readOnly}><Plus size={15}/> Add shareholding</button>
        </form>
        <div className="ax-capital-record-list">
          {summary.holders.map(holder => <article key={holder.holderName + holder.holderType}><div><strong>{holder.holderName}</strong><small>{label(holder.holderType)} · {holder.shares.toLocaleString("en-IN")} shares · {holder.ownershipPercent === null ? "—" : holder.ownershipPercent.toFixed(2) + "%"} ownership</small><small>{[...new Set(holder.securities)].map(label).join(", ")}</small></div></article>)}
          {summary.holders.length === 0 && <p className="ax-capital-empty">No active shareholding lines exist in this snapshot yet.</p>}
        </div>
        <div className="ax-capital-record-list">
          {records.filter(row => row.kind === "cap_table_holding" && row.snapshotId === selectedSnapshotId).map(row => <article key={row.id}><div><strong>{clean(row.holderName)} · {clean(row.shareCount)} shares</strong><small>{label(row.securityType)} · {label(row.status)} · {clean(row.evidenceRef) || "No evidence locator recorded"}</small></div><div className="ax-capital-row-actions"><label>Status<select aria-label={"Status for " + clean(row.holderName)} value={clean(row.status)} disabled={readOnly} onChange={event => changeHoldingStatus(row, event.target.value)}>{CAP_TABLE_HOLDING_STATUSES.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label></div></article>)}
        </div>
      </> : <p className="ax-capital-empty">Create the first snapshot for {selectedCompanyName} to start its ownership record.</p>}
    </>}

    {section === "round" && <>
      <form className="ax-capital-form" onSubmit={saveRound}>
        <h3>Illustrative priced-equity round</h3>
        <p>Model new-share issuance from a selected snapshot. This simple scenario excludes option-pool refresh, fees, convertible conversion and bespoke contractual adjustments.</p>
        <label>Cap table snapshot *<select value={selectedSnapshotId} onChange={event => setSnapshotId(event.target.value)}>{snapshots.map(row => <option key={row.id} value={row.id}>{clean(row.asOfDate)} · {clean(row.currency)}</option>)}</select></label>
        <label>New investor name *<input required value={roundForm.newInvestorName} onChange={event => setRoundForm({ ...roundForm, newInvestorName: event.target.value })}/></label>
        <div className="form-two">
          <label>Pre-money valuation *<input required type="number" min="0.01" step="any" value={roundForm.preMoneyValuation} onChange={event => setRoundForm({ ...roundForm, preMoneyValuation: event.target.value })}/></label>
          <label>Investment amount *<input required type="number" min="0.01" step="any" value={roundForm.investmentAmount} onChange={event => setRoundForm({ ...roundForm, investmentAmount: event.target.value })}/></label>
        </div>
        <label>Currency *<input required maxLength={3} value={roundForm.currency} onChange={event => setRoundForm({ ...roundForm, currency: event.target.value.toUpperCase() })}/></label>
        <button className="primary-button" type="submit" disabled={readOnly || !selectedSnapshotId}><Calculator size={15}/> Save round scenario</button>
      </form>
      {roundResult.result && <div className="ax-capital-kpis">
        <article><span>PRICE PER SHARE</span><strong>{amount(roundResult.result.pricePerShare, roundResult.result.currency)}</strong><small>Calculated from pre-money ÷ existing fully diluted shares</small></article>
        <article><span>NEW SHARES</span><strong>{roundResult.result.newShares.toLocaleString("en-IN", { maximumFractionDigits: 4 })}</strong><small>Indicative share equivalents</small></article>
        <article><span>POST-MONEY VALUATION</span><strong>{amount(roundResult.result.postMoneyValuation, roundResult.result.currency)}</strong><small>Pre-money plus proposed investment</small></article>
        <article><span>NEW INVESTOR OWNERSHIP</span><strong>{roundResult.result.newInvestorOwnershipPercent.toFixed(2)}%</strong><small>Before other dilution or adjustments</small></article>
      </div>}
      {roundResult.issues.length > 0 && <p className="ax-capital-muted">{roundResult.issues.join(" ")}</p>}
      <div className="ax-capital-record-list">{records.filter(row => row.kind === "cap_table_round_scenario" && row.snapshotId === selectedSnapshotId).map(row => <article key={row.id}><div><strong>{clean(row.newInvestorName)} · {amount(row.investmentAmount, row.currency)}</strong><small>{clean(row.scenarioStatus)} · {Number((row.result as Record<string, unknown> | undefined)?.newInvestorOwnershipPercent || 0).toFixed(2)}% illustrative post-money ownership</small></div></article>)}</div>
    </>}

    {section === "termSheets" && <>
      <form className="ax-capital-form" onSubmit={saveTermSheet}>
        <h3>Record a term-sheet draft or received offer</h3>
        <div className="form-two">
          <label>Investor / fund<select value={termForm.investorEntityId} onChange={event => setTermForm({ ...termForm, investorEntityId: event.target.value })}><option value="">Not linked / not known</option>{investors.map(row => <option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select></label>
          <label>Instrument *<select value={termForm.instrumentType} onChange={event => setTermForm({ ...termForm, instrumentType: event.target.value })}>{TERM_SHEET_INSTRUMENT_TYPES.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        </div>
        <label>Term sheet title *<input required maxLength={240} value={termForm.title} onChange={event => setTermForm({ ...termForm, title: event.target.value })} placeholder="Seed round draft / Investor proposal"/></label>
        <div className="form-two">
          <label>Round stage<input value={termForm.roundStage} onChange={event => setTermForm({ ...termForm, roundStage: event.target.value })}/></label>
          <label>Currency *<input required maxLength={3} value={termForm.currency} onChange={event => setTermForm({ ...termForm, currency: event.target.value.toUpperCase() })}/></label>
        </div>
        <div className="form-two">{termFields.slice(0, 4).map(([field, title]) => <label key={field}>{title}<input type="number" step="any" min="0" value={termForm[field]} onChange={event => setTermForm({ ...termForm, [field]: event.target.value })}/></label>)}</div>
        <div className="form-two">{termFields.slice(4, 8).map(([field, title]) => <label key={field}>{title}<input type="number" step="any" min="0" value={termForm[field]} onChange={event => setTermForm({ ...termForm, [field]: event.target.value })}/></label>)}</div>
        <div className="form-two">{termFields.slice(8).map(([field, title]) => <label key={field}>{title}<input type="number" step="1" min="0" value={termForm[field]} onChange={event => setTermForm({ ...termForm, [field]: event.target.value })}/></label>)}</div>
        <div className="form-two">
          <label>Liquidation participation<select value={termForm.participation} onChange={event => setTermForm({ ...termForm, participation: event.target.value })}>{TERM_SHEET_PARTICIPATION_TYPES.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
          <label>Anti-dilution<select value={termForm.antiDilution} onChange={event => setTermForm({ ...termForm, antiDilution: event.target.value })}>{TERM_SHEET_ANTI_DILUTION_TYPES.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        </div>
        <div className="form-two">
          <label>Expiry date<input type="date" value={termForm.expiryDate} onChange={event => setTermForm({ ...termForm, expiryDate: event.target.value })}/></label>
          <label>Status<select value={termForm.status} onChange={event => setTermForm({ ...termForm, status: event.target.value })}>{TERM_SHEET_STATUSES.map(value => <option key={value} value={value} disabled={["accepted", "rejected", "expired"].includes(value) && !canReview}>{label(value)}</option>)}</select></label>
        </div>
        <label>Protective provisions<textarea rows={2} value={termForm.protectiveProvisions} onChange={event => setTermForm({ ...termForm, protectiveProvisions: event.target.value })}/></label>
        <label>Evidence locator<input value={termForm.evidenceRef} onChange={event => setTermForm({ ...termForm, evidenceRef: event.target.value })} placeholder="Source document ID, URL or secure data-room reference"/></label>
        <label>Notes<textarea rows={2} value={termForm.notes} onChange={event => setTermForm({ ...termForm, notes: event.target.value })}/></label>
        <button type="submit" className="primary-button" disabled={readOnly}><Plus size={15}/> Save term-sheet revision</button>
      </form>
      <div className="ax-capital-record-list">
        {terms.map(row => <article key={row.id}>
          <div><strong>{clean(row.title)} · Rev {Number(row.revision || 1)}</strong>
            <small>{label(row.instrumentType)} · {label(row.status)} · {clean(row.currency)}</small>
            <small>{clean(row.investmentAmount) ? "Investment " + amount(row.investmentAmount, row.currency) : "Investment not recorded"}{clean(row.preMoneyValuation) ? " · Pre-money " + amount(row.preMoneyValuation, row.currency) : ""}</small>
            <small>Investor: {clean(investors.find(item => item.id === row.investorEntityId)?.name || "Not linked")} · {clean(row.evidenceRef) || "No evidence locator recorded"}</small>
            {Boolean(row.supersedesTermSheetId) && <small>Supersedes a previous version</small>}
          </div>
        </article>)}
        {terms.length === 0 && <p className="ax-capital-empty">No term-sheet records are stored for {selectedCompanyName}.</p>}
      </div>
    </>}
    <p className="ax-capital-footnote">These records and scenarios are based on manual inputs, are not legal instruments, do not issue securities or change ownership registers, and do not imply legal, tax, valuation or investment advice. Seek qualified review before relying on proposed terms.</p>
  </section>;
}
