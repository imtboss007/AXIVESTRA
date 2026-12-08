export const FINANCIAL_PERIOD_TYPES: readonly ("actual" | "forecast")[];
export const FINANCIAL_AMOUNT_FIELDS: readonly string[];
export const DILIGENCE_CATEGORIES: readonly string[];
export const DILIGENCE_STATUSES: readonly ("requested" | "received" | "under_review" | "verified" | "issue" | "waived")[];
export const DILIGENCE_PRIORITIES: readonly ("low" | "normal" | "high" | "critical")[];
export type FinancialSnapshotAssessment = {
  currency: string;
  grossProfit: number | null;
  grossMarginPercent: number | null;
  ebitdaMarginPercent: number | null;
  netMarginPercent: number | null;
  runwayMonths: number | null;
  debtToAssetsRatio: number | null;
};
export function validateFinancialSnapshot(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): string[];
export function assessFinancialSnapshot(snapshot?: Record<string, unknown>): FinancialSnapshotAssessment;
export function findFinancialSnapshot(records: Array<Record<string, unknown>>, input: Record<string, unknown>): Record<string, unknown> | null;
export function validateDiligenceItem(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): string[];
export function summarizeDueDiligence(records?: Array<Record<string, unknown>>, today?: string): {
  total: number; open: number; overdue: number; dueToday: number;
  requested: number; received: number; under_review: number; verified: number; issue: number; waived: number;
};
