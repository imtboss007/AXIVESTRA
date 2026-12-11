import { useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownUp, ArrowUpRight, Building2, CalendarClock, CheckCircle2,
  ClipboardList, Eye, FileCheck2, Filter, HandCoins, Landmark, MapPin, MessageCircle,
  Pencil, Plus, Search, ShieldCheck, Trash2, Users, Wallet
} from "lucide-react";
import { formatIndianCompactAmount, parseIndianAmount } from "./lib/indian-amount.mjs";
import AxivestraMagnet from "./AxivestraMagnet";

type PropertyRecord = {
  id:string; title:string; module:string; location:string; value:string; status:string;
  contact:string; primaryContactId?:string; targetDeadline?:string; nextFollowUpDate?:string;
  nextAction?:string; notes:string; createdAt:string; surveyNumber:string; ownershipDetails:string;
  areaValue:string; areaUnit:string; dimensions:string; ratePerUnit:string; moduleData:Record<string,string>;
};
type ContactRecord = {id:string;name:string;phone:string;role:string;notes:string;email?:string};
type DocumentRecord = {id:string;propertyId:string;property:string;name:string;category:string;expiresOn:string;notes:string};
type TaskRecord = {id:string;title:string;date:string;time:string;type:string;property:string;propertyId?:string;done:boolean;notes:string;contactId?:string;contactName?:string};
type FinancialRecord = {id:string;propertyId:string;property:string;type:string;amount:string;date:string;party:string;reference:string;notes:string};
type RiskRecord = {id:string;title:string;category:string;severity:string;status:string;dueDate:string;owner:string;propertyId?:string};
type ApprovalRequest = {id:string;title:string;area:string;status:string;priority:string;approver:string;propertyId?:string};
type Allocation = {contactId:string;sharePercent:string};
type Props = {
  records:PropertyRecord[];contacts:ContactRecord[];documents:DocumentRecord[];tasks:TaskRecord[];
  financials:FinancialRecord[];risks:RiskRecord[];approvals:ApprovalRequest[];
  onAdd:()=>void;onEdit:(record:PropertyRecord)=>void;onDelete:(id:string)=>void;
  onSchedule:(record:PropertyRecord,contact?:ContactRecord)=>void;
  onAddFollowUp:(record:PropertyRecord,contact?:ContactRecord)=>void;
  onWhatsApp:(contactId?:string,propertyId?:string)=>void;onOpenSection?:(section:string)=>void;
};
const formatMoney=(value:string|number|undefined)=>formatIndianCompactAmount(value??"")||"—";
const amount=(value:string|number|undefined)=>parseIndianAmount(value??"")??0;
const dateLabel=(value?:string)=>value?new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"Not scheduled";
const clean=(value:unknown)=>String(value??"").trim();
function allocationsFor(record:PropertyRecord):Allocation[]{
  try{
    const parsed=JSON.parse(record.moduleData?.__shareAllocations||"[]");
    return Array.isArray(parsed)?parsed.filter(row=>row&&typeof row==="object"&&row.contactId).map(row=>({contactId:String(row.contactId),sharePercent:String(row.sharePercent??"")})):[];
  }catch{return [];}
}
function allocationSummary(record:PropertyRecord,contacts:ContactRecord[]){
  const rows=allocationsFor(record).map(row=>({...row,owner:contacts.find(contact=>contact.id===row.contactId),percentage:Number(row.sharePercent)}));
  const total=rows.reduce((sum,row)=>sum+(Number.isFinite(row.percentage)?row.percentage:0),0);
  const valid=rows.length>0&&rows.every(row=>Number.isFinite(row.percentage)&&row.percentage>=0&&row.percentage<=100&&Boolean(row.owner))&&Math.abs(total-100)<=0.0001;
  return {rows,total,valid};
}
function transferStatus(record:PropertyRecord){return clean(record.moduleData?.transferStatus)||clean(record.status)||"Unspecified";}
function isMortgageLinked(record:PropertyRecord){
  const data=record.moduleData||{};
  return Boolean(clean(data.lender)||amount(data.loanAmount)>0||amount(data.outstandingLoanAmount)>0||(clean(data.mortgageType)&&!/^no mortgage$/i.test(clean(data.mortgageType))));
}
function related<T extends {propertyId?:string;property?:string}>(items:T[],record:PropertyRecord){
  return items.filter(item=>item.propertyId===record.id||(!item.propertyId&&item.property===record.title));
}
function ringGradient(rows:{percentage:number}[]){
  const valid=rows.filter(row=>Number.isFinite(row.percentage)&&row.percentage>0);
  const total=valid.reduce((sum,row)=>sum+row.percentage,0);
  if(!total)return "conic-gradient(#1d394e 0 100%)";
  const palette=["#48d9c6","#50a7f5","#a58af5","#e5b66d","#f28e9f","#6cc5d6"];
  let cursor=0;
  const stops=valid.map((row,index)=>{
    const start=cursor/total*100;cursor+=row.percentage;
    return palette[index%palette.length]+" "+start.toFixed(2)+"% "+(cursor/total*100).toFixed(2)+"%";
  });
  return "conic-gradient("+stops.join(",")+")";
}
const stages=["Proposed","Terms agreed","Due diligence","Draft deed","Ready for registration","Registered","Mutation / khata pending","Completed","Disputed","Cancelled"];
const filterOptions=[
  {id:"all",label:"All properties"},
  {id:"review",label:"Allocation needs review"},
  {id:"registered",label:"Registered / completed"},
  {id:"mortgage",label:"Mortgage / loan linked"}
] as const;
type FilterId=typeof filterOptions[number]["id"];

