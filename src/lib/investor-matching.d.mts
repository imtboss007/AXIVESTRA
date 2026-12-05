export type InvestorMatchFactor = { status: "match" | "partial" | "mismatch" | "unknown" | "verified"; weight: number; points: number; reason: string; missing?: string[] };
export type InvestorMatchResult = { investorId: string; investorName: string; startupId: string; startupName: string; score: number | null; coveragePercent: number; confidence: "high" | "medium" | "low"; status: "ranked" | "excluded" | "needs_review"; factors: InvestorMatchFactor[]; reasons: string[]; missing: string[]; exclusions: string[] };
export type InvestorMatchRecord = Record<string, unknown> & { id: string; kind: string };
export const INVESTOR_MATCH_WEIGHTS: Readonly<{ sector: 25; stage: 20; geography: 15; ticket: 20; technology: 10; evidence: 10 }>;
export const MATCH_DECISION_STATUSES: readonly ("shortlisted" | "not_a_fit" | "revisit" | "meeting_scheduled" | "passed")[];
export function validateInvestorMatchProfile(input: Record<string, unknown>, investors?: InvestorMatchRecord[]): string[];
export function validateMatchDecision(input: Record<string, unknown>, records?: InvestorMatchRecord[]): string[];
export function evaluateInvestorStartupMatch(records: InvestorMatchRecord[], investor: InvestorMatchRecord, startup: InvestorMatchRecord): InvestorMatchResult;
export function rankInvestorMatches(records: InvestorMatchRecord[], startupId: string): InvestorMatchResult[];
