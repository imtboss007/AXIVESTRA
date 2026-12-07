const clean=value=>String(value??"").trim();
const listIds=value=>{
 const raw=clean(value);if(!raw)return [];
 try{const parsed=JSON.parse(raw);if(Array.isArray(parsed))return [...new Set(parsed.map(clean).filter(Boolean))];}catch{}
 return [...new Set(raw.split(/[,;\n]+/).map(clean).filter(Boolean))];
};
const key=(kind,id)=>kind+":"+encodeURIComponent(clean(id));
const addNode=(map,node)=>{
 if(!node.id||map.has(node.id))return;
 map.set(node.id,node);
};
const addEdge=(map,from,to,relationType,sourceKind,sourceRecordId,workspace="",sourceField="")=>{
 if(!from||!to)return;
 const id=[from,to,relationType,sourceKind,sourceRecordId,sourceField].join("|");
 if(map.has(id))return;
 map.set(id,{id,from,to,relationType,sourceKind,sourceRecordId:String(sourceRecordId||""),workspace:String(workspace||""),sourceField:String(sourceField||""),basis:"explicit_saved_id"});
};
const titleOf=row=>clean(row?.title||row?.name||row?.reference||row?.id||"Untitled record");
function addPropertyNode(nodes,record){
 const id=key("workspace",record.id);
 addNode(nodes,{id,kind:"workspace_record",recordId:clean(record.id),label:titleOf(record),workspace:clean(record.module),status:clean(record.status),moduleType:clean(record.module),sourceField:"properties.id"});
 return id;
}
function connectPropertyReference(nodes,edges,unresolved,propertiesById,record,kind,relation,collectionName){
 const ref=clean(record?.propertyId);
 if(!ref)return;
 const propertyNodeId=propertiesById.get(ref);
 if(!propertyNodeId){unresolved.push({collection:collectionName,recordId:clean(record?.id),referenceType:"propertyId",referenceId:ref});return;}
 addEdge(edges,propertyNodeId,key(kind,record.id),relation,collectionName,record.id,record.module,"propertyId");
}
function connectContact(nodes,edges,unresolved,contactsById,sourceNodeId,contactId,relation,sourceKind,sourceRecordId,workspace,sourceField){
 const id=clean(contactId);if(!id)return;
 const contactNodeId=contactsById.get(id);
 if(!contactNodeId){unresolved.push({collection:sourceKind,recordId:clean(sourceRecordId),referenceType:"contactId",referenceId:id});return;}
 addEdge(edges,contactNodeId,sourceNodeId,relation,sourceKind,sourceRecordId,workspace,sourceField);
}

/**
 * Read-only graph over workspace collections, built only from persisted stable IDs.
 * Names and display strings are labels, never join keys.
 */
