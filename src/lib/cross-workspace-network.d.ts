export type CrossWorkspaceNodeKind="contact"|"workspace_record"|"task"|"financial"|"risk"|"approval"|"document";
export interface CrossWorkspaceNode {id:string;kind:CrossWorkspaceNodeKind;recordId:string;label:string;workspace?:string;status?:string;roles?:string[];sourceField:string;}
export interface CrossWorkspaceEdge {id:string;from:string;to:string;relationType:string;sourceKind:string;sourceRecordId:string;workspace:string;sourceField:string;basis:"explicit_saved_id";}
export interface CrossWorkspaceInput {
 contacts?:Array<Record<string,unknown>>;
 properties?:Array<Record<string,unknown>>;
 tasks?:Array<Record<string,unknown>>;
 financials?:Array<Record<string,unknown>>;
 risks?:Array<Record<string,unknown>>;
 approvals?:Array<Record<string,unknown>>;
 documents?:Array<Record<string,unknown>>;
}
export interface CrossWorkspaceGraph {
 nodes:CrossWorkspaceNode[];edges:CrossWorkspaceEdge[];
 unresolved:Array<{collection:string;recordId:string;referenceType:string;referenceId:string}>;
 summary:{nodeCount:number;edgeCount:number;connectedComponents:number;isolatedNodes:number;unresolvedReferences:number;nodeCounts:Record<string,number>;edgeCounts:Array<{relationType:string;count:number}>};
 provenance:string;
}
export function buildCrossWorkspaceNetwork(input?:CrossWorkspaceInput):CrossWorkspaceGraph;
export function findCrossWorkspaceNetworkPath(graph:CrossWorkspaceGraph,fromNodeId:string,toNodeId:string,options?:{direction?:"outbound"|"either";maxDepth?:number}):{nodes:CrossWorkspaceNode[];edges:Array<CrossWorkspaceEdge&{traversal:"forward"|"reverse"}>;hops:number;direction:"outbound"|"either"}|null;
