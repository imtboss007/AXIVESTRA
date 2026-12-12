import { parseIndianAmount } from "./indian-amount.mjs";

const INFLOW = new Set(["sale", "advance", "loan disbursal", "receipt"]);
const OUTFLOW = new Set(["purchase", "loan repayment", "interest", "instalment", "brokerage", "expense", "settlement"]);
const amountOf = value => parseIndianAmount(value) || 0;
const monthKey = date => String(date || "").slice(0, 7);
const monthLabel = date => date.toLocaleDateString("en-IN", { month: "short" });
const monthFullLabel = date => date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export function buildMonthlyFinancialPulse(financials = [], today, period = 6) {
  const anchor = new Date(String(today || "").slice(0, 10) + "T00:00:00");
  const safeAnchor = Number.isNaN(anchor.getTime()) ? new Date() : anchor;
  const count = Math.max(1, Math.min(24, Math.trunc(Number(period) || 6)));
  return Array.from({ length: count }, (_, index) => {
    const month = new Date(safeAnchor.getFullYear(), safeAnchor.getMonth() - (count - 1 - index), 1);
    const key = month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0");
    const rows = financials.filter(row => monthKey(row.date) === key);
    const inflow = rows.filter(row => INFLOW.has(String(row.type || "").trim().toLowerCase())).reduce((sum, row) => sum + amountOf(row.amount), 0);
    const outflow = rows.filter(row => OUTFLOW.has(String(row.type || "").trim().toLowerCase())).reduce((sum, row) => sum + amountOf(row.amount), 0);
    return {
      key,
      label: monthLabel(month),
      fullLabel: monthFullLabel(month),
      inflow,
      outflow,
      net: inflow - outflow,
      transactionCount: rows.length,
      classifiedCount: rows.filter(row => INFLOW.has(String(row.type || "").trim().toLowerCase()) || OUTFLOW.has(String(row.type || "").trim().toLowerCase())).length
    };
  });
}

export function buildTransactionTypeBreakdown(financials = []) {
  const rows = new Map();
  for (const record of financials) {
    const name = String(record.type || "").trim() || "Unspecified";
    const key = name.toLowerCase();
    const type = INFLOW.has(key) ? "inflow" : OUTFLOW.has(key) ? "outflow" : "unclassified";
    const current = rows.get(key) || { type: name, category: type, amount: 0, count: 0 };
    current.amount += amountOf(record.amount);
    current.count += 1;
    rows.set(key, current);
  }
  return Array.from(rows.values()).sort((a, b) => b.amount - a.amount || b.count - a.count || a.type.localeCompare(b.type));
}

export function buildWorkspaceDistribution(properties = []) {
  const rows = new Map();
  for (const record of properties) {
    const name = String(record.module || "").trim() || "Unassigned workspace";
    const current = rows.get(name) || { name, count: 0, recordedValue: 0 };
    current.count += 1;
    current.recordedValue += amountOf(record.value);
    rows.set(name, current);
  }
  return Array.from(rows.values()).sort((a, b) => b.count - a.count || b.recordedValue - a.recordedValue || a.name.localeCompare(b.name));
}

export function buildExecutionPulse(tasks = [], today) {
  const date = String(today || "").slice(0, 10);
  return tasks.reduce((result, task) => {
    if (task.done) {
      result.completed += 1;
      return result;
    }
    const due = String(task.date || "").slice(0, 10);
    if (!due) result.unscheduled += 1;
    else if (due < date) result.overdue += 1;
    else if (due === date) result.dueToday += 1;
    else result.upcoming += 1;
    result.open += 1;
    return result;
  }, { open: 0, overdue: 0, dueToday: 0, upcoming: 0, unscheduled: 0, completed: 0 });
}

export function buildContactRelationshipSnapshot(contacts = [], properties = [], tasks = [], financials = []) {
  const links = new Map(contacts.map(contact => [contact.id, new Set()]));
  const add = (contactId, source) => {
    const id = String(contactId || "").trim();
    if (id && links.has(id)) links.get(id).add(source);
  };
  for (const record of properties) {
    const source = "property:" + record.id;
    add(record.primaryContactId, source);
    const data = record.moduleData || {};
    String(data.__linkedContactIds || "").split(",").forEach(id => add(id, source));
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith("__contact_")) add(value, source);
    }
  }
  for (const task of tasks) {
    const source = "task:" + task.id;
    add(task.contactId, source);
    (Array.isArray(task.followUpContactIds) ? task.followUpContactIds : []).forEach(id => add(id, source));
  }
  for (const record of financials) add(record.contactId, "financial:" + record.id);

  const roleCounts = new Map();
  const rows = contacts.map(contact => {
    const roles = Array.from(new Set([
      ...(Array.isArray(contact.roles) ? contact.roles : []),
      contact.role || "",
      ...String(contact.customRoles || "").split(",")
    ].map(role => String(role).trim()).filter(Boolean)));
    for (const role of roles) roleCounts.set(role, (roleCounts.get(role) || 0) + 1);
    const linkedRecordCount = links.get(contact.id)?.size || 0;
    return { id: contact.id, name: contact.name, role: roles[0] || "Contact", roles, linkedRecordCount };
  });
  const connected = rows.filter(row => row.linkedRecordCount > 0).length;
  return {
    total: contacts.length,
    connected,
    unlinked: contacts.length - connected,
    explicitLinks: rows.reduce((sum, row) => sum + row.linkedRecordCount, 0),
    roles: Array.from(roleCounts.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    topConnections: rows.filter(row => row.linkedRecordCount > 0).sort((a, b) => b.linkedRecordCount - a.linkedRecordCount || a.name.localeCompare(b.name)).slice(0, 5)
  };
}
