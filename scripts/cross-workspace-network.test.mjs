import assert from "node:assert/strict";
import {buildCrossWorkspaceNetwork,findCrossWorkspaceNetworkPath} from "../src/lib/cross-workspace-network.mjs";
const input={
 contacts:[
  {id:"person-1",name:"Alex Morgan",role:"Investor",roles:["Advisor"]},
  {id:"person-2",name:"Alex Morgan",role:"Lender"}
 ],
 properties:[
  {id:"deal-1",title:"Commercial site",module:"Commercial Land",primaryContactId:"person-1",moduleData:{__contact_seller:"person-2",__linkedContactIds:'["person-1"]',__followUpContactIds:"person-2"}},
  {id:"deal-2",title:"Loan file",module:"Property Loans",contact:"Alex Morgan",moduleData:{__contact_manager:"missing-person"}}
 ],
 tasks:[{id:"task-1",title:"Due diligence call",propertyId:"deal-1",contactId:"person-1",followUpContactIds:["person-2"]}],
 financials:[{id:"txn-1",propertyId:"deal-1",reference:"Receipt 001",contactId:"person-2"}],
 risks:[{id:"risk-1",propertyId:"deal-1",title:"Title check",contactId:"person-1"}],
 approvals:[{id:"approval-1",propertyId:"deal-1",title:"Purchase approval",contactId:"person-2"}],
 documents:[{id:"doc-1",propertyId:"deal-1",name:"Sale deed",contactId:"person-1"}]
};
const graph=buildCrossWorkspaceNetwork(input);
assert.equal(graph.summary.nodeCount,9);
assert.equal(graph.summary.edgeCount,15);
assert.equal(graph.summary.nodeCounts.contact,2);
assert.equal(graph.summary.nodeCounts.workspace_record,2);
assert.equal(graph.summary.nodeCounts.task,1);
assert.equal(graph.summary.nodeCounts.financial,1);
assert.equal(graph.summary.nodeCounts.risk,1);
assert.equal(graph.summary.nodeCounts.approval,1);
assert.equal(graph.summary.nodeCounts.document,1);
assert.equal(graph.summary.unresolvedReferences,1);
assert.ok(graph.unresolved.some(x=>x.referenceId==="missing-person"));
assert.equal(graph.nodes.filter(x=>x.label==="Alex Morgan").length,2,"duplicate display names remain separate stable contact nodes");
assert.equal(graph.edges.some(x=>x.relationType==="primary_contact_for"&&x.from==="contact:person-1"&&x.to==="workspace:deal-1"),true);
assert.equal(graph.edges.some(x=>x.relationType==="document_for_record"&&x.from==="workspace:deal-1"&&x.to==="document:doc-1"),true);
assert.equal(graph.edges.some(x=>x.relationType==="seller"&&x.from==="contact:person-2"&&x.to==="workspace:deal-1"),true);
assert.equal(graph.edges.some(x=>x.relationType==="task_for_record"&&x.from==="workspace:deal-1"&&x.to==="task:task-1"),true);
assert.equal(graph.edges.some(x=>x.to==="workspace:deal-2"&&x.from==="contact:person-1"),false,"matching contact display text is not a relationship");
const contactToDoc=findCrossWorkspaceNetworkPath(graph,"contact:person-2","document:doc-1",{direction:"either"});
assert.equal(contactToDoc.hops,2);
assert.deepEqual(contactToDoc.nodes.map(x=>x.id),["contact:person-2","workspace:deal-1","document:doc-1"]);
assert.equal(findCrossWorkspaceNetworkPath(graph,"contact:person-2","document:doc-1",{direction:"outbound"}),null,"outbound mode respects relationship direction");
const forward=findCrossWorkspaceNetworkPath(graph,"workspace:deal-1","document:doc-1",{direction:"outbound"});
assert.equal(forward.hops,1);
assert.equal(forward.edges[0].traversal,"forward");
const reverse=findCrossWorkspaceNetworkPath(graph,"document:doc-1","workspace:deal-1",{direction:"either"});
assert.equal(reverse.edges[0].traversal,"reverse");
assert.equal(findCrossWorkspaceNetworkPath(graph,"missing","document:doc-1"),null);
assert.equal(findCrossWorkspaceNetworkPath(graph,"contact:person-1","contact:person-1").hops,0);
const orphan=buildCrossWorkspaceNetwork({properties:[{id:"p1",title:"Property"}],tasks:[{id:"t1",title:"Task",propertyId:"missing-property"}]});
assert.equal(orphan.summary.unresolvedReferences,1,"unresolved property references are surfaced");
assert.equal(orphan.summary.connectedComponents,2);
assert.equal(orphan.summary.isolatedNodes,2);
const empty=buildCrossWorkspaceNetwork();
assert.equal(empty.summary.nodeCount,0);
assert.equal(empty.summary.edgeCount,0);
assert.equal(empty.summary.connectedComponents,0);
console.log("Cross-workspace network tests passed.");
