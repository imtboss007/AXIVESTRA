import {useMemo,useState} from "react";
import type {FormEvent} from "react";
import {AlertTriangle,GitBranch,Network,Plus,Route,ShieldCheck,Users} from "lucide-react";
import {
 ENTITY_NETWORK_RELATIONSHIP_TYPES,
 findEntityNetworkPath,summarizeEntityNetwork,validateEntityNetworkRelationship
} from "./lib/entity-network-intelligence.mjs";
type Item=Record<string,any>&{id:string;kind:string};
type Props={records:Item[];onChange:(records:Item[])=>void;entities:Item[];companyRole?:string};
const clean=(value:unknown)=>String(value??"").trim();
const title=(value:unknown)=>clean(value).replace(/_/g," ").replace(/\b\w/g,char=>char.toUpperCase());
const today=()=>new Date().toISOString().slice(0,10);
const makeId=()=>globalThis.crypto?.randomUUID?.()||"net-"+Date.now().toString(36);
const emptyForm={fromEntityId:"",toEntityId:"",relationshipType:"owns",verificationStatus:"unverified",effectiveFrom:"",effectiveTo:"",sourceName:"",sourceUrl:"",evidenceRef:"",notes:""};
export default function EntityNetworkIntelligence({records,onChange,entities,companyRole}:Props){
 const [form,setForm]=useState(emptyForm);
 const [from,setFrom]=useState("");
 const [to,setTo]=useState("");
 const [includeUnverified,setIncludeUnverified]=useState(false);
 const [direction,setDirection]=useState("outbound");
 const [pathResult,setPathResult]=useState<ReturnType<typeof findEntityNetworkPath>|null>(null);
 const [pathSearched,setPathSearched]=useState(false);
 const [notice,setNotice]=useState("");
 const [filter,setFilter]=useState("");
 const readOnly=companyRole==="read_only";
 const canVerify=!companyRole||companyRole==="owner"||companyRole==="admin";
 const summary=useMemo(()=>summarizeEntityNetwork(records,{asOf:today()}),[records]);
 const relationships=useMemo(()=>records.filter(x=>x.kind==="relationship"),[records]);
 const filtered=relationships.filter(edge=>[edge.relationshipType,edge.verificationStatus,edge.sourceName,edge.evidenceRef,entities.find(x=>x.id===edge.fromEntityId)?.name,entities.find(x=>x.id===edge.toEntityId)?.name].map(clean).join(" ").toLowerCase().includes(filter.toLowerCase()));
 const entityName=(id:unknown)=>clean(entities.find(x=>x.id===String(id))?.name||entities.find(x=>x.id===String(id))?.legalName||id||"Unknown entity");
 const save=(event:FormEvent)=>{event.preventDefault();if(readOnly){setNotice("This workspace is read-only.");return;}if(form.verificationStatus==="verified"&&!canVerify){setNotice("Only an owner or admin can verify a relationship.");return;}const next={id:makeId(),kind:"relationship",...form,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),reviewedAt:form.verificationStatus==="verified"?new Date().toISOString():null};const issues=validateEntityNetworkRelationship(next as any,records as any);if(issues.length){setNotice(issues.join(" "));return;}const existing=records.find(x=>x.kind==="relationship"&&x.fromEntityId===next.fromEntityId&&x.toEntityId===next.toEntityId&&x.relationshipType===next.relationshipType&&x.effectiveFrom===next.effectiveFrom);if(existing){setNotice("This same directed relationship and effective start date already exists. Review the existing source record rather than creating a duplicate.");return;}onChange([...records,next]);setForm(emptyForm);setNotice("Relationship saved with its source, evidence locator and effective dates. It remains unverified until an authorised review.");};
 const review=(edge:Item,status:string)=>{if(status==="verified"&&!canVerify){setNotice("Only an owner or admin can verify a relationship.");return;}if(status==="verified"&&(!clean(edge.sourceName)||!clean(edge.evidenceRef)||(clean(edge.sourceUrl)&&!/^https:\/\//i.test(clean(edge.sourceUrl))))){setNotice("Add a source name, evidence locator and valid HTTPS URL (when supplied) before verification.");return;}onChange(records.map(x=>x.id===edge.id?{...x,verificationStatus:status,reviewedAt:new Date().toISOString(),reviewedBy:"Authorised workspace reviewer",updatedAt:new Date().toISOString()}:x));setNotice("Relationship review state updated. This is a workspace reviewer state, not an external legal determination.");};
 const runPath=()=>{try{setPathResult(findEntityNetworkPath(records as any,from,to,{asOf:today(),includeUnverified,direction:direction as "outbound"|"either"}));setPathSearched(true);setNotice("");}catch(e){setNotice(String((e as Error).message));}};
 return <div className="ax-capital-grid">
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Entity network intelligence</h2><p>Typed, directed links across saved Capital Intelligence entities, with dated evidence and human verification states.</p></div><Network size={20}/></div>
   <div className="ax-capital-control-grid">
    <div><strong>{summary.nodeCount}</strong><span>Entity nodes</span></div>
    <div><strong>{summary.relationshipCount}</strong><span>Recorded relationships</span></div>
    <div><strong>{summary.verified}</strong><span>Reviewer-verified links</span></div>
    <div><strong>{summary.disputed}</strong><span>Disputed links</span></div>
   </div>
   <div className="ax-capital-control-grid">
    <div><strong>{summary.unverified}</strong><span>Unverified links</span></div>
    <div><strong>{summary.isolatedEntities}</strong><span>Entities with no verified active links</span></div>
    <div><strong>{summary.connectedComponents}</strong><span>Verified network components</span></div>
    <div><strong>{summary.unresolved}</strong><span>Links with unresolved entity IDs</span></div>
   </div>
   {summary.missingEvidence>0&&<div className="ax-capital-warning"><strong>{summary.missingEvidence} relationship(s) need provenance attention</strong><p>Source name or evidence locator is missing. These links are not promoted to verified network paths.</p></div>}
   {summary.cycles.length>0&&<div className="ax-capital-warning"><strong><AlertTriangle size={15}/> Ownership / control cycles need review</strong>{summary.cycles.map((cycle,i)=><p key={i}>{cycle.map(x=>x.name).join(" → ")}</p>)}<small>Cycles are calculated from reviewer-verified, currently effective ownership/control-type edges only. A cycle is a data-quality signal, not a finding of unlawful control.</small></div>}
   <div className="section-heading"><div><h3>Most connected entities</h3><p>Degree counts only currently effective, verified relationship edges.</p></div><Users size={18}/></div>
   <div className="ax-capital-record-list">{summary.mostConnected.map(node=><article key={node.id}><div><strong>{node.name}</strong><small>{node.degree} verified links · {node.outDegree} outgoing · {node.inDegree} incoming · ID {node.id}</small></div></article>)}{summary.mostConnected.length===0&&<p className="ax-capital-empty">No verified active network links yet.</p>}</div>
   <div className="section-heading"><div><h3>Relationship types</h3><p>Counts include saved edges, regardless of verification status.</p></div><GitBranch size={18}/></div>
   <div className="ax-capital-record-list">{summary.relationshipTypes.map(row=><article key={row.type}><strong>{title(row.type)}</strong><small>{row.count} recorded</small></article>)}{summary.relationshipTypes.length===0&&<p className="ax-capital-empty">No relationship types recorded.</p>}</div>
  </section>
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Find a supported connection</h2><p>Shortest path uses verified, active edges by default. Optional unverified links are clearly distinguished.</p></div><Route size={20}/></div>
   <form className="ax-capital-form" onSubmit={e=>{e.preventDefault();runPath();}}>
    <label>Start entity<select required value={from} onChange={e=>{setFrom(e.target.value);setPathResult(null);setPathSearched(false);}}><option value="">Choose entity</option>{entities.map(x=><option key={x.id} value={x.id}>{clean(x.name||x.legalName)} · {x.id.slice(0,8)}</option>)}</select></label>
    <label>Destination entity<select required value={to} onChange={e=>{setTo(e.target.value);setPathResult(null);setPathSearched(false);}}><option value="">Choose entity</option>{entities.map(x=><option key={x.id} value={x.id}>{clean(x.name||x.legalName)} · {x.id.slice(0,8)}</option>)}</select></label>
    <label>Path direction<select value={direction} onChange={e=>setDirection(e.target.value)}><option value="outbound">Follow relationship direction</option><option value="either">Traverse either direction</option></select></label>
    <label className="ax-capital-check"><input type="checkbox" checked={includeUnverified} onChange={e=>setIncludeUnverified(e.target.checked)}/> Include unverified links (clearly labelled)</label>
    <button className="primary-button" type="submit" disabled={!from||!to||from===to}><Route size={15}/> Find shortest path</button>
   </form>
   {pathResult&&<div className="ax-capital-warning"><strong>Path found · {pathResult.hops} hop(s)</strong><p>{pathResult.nodes.map(x=>x.name).join(" → ")}</p>{pathResult.edges.map((edge,i)=><article key={edge.id}><strong>{title(edge.relationshipType)} · {title(edge.verificationStatus)}</strong><small>{pathResult.nodes[i].name} → {pathResult.nodes[i+1].name}</small><small>{edge.sourceName} · {edge.evidenceRef}</small>{edge.sourceUrl&&<small><a href={edge.sourceUrl} target="_blank" rel="noreferrer">Open source</a></small>}</article>)}</div>}
   {pathSearched&&pathResult===null&&<p className="ax-capital-empty">No supported path found under the selected direction, review-state and date filters. Missing links are not inferred.</p>}
  </section>
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Add a sourced relationship</h2><p>Each edge is directional and separately dated. Do not use a name match as an identity link.</p></div><Plus size={20}/></div>
   <form className="ax-capital-form" onSubmit={save}>
    <label>From entity *<select required value={form.fromEntityId} onChange={e=>setForm({...form,fromEntityId:e.target.value})}><option value="">Choose entity</option>{entities.map(x=><option key={x.id} value={x.id}>{clean(x.name||x.legalName)}</option>)}</select></label>
    <label>Relationship type *<select value={form.relationshipType} onChange={e=>setForm({...form,relationshipType:e.target.value})}>{ENTITY_NETWORK_RELATIONSHIP_TYPES.map(x=><option key={x} value={x}>{title(x)}</option>)}</select></label>
    <label>To entity *<select required value={form.toEntityId} onChange={e=>setForm({...form,toEntityId:e.target.value})}><option value="">Choose entity</option>{entities.map(x=><option key={x.id} value={x.id}>{clean(x.name||x.legalName)}</option>)}</select></label>
    <label>Review state<select value={form.verificationStatus} onChange={e=>setForm({...form,verificationStatus:e.target.value})}><option value="unverified">Unverified</option><option value="disputed">Disputed</option>{canVerify&&<option value="verified">Verified by owner/admin</option>}</select></label>
    <div className="form-two"><label>Effective from<input type="date" value={form.effectiveFrom} onChange={e=>setForm({...form,effectiveFrom:e.target.value})}/></label><label>Effective to<input type="date" value={form.effectiveTo} onChange={e=>setForm({...form,effectiveTo:e.target.value})}/></label></div>
    <label>Source name *<input required maxLength={160} value={form.sourceName} onChange={e=>setForm({...form,sourceName:e.target.value})} placeholder="Official registry / signed agreement / filing"/></label>
    <label>Source URL (optional)<input type="url" value={form.sourceUrl} onChange={e=>setForm({...form,sourceUrl:e.target.value})} placeholder="https://"/></label>
    <label>Evidence locator *<input required maxLength={500} value={form.evidenceRef} onChange={e=>setForm({...form,evidenceRef:e.target.value})} placeholder="Document ID, page, clause, registry reference"/></label>
    <label>Notes<textarea rows={2} maxLength={3000} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Basis, limitations or review context"/></label>
    <button className="primary-button" type="submit" disabled={readOnly||entities.length<2}><Plus size={15}/> Save relationship</button>
   </form>
  </section>
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Relationship register</h2><p>Existing links are preserved. Reviewer actions update only the selected relationship state.</p></div><ShieldCheck size={20}/></div>
   <input className="ax-capital-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Filter entities, relationship, source or evidence…"/>
   <div className="ax-capital-record-list">{filtered.map(edge=><article key={edge.id}><div><span className="ax-capital-tag">{title(edge.verificationStatus||"unverified")}</span><strong>{entityName(edge.fromEntityId)} <span className="ax-capital-arrow">→</span> {entityName(edge.toEntityId)}</strong><small>{title(edge.relationshipType)}</small><small>Effective: {clean(edge.effectiveFrom)||"date not recorded"} to {clean(edge.effectiveTo)||"open-ended"}</small><small>{clean(edge.sourceName)||"Source name not recorded"} · {clean(edge.evidenceRef)||"Evidence locator not recorded"}</small>{edge.sourceUrl&&<small><a href={clean(edge.sourceUrl)} target="_blank" rel="noreferrer">Open source evidence</a></small>}{edge.notes&&<small>{clean(edge.notes)}</small>}</div>{!readOnly&&<div className="ax-capital-row-actions">{edge.verificationStatus!=="verified"&&canVerify&&<button type="button" className="secondary-button" onClick={()=>review(edge,"verified")}>Verify</button>}{edge.verificationStatus!=="disputed"&&<button type="button" className="secondary-button" onClick={()=>review(edge,"disputed")}>Dispute</button>}{edge.verificationStatus==="disputed"&&<button type="button" className="secondary-button" onClick={()=>review(edge,"unverified")}>Return to review</button>}</div>}</article>)}{filtered.length===0&&<p className="ax-capital-empty">No relationships match this filter.</p>}</div>
  </section>
  {notice&&<div className="notice">{notice}<button type="button" onClick={()=>setNotice("")}>×</button></div>}
  <p className="ax-capital-footnote">Scope: this graph currently covers Capital Intelligence entity records. It is not yet the canonical graph for every property, loan, litigation, contact and document record in the wider AXIVESTRA workspace. A reviewer-verified edge records a workspace review, not a legal opinion or proof of beneficial ownership.</p>
 </div>;
}
