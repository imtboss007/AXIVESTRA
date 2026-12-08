export type AlertCategory="portfolio_change"|"investment_round"|"acquisition_exit"|"patent_activity"|"research_publication"|"grant_deadline"|"public_filing"|"product_launch"|"regulatory_update"|"market_event"|"thesis_change"|"other";
export type AlertFrequency="manual"|"daily"|"weekly";
export type AlertSeverity="info"|"watch"|"important";
export interface AlertRule {id:string;name:string;category:AlertCategory;frequency:AlertFrequency;enabled:boolean;entityId?:string;keyword?:string;sourceAllowlist?:string[];}
export interface AlertEvent {id:string;category:AlertCategory;title:string;observedAt:string;sourceUrl:string;sourceName:string;evidenceRef:string;entityId?:string;summary?:string;externalId?:string;severity?:AlertSeverity;}
export interface AlertHistory {id:string;ruleId:string;eventId:string;category:AlertCategory;title:string;severity:AlertSeverity;observedAt:string;sourceName:string;sourceUrl:string;evidenceRef:string;entityId:string;fingerprint:string;status:"pending_review"|"acknowledged"|"dismissed";createdAt:string;}
export const ALERT_CATEGORIES:readonly AlertCategory[];
export const ALERT_FREQUENCIES:readonly AlertFrequency[];
export const ALERT_SEVERITIES:readonly AlertSeverity[];
export function validateAlertRule(rule:Partial<AlertRule>):string[];
export function validateAlertEvent(event:Partial<AlertEvent>):string[];
export function alertFingerprint(event:AlertEvent):string;
export function evaluateAlertRules(events:AlertEvent[],rules:AlertRule[],history?:AlertHistory[],options?:{now?:string}):{alerts:AlertHistory[];suppressed:Array<{ruleId:string;eventId:string;reason:string}>;errors:Array<{ruleId?:string;eventId?:string;issues:string[]}>;evaluatedAt:string;notice:string};
export function summarizeAlertHistory(history?:AlertHistory[]):{total:number;pending_review:number;acknowledged:number;dismissed:number};
