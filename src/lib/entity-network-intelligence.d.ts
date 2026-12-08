export type EntityNetworkStatus="unverified"|"verified"|"disputed"|"rejected";
export interface EntityNetworkRelationship extends Record<string,unknown> {
 id:string;kind:"relationship";fromEntityId:string;toEntityId:string;relationshipType:string;
 verificationStatus?:EntityNetworkStatus;sourceName?:string;sourceUrl?:string;evidenceRef?:string;
 effectiveFrom?:string;effectiveTo?:string;notes?:string;
}
export interface EntityNetworkEntity extends Record<string,unknown> {id:string;kind:"entity";name?:string;legalName?:string;}
export interface EntityNetworkPath {
 nodes:Array<{id:string;name:string}>;
 edges:Array<{id:string;relationshipType:string;verificationStatus:EntityNetworkStatus;sourceName:string;sourceUrl:string;evidenceRef:string}>;
 hops:number;asOf:string;
}
export const ENTITY_NETWORK_RELATIONSHIP_TYPES:readonly string[];
export const ENTITY_NETWORK_STATUSES:readonly EntityNetworkStatus[];
export function validateEntityNetworkRelationship(input:Partial<EntityNetworkRelationship>,records?:Array<Record<string,unknown>>):string[];
export function isEntityNetworkRelationshipActive(edge:Partial<EntityNetworkRelationship>,asOf:string):boolean;
export function summarizeEntityNetwork(records?:Array<Record<string,unknown>>,options?:{asOf?:string}):{
 asOf:string;nodeCount:number;relationshipCount:number;verified:number;unverified:number;disputed:number;rejected:number;
 active:number;inactive:number;missingEvidence:number;unresolved:number;isolatedEntities:number;connectedComponents:number;
 relationshipTypes:Array<{type:string;count:number}>;
 mostConnected:Array<{id:string;name:string;degree:number;inDegree:number;outDegree:number}>;
 cycles:Array<Array<{id:string;name:string}>>;provenance:string;
};
export function findEntityNetworkPath(records:Record<string,unknown>[],fromEntityId:string,toEntityId:string,options?:{asOf?:string;includeUnverified?:boolean;direction?:"outbound"|"either";maxDepth?:number}):EntityNetworkPath|null;
export function findOwnershipControlCycles(records?:Array<Record<string,unknown>>,options?:{asOf?:string}):Array<Array<{id:string;name:string}>>;
export function findDuplicateEntityNetworkRelationships(proposed:Partial<EntityNetworkRelationship>,records?:Array<Record<string,unknown>>):Array<{id:string;verificationStatus:EntityNetworkStatus;sourceName:string;evidenceRef:string}>;
