import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Activity, BookOpen, FileSearch, Globe2, Plus, Radar, ShieldCheck } from "lucide-react";
import {
  DISCOVERY_SOURCE_CATALOG, EARLY_SIGNAL_TYPES, PATENT_EVENT_TYPES, PATENT_LEGAL_STATUSES,
  buildPatentSearchLinks, findEarlySignalDuplicates, searchPublicResearch,
  summarizeEarlySignalIntelligence, validateEarlySignal, validatePatentEvent, validatePatentRecord
} from "./lib/early-signal-patent-intelligence.mjs";

type RecordItem = Record<string, unknown> & {id:string;kind:string};
type Props = {records:RecordItem[];onChange:(records:RecordItem[])=>void;entities:RecordItem[];companyRole?:string};
const clean=(value:unknown)=>String(value??"").trim();
const makeId=()=>globalThis.crypto?.randomUUID?.()||"sig-"+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const today=()=>new Date().toISOString().slice(0,10);
const label=(value:unknown)=>clean(value).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());

export default function EarlySignalPatentIntelligence({records,onChange,entities,companyRole}:Props){
 const [query,setQuery]=useState("");
 const [research,setResearch]=useState<Awaited<ReturnType<typeof searchPublicResearch>>|null>(null);
 const [searching,setSearching]=useState(false);
 const [notice,setNotice]=useState("");
 const [signal,setSignal]=useState({signalType:"startup_announcement",title:"",observedAt:today(),sourceName:"",sourceUrl:"",externalId:"",relatedEntityId:"",summary:"",status:"unreviewed",notes:""});
 const [patentQuery,setPatentQuery]=useState("");
 const [patent,setPatent]=useState({title:"",jurisdiction:"IN",publicationNumber:"",applicationNumber:"",applicant:"",inventors:"",priorityDate:"",filingDate:"",publicationDate:"",grantDate:"",legalStatus:"unknown",cpcCodes:"",familyId:"",relatedEntityId:"",sourceUrl:"",evidenceRef:"",claimsSummary:"",notes:""});
 const [event,setEvent]=useState({patentRecordId:"",eventType:"published",eventDate:today(),newLegalStatus:"",sourceName:"",sourceUrl:"",evidenceRef:"",notes:""});
 const readOnly=companyRole==="read_only";
 const signals=useMemo(()=>records.filter(row=>row.kind==="early_signal"),[records]);
 const patents=useMemo(()=>records.filter(row=>row.kind==="patent_record"),[records]);
 const patentEvents=useMemo(()=>records.filter(row=>row.kind==="patent_event"),[records]);
 const summary=summarizeEarlySignalIntelligence(records);
 const append=(record:RecordItem)=>onChange([...records,record]);
 const save=(kind:string,input:Record<string,unknown>,validate:(input:Record<string,unknown>,records:RecordItem[])=>string[],reset:()=>void)=>{
   if(readOnly)return;
   const issues=validate(input,records);
   if(issues.length){setNotice(issues.join(" "));return;}
   const now=new Date().toISOString();
   append({id:makeId(),kind,...input,createdAt:now,updatedAt:now} as RecordItem);
   reset();setNotice("Record saved with its source and evidence provenance.");
 };
 const runResearch=async(e:FormEvent<HTMLFormElement>)=>{
   e.preventDefault();if(readOnly)return;
   setSearching(true);setNotice("");
   try{const result=await searchPublicResearch(query,{limit:10});setResearch(result);setNotice("Research discovery completed. Results are unreviewed metadata leads; open the original source before saving.");}
   catch(error){setNotice(clean((error as Error)?.message)||"Public research search failed.");}
   finally{setSearching(false);}
 };
 const saveCandidate=(candidate:NonNullable<typeof research>["results"][number])=>{
   const input={signalType:"research_publication",title:candidate.title,observedAt:candidate.observedAt,sourceName:candidate.sourceName,sourceUrl:candidate.sourceUrl,externalId:candidate.externalId,summary:"",status:"unreviewed",provider:candidate.provider,publicationYear:candidate.publicationYear,authors:candidate.authors.join("; "),publicationDate:candidate.publicationDate||"",containerTitle:candidate.containerTitle||candidate.journal||""};
   const duplicates=findEarlySignalDuplicates(input,records);
   if(duplicates.length){setNotice("This DOI/source URL is already captured. Review the existing record instead.");return;}
   save("early_signal",input,validateEarlySignal,()=>{});
 };
 const saveSignal=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();save("early_signal",signal,validateEarlySignal,()=>setSignal({...signal,title:"",sourceName:"",sourceUrl:"",externalId:"",summary:"",notes:""}));};
 const savePatent=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();save("patent_record",patent,validatePatentRecord,()=>setPatent({...patent,title:"",publicationNumber:"",applicationNumber:"",applicant:"",inventors:"",priorityDate:"",filingDate:"",publicationDate:"",grantDate:"",cpcCodes:"",familyId:"",sourceUrl:"",evidenceRef:"",claimsSummary:"",notes:""}));};
 const saveEvent=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();save("patent_event",event,validatePatentEvent,()=>setEvent({...event,eventDate:today(),evidenceRef:"",notes:""}));};
 const patentLinks=buildPatentSearchLinks(patentQuery);
 const field=(name:string,control:ReactNode)=><label>{name}{control}</label>;
 return <div className="ax-capital-grid">
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Early-signal intelligence</h2><p>Public, source-linked leads across research, technology, markets and innovation.</p></div><Radar size={20}/></div>
   <div className="ax-capital-control-grid">
    <div><strong>{summary.signalCount}</strong><span>Captured signals</span></div>
    <div><strong>{summary.unreviewedSignals}</strong><span>Awaiting review</span></div>
    <div><strong>{summary.watchedSignals}</strong><span>On watch</span></div>
    <div><strong>{summary.confirmedSignals}</strong><span>Human-confirmed</span></div>
   </div>
   <form className="ax-capital-form" onSubmit={runResearch}>
    <h3>Search public research metadata</h3>
    <p>Searches Crossref and Europe PMC. Only bibliographic metadata is retained; abstracts and full text are not copied.</p>
    <label>Technology / research query *<input required minLength={2} value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. industrial robotics tactile sensing"/></label>
    <button className="primary-button" type="submit" disabled={readOnly||searching}>{searching?"Searching public sources…":<><FileSearch size={15}/> Search Crossref + Europe PMC</>}</button>
   </form>
   {research&&<div className="ax-capital-record-list">
    <p className="ax-capital-muted">{research.notice}</p>
    {research.providers.map(provider=><small key={provider.provider}>{label(provider.provider)}: {provider.ok?provider.count+" results":"unavailable — "+provider.error}</small>)}
    {research.results.map((item,index)=><article key={item.externalId||item.sourceUrl+index}><div><strong>{item.title}</strong><small>{item.sourceName} · {item.publicationYear||"Publication year not supplied"} · {item.authors.slice(0,4).join(", ")}</small><small>{item.externalId||"No DOI / persistent ID"}</small></div><div className="ax-capital-row-actions"><a className="secondary-button" href={item.sourceUrl} target="_blank" rel="noreferrer">Open source</a><button className="primary-button" type="button" disabled={readOnly||findEarlySignalDuplicates(item,records).length>0} onClick={()=>saveCandidate(item)}><Plus size={14}/> Save lead</button></div></article>)}
    {research.results.length===0&&<p className="ax-capital-empty">No matching metadata records returned by the connected public sources.</p>}
   </div>}
   <form className="ax-capital-form" onSubmit={saveSignal}>
    <h3>Capture another public signal</h3>
    <div className="form-two">{field("Signal category",<select value={signal.signalType} onChange={e=>setSignal({...signal,signalType:e.target.value})}>{EARLY_SIGNAL_TYPES.map(v=><option key={v}>{v}</option>)}</select>)}{field("Observed date",<input required type="date" value={signal.observedAt} onChange={e=>setSignal({...signal,observedAt:e.target.value})}/>)}</div>
    {field("Title *",<input required maxLength={240} value={signal.title} onChange={e=>setSignal({...signal,title:e.target.value})}/> )}
    {field("Source name *",<input required value={signal.sourceName} onChange={e=>setSignal({...signal,sourceName:e.target.value})}/> )}
    {field("Original source URL *",<input required type="url" value={signal.sourceUrl} onChange={e=>setSignal({...signal,sourceUrl:e.target.value})}/> )}
    {field("External identifier",<input value={signal.externalId} onChange={e=>setSignal({...signal,externalId:e.target.value})}/> )}
    {field("Link to canonical entity",<select value={signal.relatedEntityId} onChange={e=>setSignal({...signal,relatedEntityId:e.target.value})}><option value="">Not linked</option>{entities.map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select>)}
    {field("Evidence summary",<textarea rows={2} maxLength={1200} value={signal.summary} onChange={e=>setSignal({...signal,summary:e.target.value})}/> )}
    <button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/> Save signal</button>
   </form>
   <div className="ax-capital-record-list">{signals.slice().sort((a,b)=>clean(b.observedAt).localeCompare(clean(a.observedAt))).slice(0,20).map(row=><article key={row.id}><div><strong>{clean(row.title)}</strong><small>{label(row.signalType)} · {clean(row.sourceName)} · {clean(row.observedAt)||"Date not supplied"}</small><small>Status: {label(row.status)} · {clean(row.relatedEntityId)||"Not linked to an entity"}</small></div><div className="ax-capital-row-actions">{!readOnly&&<select aria-label="Signal review status" value={clean(row.status)} onChange={e=>onChange(records.map(item=>item.id===row.id?{...item,status:e.target.value,updatedAt:new Date().toISOString()}:item))}>{["unreviewed","watch","confirmed","dismissed"].map(v=><option key={v}>{v}</option>)}</select>}<a className="secondary-button" href={clean(row.sourceUrl)} target="_blank" rel="noreferrer">Source</a></div></article>)}{signals.length===0&&<p className="ax-capital-empty">No public signals have been saved.</p>}</div>
  </section>
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Patent intelligence register</h2><p>Track public patent records and dated legal-status observations. This is not a legal validity opinion.</p></div><BookOpen size={20}/></div>
   <div className="ax-capital-control-grid"><div><strong>{summary.patentCount}</strong><span>Patent records</span></div><div><strong>{summary.patentsWithUnknownStatus}</strong><span>Unknown status</span></div><div><strong>{summary.patentEvents}</strong><span>Patent events</span></div></div>
   <form className="ax-capital-form" onSubmit={e=>e.preventDefault()}>
    <h3>Find patent records (manual official-source search)</h3>
    {field("Technology / applicant / keyword",<input value={patentQuery} onChange={e=>setPatentQuery(e.target.value)} placeholder="e.g. robotic end effector"/> )}
    {patentLinks.map(link=><p key={link.provider}><a href={link.url} target="_blank" rel="noreferrer">{link.provider}</a> <small>· {link.mode.replace(/_/g," ")}</small></p>)}
    <p className="ax-capital-muted">WIPO PATENTSCOPE is manual-search-only. Do not automate, scrape or bulk-download it.</p>
   </form>
   <form className="ax-capital-form" onSubmit={savePatent}>
    <h3>Register patent / application</h3>
    {field("Title *",<input required maxLength={300} value={patent.title} onChange={e=>setPatent({...patent,title:e.target.value})}/> )}
    <div className="form-two">{field("Jurisdiction *",<input required value={patent.jurisdiction} onChange={e=>setPatent({...patent,jurisdiction:e.target.value.toUpperCase()})}/>)}{field("Applicant / assignee *",<input required value={patent.applicant} onChange={e=>setPatent({...patent,applicant:e.target.value})}/> )}</div>
    <div className="form-two">{field("Publication number",<input value={patent.publicationNumber} onChange={e=>setPatent({...patent,publicationNumber:e.target.value})}/>)}{field("Application number",<input value={patent.applicationNumber} onChange={e=>setPatent({...patent,applicationNumber:e.target.value})}/> )}</div>
    {field("Inventors",<input value={patent.inventors} onChange={e=>setPatent({...patent,inventors:e.target.value})}/> )}
    <div className="form-two">{field("Priority date *",<input required type="date" value={patent.priorityDate} onChange={e=>setPatent({...patent,priorityDate:e.target.value})}/>)}{field("Filing date",<input type="date" value={patent.filingDate} onChange={e=>setPatent({...patent,filingDate:e.target.value})}/> )}</div>
    <div className="form-two">{field("Publication date",<input type="date" value={patent.publicationDate} onChange={e=>setPatent({...patent,publicationDate:e.target.value})}/>)}{field("Grant date",<input type="date" value={patent.grantDate} onChange={e=>setPatent({...patent,grantDate:e.target.value})}/> )}</div>
    <div className="form-two">{field("Legal status",<select value={patent.legalStatus} onChange={e=>setPatent({...patent,legalStatus:e.target.value})}>{PATENT_LEGAL_STATUSES.map(v=><option key={v}>{v}</option>)}</select>)}{field("CPC codes",<input value={patent.cpcCodes} onChange={e=>setPatent({...patent,cpcCodes:e.target.value})}/> )}</div>
    {field("Patent family ID",<input value={patent.familyId} onChange={e=>setPatent({...patent,familyId:e.target.value})}/> )}
    {field("Link to canonical company",<select value={patent.relatedEntityId} onChange={e=>setPatent({...patent,relatedEntityId:e.target.value})}><option value="">Not linked</option>{entities.filter(row=>["startup","company"].includes(clean(row.entityType))).map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select>)}
    {field("Patent office / source URL *",<input required type="url" value={patent.sourceUrl} onChange={e=>setPatent({...patent,sourceUrl:e.target.value})}/> )}
    {field("Evidence locator *",<input required value={patent.evidenceRef} onChange={e=>setPatent({...patent,evidenceRef:e.target.value})}/> )}
    {field("Claims / technology summary (your notes)",<textarea rows={2} maxLength={1600} value={patent.claimsSummary} onChange={e=>setPatent({...patent,claimsSummary:e.target.value})}/> )}
    <button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/> Save patent record</button>
   </form>
   <form className="ax-capital-form" onSubmit={saveEvent}>
    <h3>Record patent lifecycle event</h3>
    {field("Patent record *",<select required value={event.patentRecordId} onChange={e=>setEvent({...event,patentRecordId:e.target.value})}><option value="">Select patent</option>{patents.map(row=><option key={row.id} value={row.id}>{clean(row.publicationNumber||row.applicationNumber)} · {clean(row.title)}</option>)}</select>)}
    <div className="form-two">{field("Event type",<select value={event.eventType} onChange={e=>setEvent({...event,eventType:e.target.value})}>{PATENT_EVENT_TYPES.map(v=><option key={v}>{v}</option>)}</select>)}{field("Event date",<input required type="date" value={event.eventDate} onChange={e=>setEvent({...event,eventDate:e.target.value})}/> )}</div>
    {field("New legal status",<select value={event.newLegalStatus} onChange={e=>setEvent({...event,newLegalStatus:e.target.value})}><option value="">No status change recorded</option>{PATENT_LEGAL_STATUSES.map(v=><option key={v}>{v}</option>)}</select>)}
    {field("Source name *",<input required value={event.sourceName} onChange={e=>setEvent({...event,sourceName:e.target.value})}/> )}
    {field("Source URL *",<input required type="url" value={event.sourceUrl} onChange={e=>setEvent({...event,sourceUrl:e.target.value})}/> )}
    {field("Evidence locator *",<input required value={event.evidenceRef} onChange={e=>setEvent({...event,evidenceRef:e.target.value})}/> )}
    <button className="primary-button" type="submit" disabled={readOnly||patents.length===0}><Plus size={15}/> Save patent event</button>
   </form>
   <div className="ax-capital-record-list">{patents.map(row=><article key={row.id}><div><strong>{clean(row.title)}</strong><small>{clean(row.jurisdiction)} · {clean(row.publicationNumber||row.applicationNumber)} · {clean(row.applicant)}</small><small>Priority: {clean(row.priorityDate)} · Status observed: {label(row.legalStatus)}</small><small>{patentEvents.filter(item=>item.patentRecordId===row.id).length} lifecycle events · {clean(row.relatedEntityId)||"Not linked"}</small></div><a className="secondary-button" href={clean(row.sourceUrl)} target="_blank" rel="noreferrer">Official record</a></article>)}{patents.length===0&&<p className="ax-capital-empty">No patent records have been registered.</p>}</div>
  </section>
  <section className="data-panel ax-capital-panel">
   <div className="section-heading"><div><h2>Source governance</h2><p>Provider access, rights, limits and provenance are explicit.</p></div><ShieldCheck size={20}/></div>
   <div className="ax-capital-record-list">{DISCOVERY_SOURCE_CATALOG.map(source=><article key={source.id}><div><strong>{source.name}</strong><small>{label(source.kind)} · {label(source.access)} · Auth: {label(source.auth)}</small><small>{source.automated}</small><small>{source.licence}</small></div><a className="secondary-button" href={source.url} target="_blank" rel="noreferrer">Provider docs</a></article>)}</div>
   <p className="ax-capital-footnote">Signal presence is not evidence of private fundraising, commercial success, patent validity, novelty or infringement. Human verification is mandatory before investment, legal or commercial decisions.</p>
  </section>
  {notice&&<div className="notice"><Globe2 size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}
 </div>;
}
