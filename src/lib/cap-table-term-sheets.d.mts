export const CAP_TABLE_SECURITY_TYPES: readonly string[];
export const CAP_TABLE_HOLDER_TYPES: readonly string[];
export const CAP_TABLE_HOLDING_STATUSES: readonly string[];
export const TERM_SHEET_INSTRUMENT_TYPES: readonly string[];
export const TERM_SHEET_STATUSES: readonly string[];
export const TERM_SHEET_PARTICIPATION_TYPES: readonly string[];
export const TERM_SHEET_ANTI_DILUTION_TYPES: readonly string[];
export type CapTableSummary = {
  snapshotId: string; currency: string; totalFullyDilutedShares: number;
  holders: Array<{ holderName: string; holderType: string; shares: number; ownershipPercent: number | null; securities: string[] }>;
  holdingCount: number;
};
export type CapTableRoundResult = {
  currency: string; preMoneyValuation: number; investmentAmount: number; postMoneyValuation: number;
  existingFullyDilutedShares: number; pricePerShare: number; newShares: number;
  postMoneyFullyDilutedShares: number; newInvestorOwnershipPercent: number; existingHolderDilutionPercent: number;
};
export function validateCapTableSnapshot(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): string[];
export function validateCapTableHolding(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): string[];
export function summarizeCapTable(records?: Array<Record<string, unknown>>, snapshotId?: string): CapTableSummary;
export function validateCapTableRound(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): string[];
export function calculateCapTableRound(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): { issues: string[]; result: CapTableRoundResult | null };
export function validateTermSheet(input: Record<string, unknown>, records?: Array<Record<string, unknown>>): string[];
export function summarizeTermSheets(records?: Array<Record<string, unknown>>, companyEntityId?: string): Array<Record<string, unknown>>;

export function nextTermSheetRevision(records: Array<Record<string, unknown>>, input: Record<string, unknown>): number;