export default function SharingPropertyWorkspace(props:Props){
  const {records,contacts,documents,tasks,financials,risks,approvals}=props;
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<FilterId>("all");
  const [status,setStatus]=useState("All statuses");
  const [sort,setSort]=useState<"default"|"value"|"followup"|"title">("default");
  const [expanded,setExpanded]=useState<string[]>([]);
  const summaries=useMemo(()=>new Map(records.map(record=>[record.id,allocationSummary(record,contacts)] as const)),[records,contacts]);
  const needsReview=records.filter(record=>!summaries.get(record.id)?.valid).length;
  const fullyAllocated=records.length-needsReview;
  const mortgageCount=records.filter(isMortgageLinked).length;
  const uniqueOwners=new Set(records.flatMap(record=>(summaries.get(record.id)?.rows||[]).map(row=>row.contactId))).size;
  const stageCounts=stages.map(stage=>({stage,count:records.filter(record=>transferStatus(record)===stage).length})).filter(item=>item.count>0);
  const filtered=useMemo(()=>{
    const needle=query.trim().toLocaleLowerCase();
    const selected=records.filter(record=>{
      const data=record.moduleData||{};
      const share=summaries.get(record.id);
      const ownerNames=(share?.rows||[]).map(row=>row.owner?.name||"Unresolved owner").join(" ");
      const searchable=[record.title,record.location,record.surveyNumber,record.ownershipDetails,record.status,record.contact,record.nextAction,record.notes,...Object.values(data),ownerNames].join(" ").toLocaleLowerCase();
      const statusValue=transferStatus(record);
      const matchesFilter=filter==="all"||(filter==="review"&&!share?.valid)||(filter==="registered"&&["Registered","Mutation / khata pending","Completed"].includes(statusValue))||(filter==="mortgage"&&isMortgageLinked(record));
      return matchesFilter&&(status==="All statuses"||statusValue===status)&&(!needle||searchable.includes(needle));
    });
    if(sort==="title")return [...selected].sort((a,b)=>a.title.localeCompare(b.title));
    if(sort==="value")return [...selected].sort((a,b)=>amount(b.moduleData?.marketValue||b.moduleData?.registeredDeedValue||b.value)-amount(a.moduleData?.marketValue||a.moduleData?.registeredDeedValue||a.value));
    if(sort==="followup")return [...selected].sort((a,b)=>(a.nextFollowUpDate||"9999-12-31").localeCompare(b.nextFollowUpDate||"9999-12-31"));
    return selected;
  },[records,query,filter,status,sort,summaries]);
  const ownerPositions=useMemo(()=>records.flatMap(record=>{
    const summary=summaries.get(record.id);
    return (summary?.rows||[]).map((row,index)=>({record,row,index,status:transferStatus(record)}));
  }),[records,summaries]);
  const reset=()=>{setQuery("");setFilter("all");setStatus("All statuses");setSort("default");};
  const toggle=(id:string)=>setExpanded(previous=>previous.includes(id)?previous.filter(item=>item!==id):[...previous,id]);
  return <section className="ax-sharing-workspace">
    <header className="ax-sharing-hero">
      <div className="ax-sharing-hero-orbit" aria-hidden="true"><i/><i/><i/></div>
      <div className="ax-sharing-hero-copy">
        <span className="ax-sharing-kicker"><Landmark size={14}/> OWNERSHIP & TRANSFER INTELLIGENCE</span>
        <h2>Property Sharing</h2>
        <p>Manage co-ownership, share transfers, gifts, partition, release, family settlement, deeds, mortgages and owner-level records in one dedicated workspace.</p>
        <div className="ax-sharing-hero-tags"><span><Users size={13}/> {uniqueOwners} linked owners / recipients</span><span><FileCheck2 size={13}/> {records.length} property records</span><span><ShieldCheck size={13}/> Allocation checks</span></div>
      </div>
      <AxivestraMagnet className="ax-sharing-hero-action"><button type="button" className="ax-sharing-primary" onClick={props.onAdd}><Plus size={16}/> Add shared property</button></AxivestraMagnet>
    </header>

    <div className="ax-sharing-kpis">
      <article className="ax-sharing-kpi"><span>SHARED PROPERTY RECORDS</span><strong>{records.length}</strong><small>Saved in this workspace</small><Building2 size={18}/></article>
      <article className="ax-sharing-kpi"><span>100% ALLOCATIONS</span><strong>{fullyAllocated}</strong><small>Entered shares total exactly 100%</small><CheckCircle2 size={18}/></article>
      <article className={"ax-sharing-kpi "+(needsReview?"needs-review":"")}><span>ALLOCATION REVIEW</span><strong>{needsReview}</strong><small>Missing, unresolved or invalid share splits</small><AlertTriangle size={18}/></article>
      <article className="ax-sharing-kpi"><span>MORTGAGE / LOAN LINKED</span><strong>{mortgageCount}</strong><small>Existing or proposed charge / borrowing</small><HandCoins size={18}/></article>
    </div>

    <section className="ax-sharing-pipeline" aria-label="Transfer status overview">
      <div className="ax-sharing-section-head"><div><span>TRANSFER PIPELINE</span><h3>Where each sharing matter stands</h3></div><small>{stageCounts.reduce((sum,item)=>sum+item.count,0)} records with a recognised stage</small></div>
      <div className="ax-sharing-stage-row">
        {stages.map((stage,index)=>{
          const count=records.filter(record=>transferStatus(record)===stage).length;
          return count>0?<button type="button" key={stage} className={status===stage?"active":""} onClick={()=>setStatus(status===stage?"All statuses":stage)}><span className="ax-sharing-stage-number">{String(index+1).padStart(2,"0")}</span><strong>{stage}</strong><b>{count}</b></button>:null;
        })}
      </div>
    </section>

    <section className="ax-sharing-register">
      <div className="ax-sharing-section-head ax-sharing-register-head"><div><span>PROPERTY & OWNERSHIP REGISTER</span><h3>Shared assets and owner positions</h3><p>Each share is checked against its own property record; percentages are never added across different properties.</p></div><span className="ax-sharing-live-count" aria-live="polite">{filtered.length} of {records.length} records</span></div>
      <div className="ax-sharing-controls">
        <label className="ax-sharing-search"><Search size={16}/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search property, owner, survey, deed or lender…" aria-label="Search shared property records"/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="Clear search">×</button>}</label>
        <label className="ax-sharing-status-filter"><Filter size={14}/><select value={status} onChange={event=>setStatus(event.target.value)} aria-label="Filter by transfer status"><option>All statuses</option>{Array.from(new Set(records.map(transferStatus))).sort().map(item=><option key={item}>{item}</option>)}</select></label>
        <label className="ax-sharing-sort"><ArrowDownUp size={14}/><select value={sort} onChange={event=>setSort(event.target.value as typeof sort)} aria-label="Sort shared properties"><option value="default">Saved order</option><option value="title">Property name A–Z</option><option value="value">Market / deed value</option><option value="followup">Next follow-up</option></select></label>
      </div>
      <div className="ax-sharing-filter-chips" role="group" aria-label="Property sharing filters">
        {filterOptions.map(item=><button key={item.id} type="button" className={filter===item.id?"active":""} aria-pressed={filter===item.id} onClick={()=>setFilter(item.id)}>{item.label}<b>{item.id==="all"?records.length:item.id==="review"?needsReview:item.id==="registered"?records.filter(record=>["Registered","Mutation / khata pending","Completed"].includes(transferStatus(record))).length:mortgageCount}</b></button>)}
      </div>

      {filtered.length===0?<div className="ax-sharing-empty"><div><Building2 size={25}/></div><h3>{records.length?"No properties match these filters":"Your Property Sharing workspace is ready"}</h3><p>{records.length?"Clear the search or adjust the transfer and ownership filters.":"Create a shared-property record to capture owners, exact share percentages, transfer instruments, settlement, deed and mortgage details."}</p><button type="button" className="ax-sharing-primary" onClick={records.length?reset:props.onAdd}>{records.length?"Reset filters":"Add first shared property"}</button></div>
      :<div className="ax-sharing-property-grid">{filtered.map(record=>{
        const summary=summaries.get(record.id)||{rows:[],total:0,valid:false};
        const data=record.moduleData||{};
        const shareRows=summary.rows;
        const ownerContacts=shareRows.map(row=>row.owner).filter((item):item is ContactRecord=>Boolean(item));
        const roleContacts=[
          ["Current owner / transferor","__contact_currentOwner"],
          ["Incoming owner / recipient","__contact_incomingOwner"],
          ["Co-owner / shareholder","__contact_coOwner"],
          ["Lender / mortgagee","__contact_lender"],
          ["Lawyer / conveyance","__contact_legalCounsel"],
          ["Witness / other party","__contact_witness"]
        ].map(([label,key])=>({label,person:contacts.find(person=>person.id===data[key])})).filter(item=>Boolean(item.person));
        const docs=related(documents,record),openTasks=related(tasks,record).filter(item=>!item.done),moneyRows=related(financials,record),riskRows=related(risks,record),approvalRows=related(approvals,record);
        const displayRows=shareRows.filter(row=>Number.isFinite(row.percentage)&&row.percentage>0);
        const ring=ringGradient(displayRows);
        const reviewLabel=summary.valid?"100% allocated":summary.total>100?"Over-allocated":summary.total>0?(100-summary.total).toFixed(2)+"% unallocated":"No allocation";
        const mainValue=data.marketValue||data.registeredDeedValue||record.value;
        const expandedRow=expanded.includes(record.id);
        const primaryContact=ownerContacts[0]||contacts.find(person=>person.id===record.primaryContactId);
        return <article className="ax-sharing-property-card" key={record.id} data-share-property-id={record.id}>
          <div className="ax-sharing-card-top">
            <div><span className="ax-sharing-property-type">{clean(data.propertyType)||"Property"}</span><span className={"ax-sharing-transfer-status "+(summary.valid?"complete":transferStatus(record)==="Disputed"?"disputed":"review")}>{transferStatus(record)}</span></div>
            <small>{clean(data.sharingArrangement)||"Sharing arrangement not entered"}</small>
          </div>
          <div className="ax-sharing-property-heading"><div><h4>{record.title}</h4><p><MapPin size={13}/>{record.location||"Location not entered"}{record.surveyNumber?" · Survey / PID "+record.surveyNumber:""}</p></div><strong>{formatMoney(mainValue)}</strong></div>
          <div className="ax-sharing-card-main">
            <section className="ax-sharing-ownership">
              <div className="ax-sharing-ring-wrap"><div className="ax-sharing-ring" style={{background:ring}} role="img" aria-label={"Entered owner allocations total "+summary.total.toFixed(2)+" percent"}><div><strong>{summary.total.toFixed(0)}%</strong><small>allocated</small></div></div><span className={summary.valid?"ax-sharing-allocation-ok":"ax-sharing-allocation-warning"}>{summary.valid?<CheckCircle2 size={13}/>:<AlertTriangle size={13}/>}{reviewLabel}</span></div>
              <div className="ax-sharing-owner-list">{shareRows.length?shareRows.map((row,index)=><div className="ax-sharing-owner-row" key={row.contactId+"-"+index}><i className={"owner-color-"+(index%6)}/><div><strong>{row.owner?.name||"Unresolved contact"}</strong><small>{row.owner?.role||"Owner / recipient"}</small></div><b>{row.sharePercent}%</b></div>):<div className="ax-sharing-no-owners">No owner percentages recorded yet.<button type="button" onClick={()=>props.onEdit(record)}>Add owner split <ArrowUpRight size={12}/></button></div>}</div>
            </section>
            <section className="ax-sharing-instrument">
              <div><span>DEED / INSTRUMENT</span><strong>{clean(data.transferInstrument)||"Not entered"}</strong><small>{clean(data.deedNumber)||"Document number not entered"}{data.registrationDate?" · "+dateLabel(data.registrationDate):""}</small></div>
              <div><span>MORTGAGE / ENCUMBRANCE</span><strong>{clean(data.mortgageType)||"Not entered"}</strong><small>{clean(data.encumbranceStatus)||"Encumbrance status not entered"}</small></div>
              <div><span>LINKED LOAN / LENDER</span><strong>{clean(data.lender)||clean(data.loanArrangement)||"No lender entered"}</strong><small>{amount(data.outstandingLoanAmount)>0?"Outstanding "+formatMoney(data.outstandingLoanAmount):amount(data.loanAmount)>0?"Loan / mortgage "+formatMoney(data.loanAmount):"No loan amount entered"}</small></div>
              <div><span>SETTLEMENT</span><strong>{clean(data.settlementStatus)||"Not entered"}</strong><small>{amount(data.settlementAmount)>0?formatMoney(data.settlementAmount):"No settlement amount entered"}{data.settlementDate?" · "+dateLabel(data.settlementDate):""}</small></div>
            </section>
          </div>
          {roleContacts.length>0&&<div className="ax-sharing-role-contacts"><span>TRANSACTION PARTIES</span><div>{roleContacts.map(item=><span key={item.label}><small>{item.label}</small><strong>{item.person?.name}</strong></span>)}</div></div>}
          <div className="ax-sharing-card-activity">
            <button type="button" onClick={()=>props.onOpenSection?.("Documents")}><FileCheck2 size={13}/>{docs.length} documents</button>
            <button type="button" onClick={()=>props.onOpenSection?.("Schedule & Tasks")}><CalendarClock size={13}/>{openTasks.length} open tasks</button>
            <button type="button" onClick={()=>props.onOpenSection?.("Financials")}><Wallet size={13}/>{moneyRows.length} transactions</button>
            <button type="button" onClick={()=>props.onOpenSection?.("Risk & Compliance")}><ShieldCheck size={13}/>{riskRows.length} risks</button>
            <button type="button" onClick={()=>props.onOpenSection?.("Approvals")}><ClipboardList size={13}/>{approvalRows.length} approvals</button>
            <button type="button" onClick={()=>props.onOpenSection?.("Approvals")}><ClipboardList size={13}/>{approvalRows.length} approvals</button>
          </div>
          {expandedRow&&<div className="ax-sharing-detail-panel">
            <div><span>Registered deed value</span><strong>{formatMoney(data.registeredDeedValue)}</strong></div>
            <div><span>Current market value</span><strong>{formatMoney(data.marketValue)}</strong></div>
            <div><span>Share consideration</span><strong>{formatMoney(data.considerationAmount)}</strong></div>
            <div><span>Gift / declared value</span><strong>{formatMoney(data.giftAmount)}</strong></div>
            <div><span>Stamp duty & registration</span><strong>{formatMoney(data.stampDutyAndFees)}</strong></div>
            <div><span>Annual interest rate</span><strong>{data.interestRate?data.interestRate+"%":"—"}</strong></div>
            <div><span>EMI / repayment</span><strong>{formatMoney(data.emi)}</strong></div>
            <div><span>Next follow-up</span><strong>{dateLabel(record.nextFollowUpDate)}</strong></div>
            <div><span>Next action</span><strong>{record.nextAction||"Not scheduled"}</strong></div>
            <div><span>Area / extent</span><strong>{record.areaValue?record.areaValue+" "+(record.areaUnit||"sq ft"):"—"}</strong></div>
            {record.ownershipDetails&&<div className="full"><span>Ownership / parties note</span><strong>{record.ownershipDetails}</strong></div>}
            {record.notes&&<div className="full"><span>Notes / evidence</span><strong>{record.notes}</strong></div>}
            {docs.length>0&&<div className="full"><span>Document register</span><strong>{docs.map(item=>item.name).join(" · ")}</strong></div>}
            {riskRows.length>0&&<div className="full"><span>Related risks</span><strong>{riskRows.map(item=>item.title+" · "+item.status).join(" · ")}</strong></div>}
          </div>}
          <div className="ax-sharing-card-actions">
            <button type="button" onClick={()=>toggle(record.id)}><Eye size={14}/>{expandedRow?"Hide details":"Inspect property"}</button>
            <button type="button" onClick={()=>props.onAddFollowUp(record,primaryContact)}><Plus size={14}/> Add follow-up</button>
            <button type="button" onClick={()=>props.onSchedule(record,primaryContact)}><CalendarClock size={14}/> Schedule</button>
            <button type="button" onClick={()=>props.onEdit(record)}><Pencil size={14}/> Edit ownership</button>
            {primaryContact&&<button type="button" onClick={()=>props.onWhatsApp(primaryContact.id,record.id)}><MessageCircle size={14}/> WhatsApp</button>}
            <button type="button" className="danger" onClick={()=>props.onDelete(record.id)} aria-label={"Delete "+record.title}><Trash2 size={14}/></button>
          </div>
          {shareRows.length>0&&<div className="ax-sharing-card-foot"><span><Users size={13}/>{shareRows.length} owner / recipient positions</span><span><CalendarClock size={13}/>{record.nextFollowUpDate?"Next follow-up "+dateLabel(record.nextFollowUpDate):"No next follow-up date"}</span></div>}
        </article>;
      })}</div>}
    </section>

    <section className="ax-sharing-owner-ledger">
      <div className="ax-sharing-section-head"><div><span>OWNER POSITION LEDGER</span><h3>Owner-by-property register</h3><p>Every percentage stays tied to its source property and is not merged into a cross-property ownership total.</p></div><span>{ownerPositions.length} positions</span></div>
      {ownerPositions.length?<div className="ax-sharing-ledger-wrap"><table><thead><tr><th>Property</th><th>Owner / recipient</th><th>Share</th><th>Transfer status</th><th>Deed / instrument</th><th>Action</th></tr></thead><tbody>{ownerPositions.map((item,index)=><tr key={item.record.id+"-"+item.row.contactId+"-"+index}><td><strong>{item.record.title}</strong><small>{item.record.location||"Location not entered"}</small></td><td><strong>{item.row.owner?.name||"Unresolved contact"}</strong><small>{item.row.owner?.role||"Owner / recipient"}</small></td><td className="share-cell">{item.row.sharePercent}%</td><td>{item.status}</td><td>{item.record.moduleData.transferInstrument||"Not entered"}<small>{item.record.moduleData.deedNumber||"No deed number"}</small></td><td><button type="button" onClick={()=>props.onEdit(item.record)}>Edit</button></td></tr>)}</tbody></table></div>:<p className="ax-sharing-ledger-empty">Owner positions appear here after allocations are saved on a property record.</p>}
    </section>
    <p className="ax-sharing-disclaimer"><ShieldCheck size={15}/> AXIVESTRA reflects information entered in the workspace. It does not independently verify title, beneficial ownership, deed validity, encumbrances, stamp duty, lender consent or registration.</p>
  </section>;
}
