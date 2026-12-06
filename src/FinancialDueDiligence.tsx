import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BadgeCheck, ClipboardCheck, FileText, ShieldCheck } from "lucide-react";
import {
  DILIGENCE_CATEGORIES, DILIGENCE_PRIORITIES, DILIGENCE_STATUSES,
  FINANCIAL_AMOUNT_FIELDS, assessFinancialSnapshot, findFinancialSnapshot,
  summarizeDueDiligence, validateDiligenceItem, validateFinancialSnapshot
} from "./lib/financial-due-diligence.mjs";
import type { FinancialSnapshotAssessment } from "./lib/financial-due-diligence.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
type FinancialForm = {
  startupEntityId: string; periodType: string; periodStart: string; periodEnd: string; currency: string;
  revenue: string; costOfGoodsSold: string; operatingExpenses: string; ebitda: string; netIncome: string;
  cashBalance: string; monthlyNetBurn: string; totalDebt: string; totalAssets: string; totalLiabilities: string;
  accountsReceivable: string; accountsPayable: string; sourceRef: string; notes: string;
};
type DiligenceForm = {
  startupEntityId: string; category: string; title: string; status: string; priority: string;
  requestedAt: string; dueDate: string; owner: string; evidenceRef: string; notes: string; reviewerNotes: string;
};
const dateToday = () => new Date().toISOString().slice(0, 10);
const makeId = () => globalThis.crypto?.randomUUID?.() || "fin-dd-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const clean = (value: unknown) => String(value ?? "").trim();
const label = (value: unknown) => clean(value).split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const amountText = (value: unknown, currency: unknown) => {
  if (value === null || value === undefined || clean(value) === "") return "—";
  const amount = Number(value);
  const code = clean(currency || "INR").toUpperCase();
  if (!Number.isFinite(amount)) return "—";
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: code, maximumFractionDigits: 2 }).format(amount); }
  catch { return amount.toLocaleString("en-IN") + " " + code; }
};
const metricText = (value: number | null, suffix = "") => value === null ? "Not available" : value.toFixed(2).replace(/\.00$/, "") + suffix;
const emptyFinancial = (): FinancialForm => ({
  startupEntityId: "", periodType: "actual", periodStart: "", periodEnd: "", currency: "INR",
  revenue: "", costOfGoodsSold: "", operatingExpenses: "", ebitda: "", netIncome: "",
  cashBalance: "", monthlyNetBurn: "", totalDebt: "", totalAssets: "", totalLiabilities: "",
  accountsReceivable: "", accountsPayable: "", sourceRef: "", notes: ""
});
const emptyDiligence = (): DiligenceForm => ({
  startupEntityId: "", category: "financial", title: "", status: "requested", priority: "normal",
  requestedAt: dateToday(), dueDate: "", owner: "", evidenceRef: "", notes: "", reviewerNotes: ""
});
const financialFields: Array<[keyof FinancialForm, string]> = [
  ["revenue", "Revenue"], ["costOfGoodsSold", "Cost of goods sold"], ["operatingExpenses", "Operating expenses"],
  ["ebitda", "EBITDA"], ["netIncome", "Net income"], ["cashBalance", "Cash balance"],
  ["monthlyNetBurn", "Monthly net burn"], ["totalDebt", "Total debt"], ["totalAssets", "Total assets"],
  ["totalLiabilities", "Total liabilities"], ["accountsReceivable", "Accounts receivable"], ["accountsPayable", "Accounts payable"]
];

