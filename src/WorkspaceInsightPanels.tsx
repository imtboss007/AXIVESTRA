import { useMemo, useState } from "react";
import { Activity, ArrowUpRight, BriefcaseBusiness, CalendarClock, ContactRound, Users, Wallet } from "lucide-react";
import { formatIndianCompactAmount, parseIndianAmount } from "./lib/indian-amount.mjs";
import {
  buildContactRelationshipSnapshot,
  buildExecutionPulse,
  buildMonthlyFinancialPulse,
  buildTransactionTypeBreakdown,
  buildWorkspaceDistribution,
  type ContactInsightRow,
  type FinancialInsightRow,
  type PropertyInsightRow,
  type TaskInsightRow
} from "./lib/workspace-insights.mjs";

type Props = {
  properties: PropertyInsightRow[];
  financials: FinancialInsightRow[];
  tasks: TaskInsightRow[];
  contacts: ContactInsightRow[];
  today: string;
  onOpenWorkspace: (name: string) => void;
};

const money = (value: number) => formatIndianCompactAmount(value) || "₹0";
const ratio = (value: number, max: number) => Math.max(3, max > 0 ? (value / max) * 100 : 3);

export function OverviewCommandDeck({ properties, financials, tasks, today, onOpenWorkspace }: Omit<Props, "contacts">) {
  const pulse = useMemo(() => buildExecutionPulse(tasks, today), [tasks, today]);
  const workspaces = useMemo(() => buildWorkspaceDistribution(properties).slice(0, 5), [properties]);
  const monthly = useMemo(() => buildMonthlyFinancialPulse(financials, today, 6), [financials, today]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const currentMonth = monthly.find(row => row.key === selectedMonth) || monthly[monthly.length - 1];
  const maxFlow = Math.max(1, ...monthly.flatMap(row => [row.inflow, row.outflow]));
  const maxWorkspace = Math.max(1, ...workspaces.map(row => row.count));
  const hasClassifiedFlow = monthly.some(row => row.classifiedCount > 0);
  return <section className="ax-overview-command-deck" aria-label="Portfolio operating pulse">
    <div className="ax-insight-heading"><div><span className="section-kicker">LIVE OPERATING PULSE</span><h2>Portfolio command deck</h2><p>Movement, workspace concentration and execution pressure from saved AXIVESTRA records.</p></div><button type="button" className="ax-insight-open-link" onClick={() => onOpenWorkspace("Intelligence Hub")}>Open intelligence hub <ArrowUpRight size={14}/></button></div>
    <div className="ax-overview-deck-grid">
      <section className="ax-insight-card ax-insight-card--cashflow">
        <div className="ax-insight-card-head"><div><span>CAPITAL MOVEMENT</span><h3>Six-month cashflow</h3><p>Recorded transactions only · no forecast.</p></div><Wallet size={19}/></div>
        {hasClassifiedFlow ? <div className="ax-cashflow-chart" role="group" aria-label="Monthly recorded inflows and outflows">
          {monthly.map(row => <button type="button" key={row.key} className={"ax-cashflow-month" + (currentMonth?.key === row.key ? " is-selected" : "")} aria-pressed={currentMonth?.key === row.key} aria-label={row.fullLabel + ": inflows " + money(row.inflow) + ", outflows " + money(row.outflow)} onClick={() => setSelectedMonth(row.key)}>
            <span className="ax-cashflow-bars"><i className="ax-cashflow-in" style={{ height: ratio(row.inflow, maxFlow) + "%" }}/><i className="ax-cashflow-out" style={{ height: ratio(row.outflow, maxFlow) + "%" }}/></span>
            <span className="ax-cashflow-month-label">{row.label}</span>
          </button>)}
        </div> : <div className="ax-insight-empty"><Activity size={19}/><strong>No classified cashflow yet</strong><span>Record a Sale, Advance, Loan Disbursal, Receipt, Purchase, Repayment or expense to activate this chart.</span></div>}
        <div className="ax-cashflow-legend"><span><i className="ax-cashflow-in"/> Inflow</span><span><i className="ax-cashflow-out"/> Outflow</span></div>
        {currentMonth && <div className="ax-cashflow-readout"><div><small>{currentMonth.fullLabel}</small><strong>{money(currentMonth.net)}</strong><span>Net recorded movement</span></div><div><small>Inflow / outflow</small><strong>{money(currentMonth.inflow)} / {money(currentMonth.outflow)}</strong><span>{currentMonth.transactionCount} transaction(s)</span></div></div>}
        <button type="button" className="ax-insight-text-action" onClick={() => onOpenWorkspace("Financials")}>Review financial records <ArrowUpRight size={13}/></button>
      </section>
      <section className="ax-insight-card ax-insight-card--distribution">
        <div className="ax-insight-card-head"><div><span>WORKSPACE DISTRIBUTION</span><h3>Where records sit</h3><p>Top five workspaces by saved record count.</p></div><BriefcaseBusiness size={19}/></div>
        {workspaces.length ? <div className="ax-workspace-distribution">{workspaces.map((row, index) => <button type="button" key={row.name} onClick={() => onOpenWorkspace(row.name)} aria-label={"Open " + row.name + ", " + row.count + " records"}>
          <span className="ax-workspace-distribution__name">{row.name}</span><span className="ax-workspace-distribution__track"><i style={{ width: ratio(row.count, maxWorkspace) + "%" }}/></span><strong>{row.count}</strong>
        </button>)}</div> : <div className="ax-insight-empty"><BriefcaseBusiness size={19}/><strong>No saved records yet</strong><span>Workspace concentration will appear as records are added.</span></div>}
        <div className="ax-insight-card-foot"><span>{properties.length.toLocaleString("en-IN")} total records</span><span>{workspaces.length} active workspace(s) shown</span></div>
      </section>
      <section className="ax-insight-card ax-insight-card--execution">
        <div className="ax-insight-card-head"><div><span>EXECUTION PRESSURE</span><h3>Work requiring movement</h3><p>Open tasks grouped by their saved due date.</p></div><CalendarClock size={19}/></div>
        <div className="ax-execution-pulse">
          <button type="button" onClick={() => onOpenWorkspace("Schedule & Tasks")}><span className="ax-execution-pulse__signal signal-overdue"/><strong>{pulse.overdue}</strong><small>Overdue</small></button>
          <button type="button" onClick={() => onOpenWorkspace("Schedule & Tasks")}><span className="ax-execution-pulse__signal signal-today"/><strong>{pulse.dueToday}</strong><small>Due today</small></button>
          <button type="button" onClick={() => onOpenWorkspace("Schedule & Tasks")}><span className="ax-execution-pulse__signal signal-upcoming"/><strong>{pulse.upcoming}</strong><small>Upcoming</small></button>
        </div>
        <div className="ax-insight-card-foot"><span>{pulse.open} open task(s)</span><span>{pulse.completed} completed · {pulse.unscheduled} undated</span></div>
        <button type="button" className="ax-insight-text-action" onClick={() => onOpenWorkspace("Schedule & Tasks")}>Open task register <ArrowUpRight size={13}/></button>
      </section>
    </div>
  </section>;
}

export function ContactsRelationshipSnapshot({ contacts, properties, tasks, financials, onFilterRole }: {
  contacts: ContactInsightRow[];
  properties: PropertyInsightRow[];
  tasks: TaskInsightRow[];
  financials: FinancialInsightRow[];
  onFilterRole: (role: string) => void;
}) {
  const snapshot = useMemo(() => buildContactRelationshipSnapshot(contacts, properties, tasks, financials), [contacts, properties, tasks, financials]);
  const maxRole = Math.max(1, ...snapshot.roles.map(role => role.count));
  return <section className="ax-contacts-insight" aria-label="Contact relationship intelligence">
    <div className="ax-insight-heading"><div><span className="section-kicker">RELATIONSHIP INTELLIGENCE</span><h2>People and saved connections</h2><p>Connections are counted only where a stored contact ID links a record, task or transaction.</p></div><ContactRound size={21}/></div>
    <div className="ax-contact-snapshot-grid">
      <article><span>CONTACTS</span><strong>{snapshot.total}</strong><small>Saved contact profiles</small></article>
      <article><span>CONNECTED</span><strong>{snapshot.connected}</strong><small>Contacts with explicit ID links</small></article>
      <article><span>UNLINKED</span><strong>{snapshot.unlinked}</strong><small>Profiles without saved record links</small></article>
      <article><span>LINKED RECORDS</span><strong>{snapshot.explicitLinks}</strong><small>Unique contact-to-record links</small></article>
    </div>
    <div className="ax-contact-snapshot-lower">
      <section><div className="ax-insight-subhead"><h3>Role distribution</h3><small>Tap a role to filter the directory.</small></div>
        {snapshot.roles.length ? <div className="ax-role-distribution">{snapshot.roles.slice(0, 6).map(role => <button type="button" key={role.name} onClick={() => onFilterRole(role.name)} aria-label={"Filter contacts by role " + role.name}>
          <span>{role.name}</span><i><b style={{ width: ratio(role.count, maxRole) + "%" }}/></i><strong>{role.count}</strong>
        </button>)}</div> : <p className="ax-insight-muted">Role distribution appears when saved contacts have a role.</p>}
      </section>
      <section><div className="ax-insight-subhead"><h3>Most connected profiles</h3><small>Explicit saved-ID relationships only.</small></div>
        {snapshot.topConnections.length ? <div className="ax-contact-network-list">{snapshot.topConnections.map(contact => <article key={contact.id}><span className="ax-contact-network-avatar">{contact.name.trim().slice(0, 1).toUpperCase() || "?"}</span><div><strong>{contact.name}</strong><small>{contact.roles.join(" · ") || contact.role}</small></div><b>{contact.linkedRecordCount}</b></article>)}</div> : <div className="ax-insight-empty"><Users size={18}/><strong>No explicit links yet</strong><span>Link contacts to saved properties, tasks or transactions to build this view.</span></div>}
      </section>
    </div>
  </section>;
}

export function FinancialsFlowPanel({ financials, today }: { financials: FinancialInsightRow[]; today: string }) {
  const [mode, setMode] = useState<"monthly" | "types">("monthly");
  const [selectedMonth, setSelectedMonth] = useState("");
  const monthly = useMemo(() => buildMonthlyFinancialPulse(financials, today, 6), [financials, today]);
  const types = useMemo(() => buildTransactionTypeBreakdown(financials), [financials]);
  const current = monthly.find(row => row.key === selectedMonth) || monthly[monthly.length - 1];
  const maxFlow = Math.max(1, ...monthly.flatMap(row => [row.inflow, row.outflow]));
  const maxType = Math.max(1, ...types.map(row => row.amount));
  const totals = financials.reduce((sum, row) => {
    const kind = String(row.type || "").trim().toLowerCase();
    const value = parseIndianAmount(row.amount) || 0;
    if (kind === "sale" || kind === "advance" || kind === "loan disbursal" || kind === "receipt") sum.inflow += value;
    else if (["purchase", "loan repayment", "interest", "instalment", "brokerage", "expense", "settlement"].includes(kind)) sum.outflow += value;
    return sum;
  }, { inflow: 0, outflow: 0 });
  return <section className="ax-financial-flow" aria-label="Recorded transaction flow">
    <div className="ax-insight-heading"><div><span className="section-kicker">CAPITAL MOVEMENT INTELLIGENCE</span><h2>Transaction flow</h2><p>Explore recorded financial movements by month or transaction type. No forecast or external bank balance is implied.</p></div><Wallet size={21}/></div>
    <div className="ax-financial-flow-head">
      <div className="ax-financial-flow-toggles" role="group" aria-label="Financial analysis view"><button type="button" className={mode === "monthly" ? "active" : ""} aria-pressed={mode === "monthly"} onClick={() => setMode("monthly")}>Monthly movement</button><button type="button" className={mode === "types" ? "active" : ""} aria-pressed={mode === "types"} onClick={() => setMode("types")}>Transaction types</button></div>
      <div className="ax-financial-flow-legend"><span><i className="ax-cashflow-in"/> Inflow</span><span><i className="ax-cashflow-out"/> Outflow</span></div>
    </div>
    {mode === "monthly" ? <div className="ax-financial-monthly">
      {monthly.some(row => row.classifiedCount > 0) ? monthly.map(row => <button type="button" key={row.key} className={current?.key === row.key ? "active" : ""} aria-pressed={current?.key === row.key} aria-label={row.fullLabel + ": inflow " + money(row.inflow) + ", outflow " + money(row.outflow)} onClick={() => setSelectedMonth(row.key)}>
        <span className="ax-financial-monthly-bars"><i className="ax-cashflow-in" style={{ height: ratio(row.inflow, maxFlow) + "%" }}/><i className="ax-cashflow-out" style={{ height: ratio(row.outflow, maxFlow) + "%" }}/></span><strong>{row.label}</strong><small>{row.transactionCount} txn</small>
      </button>) : <div className="ax-insight-empty"><Activity size={19}/><strong>No classified movement in this period</strong><span>Newly entered transaction types will be shown when they are recognised as inflows or outflows.</span></div>}
    </div> : <div className="ax-financial-type-list">
      {types.length ? types.slice(0, 8).map(row => <article key={row.type}><div><strong>{row.type}</strong><small>{row.count} record(s) · {row.category === "inflow" ? "Inflow" : row.category === "outflow" ? "Outflow" : "Unclassified"}</small></div><span className={"ax-financial-type-track " + row.category}><i style={{ width: ratio(row.amount, maxType) + "%" }}/></span><b>{money(row.amount)}</b></article>) : <div className="ax-insight-empty"><Wallet size={19}/><strong>No transactions recorded</strong><span>Add a transaction to activate movement intelligence.</span></div>}
    </div>}
    {mode === "monthly" && current && <div className="ax-financial-month-readout"><div><small>{current.fullLabel}</small><strong>{money(current.net)}</strong><span>Net recorded movement</span></div><div><small>Recorded inflow / outflow</small><strong>{money(current.inflow)} / {money(current.outflow)}</strong><span>{current.transactionCount} transaction(s) in this month</span></div></div>}
    <div className="ax-financial-flow-foot"><span>{financials.length} transactions · recognised inflows {money(totals.inflow)} · recognised outflows {money(totals.outflow)}</span><small>Unrecognised transaction types are retained in the register and are not silently assigned to either category.</small></div>
  </section>;
}
