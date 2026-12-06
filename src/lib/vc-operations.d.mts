export const VC_FUND_STATUSES: readonly string[];
export const VC_COMMITMENT_STATUSES: readonly string[];
export const VC_CALL_STATUSES: readonly string[];
export const VC_DISTRIBUTION_TYPES: readonly string[];
export const VC_DISTRIBUTION_STATUSES: readonly string[];
export const VC_NAV_BASES: readonly string[];
export function validateVCFundProfile(input: Record<string, any>, records?: Array<Record<string, any>>): string[];
export function validateVCCommitment(input: Record<string, any>, records?: Array<Record<string, any>>): string[];
export function getVCCommitmentAvailability(records?: Array<Record<string, any>>, commitmentId?: string): {commitmentAmount:number;calledAmount:number;uncalledAmount:number;paidInAmount:number;outstandingCallAmount:number};
export function validateVCCapitalCall(input: Record<string, any>, records?: Array<Record<string, any>>): string[];
export function validateVCCallPayment(input: Record<string, any>, records?: Array<Record<string, any>>): string[];
export function validateVCDistribution(input: Record<string, any>, records?: Array<Record<string, any>>): string[];
export function validateVCFundNAV(input: Record<string, any>, records?: Array<Record<string, any>>): string[];
export function summarizeVCFund(records?: Array<Record<string, any>>, fundEntityId?: string): {
 currency:string;targetSize:number;commitmentCount:number;lpCount:number;committedCapital:number;calledCapital:number;
 paidInCapital:number;uncalledCommitment:number;outstandingCalls:number;paidDistributions:number;
 dpi:number|null;latestNAV:number|null;navDate:string;rvpi:number|null;tvpi:number|null;currencyMismatchCount:number;
};
export function summarizeVCOperations(records?: Array<Record<string, any>>): {fundCount:number;totalFundsTarget:number;funds:Array<{profile:Record<string, any>;summary:ReturnType<typeof summarizeVCFund>}>};
