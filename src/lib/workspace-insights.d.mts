export type FinancialInsightRow = { id: string; type: string; amount: string; date: string; contactId?: string };
export type PropertyInsightRow = { id: string; module: string; value: string; primaryContactId?: string; moduleData?: Record<string, string> };
export type TaskInsightRow = { id: string; date: string; done: boolean; contactId?: string; followUpContactIds?: string[] };
export type ContactInsightRow = { id: string; name: string; role?: string; roles?: string[]; customRoles?: string };
export function buildMonthlyFinancialPulse(financials: FinancialInsightRow[], today: string, period?: number): Array<{ key: string; label: string; fullLabel: string; inflow: number; outflow: number; net: number; transactionCount: number; classifiedCount: number }>;
export function buildTransactionTypeBreakdown(financials: FinancialInsightRow[]): Array<{ type: string; category: "inflow" | "outflow" | "unclassified"; amount: number; count: number }>;
export function buildWorkspaceDistribution(properties: PropertyInsightRow[]): Array<{ name: string; count: number; recordedValue: number }>;
export function buildExecutionPulse(tasks: TaskInsightRow[], today: string): { open: number; overdue: number; dueToday: number; upcoming: number; unscheduled: number; completed: number };
export function buildContactRelationshipSnapshot(contacts: ContactInsightRow[], properties: PropertyInsightRow[], tasks: TaskInsightRow[], financials: FinancialInsightRow[]): { total: number; connected: number; unlinked: number; explicitLinks: number; roles: Array<{ name: string; count: number }>; topConnections: Array<{ id: string; name: string; role: string; roles: string[]; linkedRecordCount: number }> };
