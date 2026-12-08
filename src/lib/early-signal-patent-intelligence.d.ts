export type DiscoveryRecord = Record<string, unknown> & {id:string;kind:string};
export type ResearchCandidate = {
  provider:string;signalType:string;title:string;externalId:string;sourceName:string;sourceUrl:string;
  observedAt:string;publicationYear:number|null;publicationDate?:string;authors:string[];
  containerTitle?:string;journal?:string;summary:string;status:string;
};
export type DiscoveryProviderStatus = {provider:string;ok:boolean;count:number;error:string};
export type PublicResearchResult = {query:string;results:ResearchCandidate[];providers:DiscoveryProviderStatus[];retrievedAt:string;notice:string};
export type PatentSearchLink = {provider:string;url:string;mode:string};
export const EARLY_SIGNAL_TYPES: readonly string[];
export const EARLY_SIGNAL_STATUSES: readonly string[];
export const PATENT_LEGAL_STATUSES: readonly string[];
export const PATENT_EVENT_TYPES: readonly string[];
export const DISCOVERY_SOURCE_CATALOG: readonly {id:string;name:string;kind:string;access:string;auth:string;automated:string;licence:string;url:string}[];
export function validateEarlySignal(input:Record<string,unknown>,records?:DiscoveryRecord[]):string[];
export function validatePatentRecord(input:Record<string,unknown>,records?:DiscoveryRecord[]):string[];
export function validatePatentEvent(input:Record<string,unknown>,records?:DiscoveryRecord[]):string[];
export function normalizeCrossrefWorks(payload?:Record<string,unknown>):ResearchCandidate[];
export function normalizeEuropePmcResults(payload?:Record<string,unknown>):ResearchCandidate[];
export function searchPublicResearch(query:string,options?:{fetchImpl?:typeof fetch;limit?:number;mailto?:string}):Promise<PublicResearchResult>;
export function buildPatentSearchLinks(query:string):PatentSearchLink[];
export function findEarlySignalDuplicates(proposed:Record<string,unknown>,records?:DiscoveryRecord[]):Array<{id:string;title:string;signalType:string;sourceName:string}>;
export function summarizeEarlySignalIntelligence(records?:DiscoveryRecord[]):{
 signalCount:number;unreviewedSignals:number;watchedSignals:number;confirmedSignals:number;patentCount:number;patentsWithUnknownStatus:number;patentEvents:number;
 signalsByType:Array<{signalType:string;count:number}>;provenance:string
};