export function buildCrossWorkspaceNetwork(input={}){
 const contacts=Array.isArray(input.contacts)?input.contacts:[];
 const properties=Array.isArray(input.properties)?input.properties:[];
 const tasks=Array.isArray(input.tasks)?input.tasks:[];
 const financials=Array.isArray(input.financials)?input.financials:[];
 const risks=Array.isArray(input.risks)?input.risks:[];
 const approvals=Array.isArray(input.approvals)?input.approvals:[];
 const documents=Array.isArray(input.documents)?input.documents:[];
 const nodes=new Map(),edges=new Map(),unresolved=[];
 const contactsById=new Map();
 for(const person of contacts){
  if(!person?.id)continue;
  const id=clean(person.id);
  if(!id||contactsById.has(id))continue;
  const nodeId=key("contact",id);contactsById.set(id,nodeId);
  addNode(nodes,{id:nodeId,kind:"contact",recordId:id,label:clean(person.name)||"Unnamed contact",roles:[...new Set([...(Array.isArray(person.roles)?person.roles:[]),clean(person.role),...clean(person.customRoles).split(",")].map(clean).filter(Boolean))],sourceField:"contacts.id"});
 }
 const propertiesById=new Map();
 for(const record of properties){
  if(!record?.id)continue;
  const id=clean(record.id);if(!id||propertiesById.has(id))continue;
  propertiesById.set(id,addPropertyNode(nodes,record));
 }
 for(const record of properties){
  if(!record?.id)continue;
  const source=propertiesById.get(clean(record.id));
  const data=record.moduleData&&typeof record.moduleData==="object"?record.moduleData:{};
  connectContact(nodes,edges,unresolved,contactsById,source,record.primaryContactId,"primary_contact_for","properties",record.id,record.module,"primaryContactId");
  for(const id of listIds(data.__linkedContactIds))connectContact(nodes,edges,unresolved,contactsById,source,id,"linked_participant_in","properties",record.id,record.module,"moduleData.__linkedContactIds");
  for(const id of listIds(data.__followUpContactIds))connectContact(nodes,edges,unresolved,contactsById,source,id,"follow_up_contact_for","properties",record.id,record.module,"moduleData.__followUpContactIds");
  for(const [field,value] of Object.entries(data)){
   if(!field.startsWith("__contact_"))continue;
   const relation=field.slice("__contact_".length).replace(/([A-Z])/g," $1").replace(/[_-]+/g," ").trim();
   connectContact(nodes,edges,unresolved,contactsById,source,value,relation||"related_contact_to","properties",record.id,record.module,"moduleData."+field);
  }
 }
 const collections=[
  ["task","tasks",tasks,"task_for_record","task_contact","follow_up_contact_for"],
  ["financial","financials",financials,"financial_entry_for_record","financial_counterparty",""],
  ["risk","risks",risks,"risk_for_record","risk_contact",""],
  ["approval","approvals",approvals,"approval_for_record","approval_contact",""],
  ["document","documents",documents,"document_for_record","document_contact",""]
 ];
 for(const [kind,collectionName,collection,propertyRelation,contactRelation,followRelation] of collections){
  for(const record of collection){
   if(!record?.id)continue;
   const id=clean(record.id);if(!id)continue;
   const nodeId=key(kind,id);
   const label=titleOf(record);
   const workspace=clean(record.module)||clean(properties.find(x=>clean(x.id)===clean(record.propertyId))?.module);
   addNode(nodes,{id:nodeId,kind,recordId:id,label,workspace,status:clean(record.status||record.state),sourceField:collectionName+".id"});
   connectPropertyReference(nodes,edges,unresolved,propertiesById,record,kind,propertyRelation,collectionName);
   connectContact(nodes,edges,unresolved,contactsById,nodeId,record.contactId,contactRelation,collectionName,id,workspace,"contactId");
   if(kind==="task")for(const contactId of Array.isArray(record.followUpContactIds)?record.followUpContactIds:[])connectContact(nodes,edges,unresolved,contactsById,nodeId,contactId,followRelation,collectionName,id,workspace,"followUpContactIds");
  }
 }
 const nodeList=[...nodes.values()].sort((a,b)=>a.kind.localeCompare(b.kind)||a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
 const edgeList=[...edges.values()].sort((a,b)=>a.workspace.localeCompare(b.workspace)||a.relationType.localeCompare(b.relationType)||a.id.localeCompare(b.id));
 const byId=new Map(nodeList.map(n=>[n.id,n]));
 const adjacency=new Map(nodeList.map(n=>[n.id,new Set()]));
 for(const edge of edgeList){
  if(!byId.has(edge.from)||!byId.has(edge.to))continue;
  adjacency.get(edge.from).add(edge.to);adjacency.get(edge.to).add(edge.from);
 }
 const visited=new Set();let components=0;
 for(const node of nodeList){if(visited.has(node.id))continue;components++;const stack=[node.id];visited.add(node.id);while(stack.length){const current=stack.pop();for(const next of adjacency.get(current)||[])if(!visited.has(next)){visited.add(next);stack.push(next);}}}
 const nodeCounts=Object.fromEntries([...new Set(nodeList.map(n=>n.kind))].sort().map(kind=>[kind,nodeList.filter(n=>n.kind===kind).length]));
 const edgeCounts=new Map();for(const edge of edgeList)edgeCounts.set(edge.relationType,(edgeCounts.get(edge.relationType)||0)+1);
 return {
  nodes:nodeList,edges:edgeList,unresolved,
  summary:{nodeCount:nodeList.length,edgeCount:edgeList.length,connectedComponents:components,isolatedNodes:nodeList.filter(n=>(adjacency.get(n.id)||new Set()).size===0).length,unresolvedReferences:unresolved.length,nodeCounts,edgeCounts:[...edgeCounts.entries()].map(([relationType,count])=>({relationType,count})).sort((a,b)=>b.count-a.count||a.relationType.localeCompare(b.relationType))},
  provenance:"Read-only graph derived exclusively from stored IDs and explicit reference fields. Display names and text are labels only; no fuzzy matching or legal/ownership inference is performed."
 };
}
export function findCrossWorkspaceNetworkPath(graph,fromNodeId,toNodeId,options={}){
 const nodes=Array.isArray(graph?.nodes)?graph.nodes:[];
 const edges=Array.isArray(graph?.edges)?graph.edges:[];
 const from=clean(fromNodeId),to=clean(toNodeId);
 const byId=new Map(nodes.map(n=>[n.id,n]));
 if(!byId.has(from)||!byId.has(to))return null;
 if(from===to)return {nodes:[byId.get(from)],edges:[],hops:0,direction:options.direction||"either"};
 const direction=options.direction==="outbound"?"outbound":"either";
 const adjacency=new Map(nodes.map(n=>[n.id,[]]));
 for(const edge of edges){
  if(!byId.has(edge.from)||!byId.has(edge.to))continue;
  adjacency.get(edge.from).push({edge,to:edge.to});
  if(direction==="either")adjacency.get(edge.to).push({edge,to:edge.from,reverse:true});
 }
 for(const list of adjacency.values())list.sort((a,b)=>a.to.localeCompare(b.to)||a.edge.relationType.localeCompare(b.edge.relationType)||a.edge.id.localeCompare(b.edge.id));
 const queue=[from],seen=new Set([from]),parent=new Map();
 const maxDepth=Math.max(1,Math.min(50,Number(options.maxDepth)||20));
 while(queue.length){
  const current=queue.shift(),depth=parent.has(current)?parent.get(current).depth:0;
  if(depth>=maxDepth)continue;
  for(const step of adjacency.get(current)||[]){
   if(seen.has(step.to))continue;
   seen.add(step.to);parent.set(step.to,{from:current,edge:step.edge,reverse:Boolean(step.reverse),depth:depth+1});
   if(step.to===to){
    const route=[];let cursor=to;
    while(cursor!==from){const item=parent.get(cursor);route.push({edge:item.edge,reverse:item.reverse});cursor=item.from;}
    route.reverse();const ids=[from];let nodeCursor=from;
    const pathEdges=route.map(item=>{const next=item.reverse?item.edge.from:item.edge.to;nodeCursor=next;ids.push(next);return {...item.edge,traversal:item.reverse?"reverse":"forward"};});
    return {nodes:ids.map(id=>byId.get(id)),edges:pathEdges,hops:pathEdges.length,direction};
   }
   queue.push(step.to);
  }
 }
 return null;
}
