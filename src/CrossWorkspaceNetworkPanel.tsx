import {useMemo,useState} from "react";
import {ArrowUpRight,GitBranch,Network,Route,Search,TriangleAlert} from "lucide-react";
import {buildCrossWorkspaceNetwork,findCrossWorkspaceNetworkPath} from "./lib/cross-workspace-network.mjs";
type Contact={id:string;name:string;role?:string;roles?:string[];customRoles?:string};
type Workspace={id:string;title:string;module:string;status?:string;primaryContactId?:string;moduleData?:Record<string,string>;contact?:string};
type Task={id:string;title:string;propertyId?:string;contactId?:string;followUpContactIds?:string[];module?:string;status?:string};
type Financial={id:string;propertyId?:string;reference?:string;type?:string;contactId?:string;module?:string};
type Risk={id:string;title:string;propertyId?:string;contactId?:string;module?:string;status?:string};
type Approval={id:string;title:string;propertyId?:string;contactId?:string;module?:string;status?:string};
type Document={id:string;propertyId?:string;name:string;contactId?:string;module?:string};
type Props={contacts:Contact[];properties:Workspace[];tasks:Task[];financials:Financial[];risks:Risk[];approvals:Approval[];documents:Document[];onOpenWorkspace:(name:string)=>void};
const clean=(value:unknown)=>String(value??"").trim();
const title=(value:unknown)=>clean(value).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const kindTitle=(kind:string)=>({contact:"Contact",workspace_record:"Workspace record",task:"Task",financial:"Financial record",risk:"Risk",approval:"Approval",document:"Document"} as Record<string,string>)[kind]||title(kind);
export default function CrossWorkspaceNetworkPanel(props:Props){
 const graph=useMemo(()=>buildCrossWorkspaceNetwork(props as any),[props.contacts,props.properties,props.tasks,props.financials,props.risks,props.approvals,props.documents]);
 const [query,setQuery]=useState("");
 const [kind,setKind]=useState("all");
 const [from,setFrom]=useState("");
 const [to,setTo]=useState("");
 const [direction,setDirection]=useState("either");
 const [path,setPath]=useState<ReturnType<typeof findCrossWorkspaceNetworkPath>|null>(null);
 const [searched,setSearched]=useState(false);
 const filtered=graph.nodes.filter(node=>(kind==="all"||node.kind===kind)&&[node.label,node.kind,node.workspace,node.recordId,(node.roles||[]).join(" "),node.status].map(clean).join(" ").toLowerCase().includes(query.toLowerCase()));
 const edgesByNode=new Map<string,number>();
 for(const edge of graph.edges){edgesByNode.set(edge.from,(edgesByNode.get(edge.from)||0)+1);edgesByNode.set(edge.to,(edgesByNode.get(edge.to)||0)+1);}
 const runPath=()=>{setPath(findCrossWorkspaceNetworkPath(graph,from,to,{direction:direction as "outbound"|"either"}));setSearched(true);};
 const labelFor=(id:string)=>graph.nodes.find(n=>n.id===id)?.label||id;
 const open=(node:any)=>{if(node.kind==="workspace_record"&&node.workspace)props.onOpenWorkspace(node.workspace);else if(node.workspace)props.onOpenWorkspace(node.workspace);};
 return <section className="data-panel ax-cross-network" aria-label="Cross-workspace entity network">
  <div className="section-heading">
   <div><span className="section-kicker">CROSS-WORKSPACE ENTITY NETWORK</span><h2>Connected records across AXIVESTRA</h2><p>A read-only graph of saved contacts, workspace records, tasks, financials, risks, approvals and documents. Links are created only from explicit ID references.</p></div>
   <Network size={20}/>
  </div>
  <div className="ax-cross-network-metrics">
   <article><Network size={16}/><strong>{graph.summary.nodeCount}</strong><span>Record nodes</span></article>
   <article><GitBranch size={16}/><strong>{graph.summary.edgeCount}</strong><span>Explicit ID links</span></article>
   <article><TriangleAlert size={16}/><strong>{graph.summary.unresolvedReferences}</strong><span>Unresolved references</span></article>
   <article><Route size={16}/><strong>{graph.summary.connectedComponents}</strong><span>Connected components</span></article>
  </div>
  <div className="ax-cross-network-grid">
   <section className="ax-cross-network-panel">
    <div className="section-heading"><div><h3>Explore the record graph</h3><p>Filter by record type or search visible labels.</p></div></div>
    <div className="ax-cross-network-controls">
     <label className="search-box"><Search size={15}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search records, workspace or contact…" aria-label="Search graph nodes"/></label>
     <select value={kind} onChange={e=>setKind(e.target.value)} aria-label="Filter by node type"><option value="all">All record types</option>{Object.keys(graph.summary.nodeCounts).sort().map(value=><option key={value} value={value}>{kindTitle(value)}</option>)}</select>
    </div>
    <div className="ax-cross-network-list">
     {filtered.map(node=><article key={node.id}>
      <div className="ax-cross-network-node-icon">{kindTitle(node.kind).slice(0,1)}</div>
      <div className="ax-cross-network-node-main"><strong>{node.label}</strong><small>{kindTitle(node.kind)}{node.workspace?" · "+node.workspace:""}{node.status?" · "+title(node.status):""}</small><small>ID: {node.recordId} · {edgesByNode.get(node.id)||0} links</small>{node.roles?.length>0&&<small>Roles: {node.roles.join(", ")}</small>}</div>
      {node.workspace&&<button type="button" className="text-button" onClick={()=>open(node)}>Open workspace <ArrowUpRight size={14}/></button>}
     </article>)}
     {filtered.length===0&&<p className="ax-relationship-unlinked">No records match this filter.</p>}
    </div>
    <div className="ax-cross-network-types">
     {Object.entries(graph.summary.nodeCounts).sort((a,b)=>a[0].localeCompare(b[0])).map(([nodeKind,count])=><span key={nodeKind}>{kindTitle(nodeKind)} <b>{count}</b></span>)}
    </div>
   </section>
   <section className="ax-cross-network-panel">
    <div className="section-heading"><div><h3>Find a connection path</h3><p>Follow saved ID links. Either-direction search is read-only and does not infer a legal or ownership relationship.</p></div></div>
    <form className="ax-capital-form" onSubmit={e=>{e.preventDefault();runPath();}}>
     <label>From record<select required value={from} onChange={e=>{setFrom(e.target.value);setSearched(false);setPath(null);}}><option value="">Select a record</option>{graph.nodes.map(node=><option key={node.id} value={node.id}>{node.label} · {kindTitle(node.kind)}</option>)}</select></label>
     <label>To record<select required value={to} onChange={e=>{setTo(e.target.value);setSearched(false);setPath(null);}}><option value="">Select a record</option>{graph.nodes.map(node=><option key={node.id} value={node.id}>{node.label} · {kindTitle(node.kind)}</option>)}</select></label>
     <label>Traversal direction<select value={direction} onChange={e=>setDirection(e.target.value)}><option value="either">Traverse either direction</option><option value="outbound">Follow saved relationship direction</option></select></label>
     <button className="primary-button" type="submit" disabled={!from||!to}>Find record connection</button>
    </form>
    {path&&<div className="ax-cross-network-path"><strong>Connection found · {path.hops} hop(s)</strong><div className="ax-cross-network-path-nodes">{path.nodes.map((node,index)=><span key={node.id}>{node.label}{index<path.nodes.length-1&&<b> → </b>}</span>)}</div>{path.edges.map((edge,index)=><article key={edge.id}><strong>{title(edge.relationType)}</strong><small>{labelFor(edge.from)} → {labelFor(edge.to)} · {edge.sourceKind} · {edge.sourceField}</small><small>Source record ID: {edge.sourceRecordId}</small></article>)}</div>}
    {searched&&!path&&<p className="ax-relationship-unlinked">No explicit connection was found under the selected direction. Missing references or same-name labels are not treated as links.</p>}
    {graph.unresolved.length>0&&<div className="ax-cross-network-warning"><strong><TriangleAlert size={15}/> Unresolved ID references ({graph.unresolved.length})</strong>{graph.unresolved.slice(0,12).map((item,index)=><small key={item.collection+item.recordId+item.referenceId+index}>{item.collection} #{item.recordId}: {item.referenceType} → {item.referenceId}</small>)}{graph.unresolved.length>12&&<small>And {graph.unresolved.length-12} more unresolved references.</small>}</div>}
   </section>
  </div>
  <p className="ax-relationship-footnote">{graph.provenance} This is a navigation and data-quality view. It does not assert legal ownership, beneficial ownership, authority or verified counterparty status.</p>
 </section>;
}