export default function FinancialDueDiligence({ records, onChange, entities, companyRole }: Props) {
  const [section, setSection] = useState<"financials" | "diligence">("financials");
  const [startupId, setStartupId] = useState("");
  const [financialForm, setFinancialForm] = useState<FinancialForm>(emptyFinancial);
  const [diligenceForm, setDiligenceForm] = useState<DiligenceForm>(emptyDiligence);
  const [notice, setNotice] = useState("");
  const readOnly = companyRole === "read_only";
  const canReview = !companyRole || companyRole === "owner" || companyRole === "admin";
  const startups = useMemo(() => entities.filter(row => ["startup", "company"].includes(clean(row.entityType))), [entities]);
  const selectedStartupId = startups.some(row => row.id === startupId) ? startupId : clean(startups[0]?.id);
  const selectedStartupName = clean(startups.find(row => row.id === selectedStartupId)?.name || "Selected company");
  const financials = useMemo(() => records
    .filter(row => row.kind === "financial_snapshot" && row.startupEntityId === selectedStartupId)
    .sort((a, b) => clean(b.periodEnd).localeCompare(clean(a.periodEnd))), [records, selectedStartupId]);
  const diligenceItems = useMemo(() => records
    .filter(row => row.kind === "due_diligence_item" && row.startupEntityId === selectedStartupId)
    .sort((a, b) => clean(a.dueDate).localeCompare(clean(b.dueDate))), [records, selectedStartupId]);
  const diligenceSummary = summarizeDueDiligence(diligenceItems);
  const latestActual = financials.find(row => row.periodType === "actual");
  const latestMetrics: FinancialSnapshotAssessment | null = latestActual ? assessFinancialSnapshot(latestActual) : null;
  const updateFinancial = (field: keyof FinancialForm, value: string) => setFinancialForm(current => ({ ...current, [field]: value }));
  const updateDiligence = (field: keyof DiligenceForm, value: string) => setDiligenceForm(current => ({ ...current, [field]: value }));

  const saveFinancial = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input: Record<string, unknown> = { ...financialForm, startupEntityId: selectedStartupId };
    for (const field of FINANCIAL_AMOUNT_FIELDS) input[field] = clean(financialForm[field as keyof FinancialForm]) === "" ? null : Number(financialForm[field as keyof FinancialForm]);
    input.currency = financialForm.currency.toUpperCase();
    const issues = validateFinancialSnapshot(input, entities);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const duplicate = findFinancialSnapshot(records, input);
    if (duplicate) { setNotice("A snapshot already exists for this company, period and actual/forecast type. Preserve it and add a separate period instead of overwriting history."); return; }
    const now = new Date().toISOString();
    onChange([...records, {
      id: makeId(), kind: "financial_snapshot", ...input,
      reviewStatus: "not_reviewed", createdAt: now, updatedAt: now
    }]);
    setFinancialForm({ ...emptyFinancial(), startupEntityId: selectedStartupId });
    setNotice("Financial snapshot saved. It remains user-entered and not independently audited.");
  };

  const saveDiligence = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { ...diligenceForm, startupEntityId: selectedStartupId };
    const issues = validateDiligenceItem(input, entities);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    if (["verified", "issue", "waived"].includes(input.status) && !canReview) {
      setNotice("Only an owner or admin can record a diligence verification, issue or waiver."); return;
    }
    const now = new Date().toISOString();
    onChange([...records, { id: makeId(), kind: "due_diligence_item", ...input, reviewedAt: null, createdAt: now, updatedAt: now }]);
    setDiligenceForm({ ...emptyDiligence(), startupEntityId: selectedStartupId });
    setNotice("Due-diligence item added to the manual register. No request was sent and no file was shared.");
  };

  const reviewFinancial = (row: RecordItem) => {
    if (!canReview) { setNotice("Only an owner or admin can review a financial snapshot."); return; }
    if (!clean(row.sourceRef)) { setNotice("Add an evidence locator before a financial snapshot can be marked reviewed."); return; }
    const now = new Date().toISOString();
    onChange(records.map(item => item.id === row.id ? { ...item, reviewStatus: "reviewed", reviewedAt: now, updatedAt: now } : item));
    setNotice("Financial snapshot marked reviewed against its recorded evidence locator; no audit assurance is implied.");
  };

  const changeDiligenceStatus = (row: RecordItem, nextStatus: string) => {
    if (!DILIGENCE_STATUSES.includes(nextStatus as typeof DILIGENCE_STATUSES[number])) return;
    if (["verified", "issue", "waived"].includes(nextStatus) && !canReview) {
      setNotice("Only an owner or admin can record a diligence verification, issue or waiver."); return;
    }
    const next = { ...row, status: nextStatus };
    const issues = validateDiligenceItem(next, entities);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    onChange(records.map(item => item.id === row.id ? { ...item, status: nextStatus, reviewedAt: canReview ? now : item.reviewedAt, updatedAt: now } : item));
    setNotice("Due-diligence status updated in the local register.");
  };

  const financialCount = financials.length;
  return <section className="ax-capital-panel" aria-label="Financial and due diligence intelligence">
    <div className="section-heading">
      <div><h2>Financial & Due Diligence Intelligence</h2><p>Manual financial snapshots, evidence locators and diligence tracking for the selected startup or company</p></div>
      <ShieldCheck size={20}/>
    </div>
    {startups.length === 0 ? <p className="ax-capital-empty">Create a canonical startup or company in Investor & Fund Directory before adding financial or diligence records.</p> : <>
      <div className="ax-capital-form">
        <label>Startup / company *
          <select value={selectedStartupId} onChange={event => { setStartupId(event.target.value); setFinancialForm({ ...emptyFinancial(), startupEntityId: event.target.value }); setDiligenceForm({ ...emptyDiligence(), startupEntityId: event.target.value }); }}>
            {startups.map(row => <option key={row.id} value={row.id}>{clean(row.name)}</option>)}
          </select>
        </label>
      </div>
      <nav className="ax-capital-tabs" aria-label="Financial diligence sections">
        <button type="button" className={section === "financials" ? "active" : ""} onClick={() => setSection("financials")}>Financial Snapshots</button>
        <button type="button" className={section === "diligence" ? "active" : ""} onClick={() => setSection("diligence")}>Due Diligence Register</button>
      </nav>
      {notice && <div className="notice"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">×</button></div>}

      {section === "financials" && <>
        <div className="ax-capital-kpis">
          <article><span><FileText size={15}/> FINANCIAL PERIODS</span><strong>{financialCount}</strong><small>Actual and forecast periods kept separate</small></article>
          <article><span>GROSS PROFIT · LATEST ACTUAL</span><strong>{latestMetrics?.grossProfit === null || !latestMetrics ? "—" : amountText(latestMetrics.grossProfit, latestMetrics.currency)}</strong><small>Revenue less cost of goods sold</small></article>
          <article><span>GROSS MARGIN</span><strong>{metricText(latestMetrics?.grossMarginPercent ?? null, "%")}</strong><small>Only when revenue and cost are recorded</small></article>
          <article><span>CASH RUNWAY</span><strong>{metricText(latestMetrics?.runwayMonths ?? null, " months")}</strong><small>Cash balance ÷ positive monthly net burn</small></article>
        </div>
        <form className="ax-capital-form" onSubmit={saveFinancial}>
          <h3>Capture a financial period</h3>
          <div className="form-two">
            <label>Period type *<select value={financialForm.periodType} onChange={event => updateFinancial("periodType", event.target.value)}><option value="actual">Actual</option><option value="forecast">Forecast</option></select></label>
            <label>Currency *<input required maxLength={3} value={financialForm.currency} onChange={event => updateFinancial("currency", event.target.value.toUpperCase())}/></label>
          </div>
          <div className="form-two">
            <label>Period start *<input required type="date" value={financialForm.periodStart} onChange={event => updateFinancial("periodStart", event.target.value)}/></label>
            <label>Period end *<input required type="date" value={financialForm.periodEnd} onChange={event => updateFinancial("periodEnd", event.target.value)}/></label>
          </div>
          <div className="form-two">{financialFields.slice(0, 4).map(([field, title]) => <label key={field}>{title}<input type="number" step="any" min={field === "ebitda" ? undefined : 0} value={financialForm[field]} onChange={event => updateFinancial(field, event.target.value)} placeholder="Leave blank if not known"/></label>)}</div>
          <div className="form-two">{financialFields.slice(4, 8).map(([field, title]) => <label key={field}>{title}<input type="number" step="any" min={field === "netIncome" ? undefined : 0} value={financialForm[field]} onChange={event => updateFinancial(field, event.target.value)} placeholder="Leave blank if not known"/></label>)}</div>
          <div className="form-two">{financialFields.slice(8, 12).map(([field, title]) => <label key={field}>{title}<input type="number" step="any" min={0} value={financialForm[field]} onChange={event => updateFinancial(field, event.target.value)} placeholder="Leave blank if not known"/></label>)}</div>
          <label>Evidence locator<input value={financialForm.sourceRef} onChange={event => updateFinancial("sourceRef", event.target.value)} placeholder="Statement URL, document ID or secure data-room reference"/></label>
          <label>Notes<textarea rows={2} value={financialForm.notes} onChange={event => updateFinancial("notes", event.target.value)} placeholder="Reporting basis, assumptions, accounting notes or limitations"/></label>
          <button className="primary-button" type="submit" disabled={readOnly}>Save financial snapshot</button>
        </form>
        <div className="ax-capital-record-list">
          {financials.map(row => {
            const metrics = assessFinancialSnapshot(row);
            return <article key={row.id}>
              <div><strong>{clean(row.periodStart)} to {clean(row.periodEnd)} · {label(row.periodType)}</strong>
                <small>{clean(row.currency)} · {label(row.reviewStatus)} · {clean(row.sourceRef) || "No evidence locator recorded"}</small>
                <small>Revenue {amountText(row.revenue, row.currency)} · Gross profit {amountText(metrics.grossProfit, row.currency)} · EBITDA {amountText(row.ebitda, row.currency)}</small>
                <small>Gross margin {metricText(metrics.grossMarginPercent, "%")} · EBITDA margin {metricText(metrics.ebitdaMarginPercent, "%")} · Runway {metricText(metrics.runwayMonths, " months")}</small>
                {Boolean(row.notes) && <small>{clean(row.notes)}</small>}
              </div>
              {row.reviewStatus !== "reviewed" && canReview && !readOnly && <div className="ax-capital-row-actions"><button type="button" className="secondary-button" onClick={() => reviewFinancial(row)}>Mark reviewed</button></div>}
            </article>;
          })}
          {financials.length === 0 && <p className="ax-capital-empty">No financial snapshots for {selectedStartupName}. Actuals and forecasts are entered separately and never combined.</p>}
        </div>
      </>}

      {section === "diligence" && <>
        <div className="ax-capital-kpis">
          <article><span><ClipboardCheck size={15}/> TOTAL ITEMS</span><strong>{diligenceSummary.total}</strong><small>Manual diligence requests and findings</small></article>
          <article><span>OPEN ITEMS</span><strong>{diligenceSummary.open}</strong><small>Not verified or waived</small></article>
          <article><span>OVERDUE</span><strong>{diligenceSummary.overdue}</strong><small>Based on recorded due dates</small></article>
          <article><span>DUE TODAY</span><strong>{diligenceSummary.dueToday}</strong><small>Based on the current device date</small></article>
        </div>
        <form className="ax-capital-form" onSubmit={saveDiligence}>
          <h3>Add a due-diligence item</h3>
          <div className="form-two">
            <label>Category *<select value={diligenceForm.category} onChange={event => updateDiligence("category", event.target.value)}>{DILIGENCE_CATEGORIES.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
            <label>Priority *<select value={diligenceForm.priority} onChange={event => updateDiligence("priority", event.target.value)}>{DILIGENCE_PRIORITIES.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
          </div>
          <label>Request / finding title *<input required maxLength={240} value={diligenceForm.title} onChange={event => updateDiligence("title", event.target.value)} placeholder="e.g. Latest audited financial statements"/></label>
          <div className="form-two">
            <label>Requested date *<input required type="date" value={diligenceForm.requestedAt} onChange={event => updateDiligence("requestedAt", event.target.value)}/></label>
            <label>Due date<input type="date" value={diligenceForm.dueDate} onChange={event => updateDiligence("dueDate", event.target.value)}/></label>
          </div>
          <div className="form-two">
            <label>Owner<input value={diligenceForm.owner} onChange={event => updateDiligence("owner", event.target.value)} placeholder="Person responsible"/></label>
            <label>Initial status<select value={diligenceForm.status} onChange={event => updateDiligence("status", event.target.value)}>{DILIGENCE_STATUSES.map(item => <option key={item} value={item} disabled={["verified", "issue", "waived"].includes(item) && !canReview}>{label(item)}</option>)}</select></label>
          </div>
          <label>Evidence locator<input value={diligenceForm.evidenceRef} onChange={event => updateDiligence("evidenceRef", event.target.value)} placeholder="Document URL, record ID or data-room path"/></label>
          <label>Notes<textarea rows={2} value={diligenceForm.notes} onChange={event => updateDiligence("notes", event.target.value)}/></label>
          <label>Reviewer notes / waiver reason<textarea rows={2} value={diligenceForm.reviewerNotes} onChange={event => updateDiligence("reviewerNotes", event.target.value)} placeholder="Required when a verified result or waiver is recorded"/></label>
          <button className="primary-button" type="submit" disabled={readOnly}>Add diligence item</button>
        </form>
        <div className="ax-capital-record-list">
          {diligenceItems.map(row => <article key={row.id}>
            <div><strong>{clean(row.title)}</strong>
              <small>{label(row.category)} · {label(row.priority)} · Due {clean(row.dueDate) || "date not set"}</small>
              <small>Owner: {clean(row.owner) || "Unassigned"} · Evidence: {clean(row.evidenceRef) || "Not supplied"}</small>
              {Boolean(row.notes) && <small>{clean(row.notes)}</small>}
              {Boolean(row.reviewerNotes) && <small>Reviewer: {clean(row.reviewerNotes)}</small>}
            </div>
            <div className="ax-capital-row-actions">
              <label>Status<select aria-label={"Status for " + clean(row.title)} value={clean(row.status)} disabled={readOnly} onChange={event => changeDiligenceStatus(row, event.target.value)}>
                {DILIGENCE_STATUSES.map(item => <option key={item} value={item} disabled={["verified", "issue", "waived"].includes(item) && !canReview}>{label(item)}</option>)}
              </select></label>
              {row.status === "verified" && <BadgeCheck size={17}/>}
            </div>
          </article>)}
          {diligenceItems.length === 0 && <p className="ax-capital-empty">No due-diligence items have been recorded for {selectedStartupName}.</p>}
        </div>
      </>}
    </>}
    <p className="ax-capital-footnote">Financial calculations are arithmetic summaries of user-entered records, not audited results, forecasts, valuations, tax conclusions or investment recommendations. No external request, contact or document sharing is performed.</p>
  </section>;
}
