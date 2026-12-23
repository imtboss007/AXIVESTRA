import { useMemo, useState } from "react";
import { CalendarClock, Download, FileDown, Filter, MapPin, Search, X } from "lucide-react";
import { formatIndianCompactAmount, isIndianAmountLabel, parseIndianAmount } from "./lib/indian-amount.mjs";
import { legacyRecordFollowUp, parseFollowUps, type FollowUpEntry, type FollowUpRecordLike } from "./lib/follow-ups";
import { downloadIntelligencePdf, downloadIntelligencePptx } from "./lib/report-export.mjs";

type HubRecord = FollowUpRecordLike & {
  location?: string; areaValue?: string; areaUnit?: string; ratePerUnit?: string;
  moduleData?: Record<string,string>; contact?: string; primaryContactId?: string;
  status?: string; targetDeadline?: string; nextFollowUpDate?: string; nextAction?: string; notes?: string;
  surveyNumber?: string; ownershipDetails?: string;
};
type HubContact = {id:string;name:string;phone?:string;role?:string;roles?:string[];customRoles?:string};
type HubGroup = {id:string;jid:string;name:string;subject?:string};
type HubField = {key:string;label:string;type?:string};
type HubModule = {name:string;group?:string};
type Props = {
  properties:HubRecord[]; contacts:HubContact[]; modules:HubModule[];
  moduleFields:Record<string,HubField[]>; groups:HubGroup[];
  onOpenModule:(name:string)=>void;
  onEditRecord:(record:HubRecord)=>void;
  onEditFollowUp:(record:HubRecord,entry:FollowUpEntry)=>void;
};
const money = (value:string|number) => formatIndianCompactAmount(value) || "—";
const parseRange = (value:string) => value.trim() ? parseIndianAmount(value) : null;
const AREA_FACTORS:Record<string,number> = { "sq ft":1, "sq yd":9, acre:43560, gunta:1089, "sq m":10.7639104167, hectare:107639.104167, cent:435.6 };
const AREA_UNITS = Object.keys(AREA_FACTORS);
const keysOf = (record:HubRecord, kind:"primary"|"follow") => {
  const data=record.moduleData||{};
  const wanted=kind==="primary"?/primary.*group|group.*primary|main.*group/i:/follow.*group|group.*follow/i;
  const found=Object.entries(data).filter(([key])=>wanted.test(key));
  return found.flatMap(([,raw])=>{
    const text=String(raw||"").trim();if(!text)return [];
    try { const parsed=JSON.parse(text); if(Array.isArray(parsed))return parsed.map(String); } catch {}
    return text.split(/[,;\n]/).map(value=>value.trim()).filter(Boolean);
  });
};
const resolveGroupLabels=(ids:string[],groups:HubGroup[]) => ids.map(id=>{
  const match=groups.find(group=>group.id===id||group.jid===id||group.name.toLowerCase()===id.toLowerCase());
  return match?.name||id;
});
function findMoney(record:HubRecord,fields:HubField[],kind:"sr"|"market"|"settlement") {
  const data=record.moduleData||{};
  const explicit=kind==="sr"?["srRate","guidanceRate","settlementRate","srGuidanceRate"]:
    kind==="market"?["marketRatePerUnit","marketRate","marketValue","marketAmount"]:
    ["settlementAmount","settlementValue","agreedSettlementAmount"];
  for(const key of explicit){if(String(data[key]||"").trim())return String(data[key]);}
  const rx=kind==="sr"?/(sr|guidance).*(rate|value)|(rate|guidance).*(sr)/i:
    kind==="market"?/market.*(rate|value|amount)|(rate|value|amount).*market/i:
    /settlement.*(amount|value)|(amount|value).*settlement/i;
  const field=fields.find(item=>rx.test(item.label)&&String(data[item.key]||"").trim());
  if(field)return String(data[field.key]);
  const entry=Object.entries(data).find(([key,value])=>rx.test(key)&&String(value||"").trim());
  return entry?String(entry[1]):"";
}
function recordFollowIds(record:HubRecord) {
  const ids=String(record.moduleData?.__followUpContactIds||"").split(",").map(id=>id.trim()).filter(Boolean);
  return Array.from(new Set([...ids,...parseFollowUps(record.moduleData).flatMap(entry=>entry.contactIds)]));
}
function recordPrimaryIds(record:HubRecord,contacts:HubContact[]) {
  const primary=String(record.primaryContactId||"").trim();
  if(primary)return [primary];
  if(record.contact){const match=contacts.find(person=>person.name.trim().toLowerCase()===record.contact!.trim().toLowerCase());if(match)return [match.id];}
  return [];
}
function CheckList({title,items,selected,onChange,searchable=true}:{title:string;items:{id:string;label:string}[];selected:string[];onChange:(value:string[])=>void;searchable?:boolean}) {
  const [query,setQuery]=useState("");
  const filtered=items.filter(item=>!query||item.label.toLowerCase().includes(query.toLowerCase()));
  const toggle=(id:string,checked:boolean)=>onChange(checked?Array.from(new Set([...selected,id])):selected.filter(value=>value!==id));
  return <div className="ax-hub-checklist">
    <div className="ax-hub-checklist__head"><strong>{title}</strong><span>{selected.length} selected</span></div>
    {searchable&&<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={"Search "+title.toLowerCase()+"…"} aria-label={"Search "+title}/>}
    <div className="ax-hub-checklist__actions"><button type="button" onClick={()=>onChange(Array.from(new Set([...selected,...filtered.map(item=>item.id)])))}>Select visible</button><button type="button" onClick={()=>onChange([])}>Clear</button></div>
    <div className="ax-hub-checklist__items">{filtered.map(item=><label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={event=>toggle(item.id,event.target.checked)}/><span>{item.label}</span></label>)}{filtered.length===0&&<small>No matching options.</small>}</div>
  </div>;
}
export default function IntelligenceHubExplorer({properties,contacts,modules,moduleFields,groups,onOpenModule,onEditRecord,onEditFollowUp}:Props) {
  const [moduleIds,setModuleIds]=useState<string[]>([]);
  const [location,setLocation]=useState("");
  const [areaMin,setAreaMin]=useState("");const [areaMax,setAreaMax]=useState("");const [areaUnit,setAreaUnit]=useState("sq ft");
  const [srMin,setSrMin]=useState("");const [srMax,setSrMax]=useState("");
  const [valueMin,setValueMin]=useState("");const [valueMax,setValueMax]=useState("");
  const [marketMin,setMarketMin]=useState("");const [marketMax,setMarketMax]=useState("");
  const [primaryIds,setPrimaryIds]=useState<string[]>([]);const [followIds,setFollowIds]=useState<string[]>([]);
  const [primaryGroups,setPrimaryGroups]=useState<string[]>([]);const [followGroups,setFollowGroups]=useState<string[]>([]);
  const [showFilters,setShowFilters]=useState(false);
  const [quickQuery,setQuickQuery]=useState("");
  const [selectedRecord,setSelectedRecord]=useState<HubRecord|null>(null);
  const [reportGroup,setReportGroup]=useState("all");
  const [includePrimary,setIncludePrimary]=useState(true);const [includeFollow,setIncludeFollow]=useState(true);
  const [includePrimaryGroup,setIncludePrimaryGroup]=useState(true);const [includeFollowGroup,setIncludeFollowGroup]=useState(true);
  const [reportBusy,setReportBusy]=useState(false);

  const canonicalGroupIds=(ids:string[])=>Array.from(new Set(ids.map(token=>groups.find(group=>group.id===token||group.jid===token||group.name.toLowerCase()===token.toLowerCase())?.id||"").filter(Boolean)));
  const primaryGroupOptions=useMemo(()=>{
    const usedIds=new Set(properties.flatMap(record=>canonicalGroupIds(keysOf(record,"primary"))));
    return groups.filter(group=>usedIds.has(group.id)).map(group=>({id:group.id,label:group.name})).sort((a,b)=>a.label.localeCompare(b.label));
  },[groups,properties]);
  const followGroupOptions=useMemo(()=>{
    const usedIds=new Set(properties.flatMap(record=>canonicalGroupIds(keysOf(record,"follow"))));
    return groups.filter(group=>usedIds.has(group.id)).map(group=>({id:group.id,label:group.name})).sort((a,b)=>a.label.localeCompare(b.label));
  },[groups,properties]);
  const moduleOptions=modules.map(item=>({id:item.name,label:item.name+" · "+(item.group||"Workspace")}));
  const usedPrimaryIds=new Set(properties.flatMap(record=>recordPrimaryIds(record,contacts)));
  const usedFollowIds=new Set(properties.flatMap(record=>recordFollowIds(record)));
  const primaryContactOptions=contacts.filter(person=>usedPrimaryIds.has(person.id)).map(person=>({id:person.id,label:person.name+(person.role?" · "+person.role:"")+(person.phone?" · "+person.phone:"")})).sort((a,b)=>a.label.localeCompare(b.label));
  const followContactOptions=contacts.filter(person=>usedFollowIds.has(person.id)).map(person=>({id:person.id,label:person.name+(person.role?" · "+person.role:"")+(person.phone?" · "+person.phone:"")})).sort((a,b)=>a.label.localeCompare(b.label));
  const filtered=useMemo(()=>properties.filter(record=>{
    if(quickQuery.trim()){
      const searchText=[
        record.title,record.module,record.location,record.status,record.contact,record.surveyNumber,
        record.ownershipDetails,record.notes,record.nextAction,
        ...Object.values(record.moduleData||{}),
        ...recordPrimaryIds(record,contacts).map(id=>contacts.find(item=>item.id===id)?.name||""),
        ...recordFollowIds(record).map(id=>contacts.find(item=>item.id===id)?.name||"")
      ].join(" ").toLocaleLowerCase();
      if(!searchText.includes(quickQuery.trim().toLocaleLowerCase()))return false;
    }
    if(moduleIds.length&& !moduleIds.includes(record.module))return false;
    if(location.trim()&&!String(record.location||"").toLowerCase().includes(location.trim().toLowerCase()))return false;
    const factor=AREA_FACTORS[areaUnit]||1, area=Number(record.areaValue||0)*(AREA_FACTORS[record.areaUnit||"sq ft"]||1)/factor;
    const loArea=parseRange(areaMin),hiArea=parseRange(areaMax);
    if(loArea!==null&&loArea!==undefined&&(Number.isNaN(loArea)||!record.areaValue||area<loArea))return false;
    if(hiArea!==null&&hiArea!==undefined&&(Number.isNaN(hiArea)||!record.areaValue||area>hiArea))return false;
    const fields=moduleFields[record.module]||[];
    const sr=parseIndianAmount(record.ratePerUnit||findMoney(record,fields,"sr")||"")||0;
    const value=parseIndianAmount(record.value||"")||0,market=parseIndianAmount(findMoney(record,fields,"market")||"")||0;
    const srLo=parseRange(srMin),srHi=parseRange(srMax),valueLo=parseRange(valueMin),valueHi=parseRange(valueMax),marketLo=parseRange(marketMin),marketHi=parseRange(marketMax);
    if(srLo!==null&&srLo!==undefined&&(Number.isNaN(srLo)||!sr||sr<srLo))return false;
    if(srHi!==null&&srHi!==undefined&&(Number.isNaN(srHi)||!sr||sr>srHi))return false;
    if(valueLo!==null&&valueLo!==undefined&&(Number.isNaN(valueLo)||!record.value||value<valueLo))return false;
    if(valueHi!==null&&valueHi!==undefined&&(Number.isNaN(valueHi)||!record.value||value>valueHi))return false;
    if(marketLo!==null&&marketLo!==undefined&&(Number.isNaN(marketLo)||!market||market<marketLo))return false;
    if(marketHi!==null&&marketHi!==undefined&&(Number.isNaN(marketHi)||!market||market>marketHi))return false;
    const prim=recordPrimaryIds(record,contacts),follow=recordFollowIds(record);
    if(primaryIds.length&&!primaryIds.some(id=>prim.includes(id)))return false;
    if(followIds.length&&!followIds.some(id=>follow.includes(id)))return false;
    const pg=keysOf(record,"primary"),fg=keysOf(record,"follow");
    if(primaryGroups.length&&!primaryGroups.some(id=>canonicalGroupIds(pg).includes(id)))return false;
    if(followGroups.length&&!followGroups.some(id=>canonicalGroupIds(fg).includes(id)))return false;
    return true;
  }),[properties,quickQuery,moduleIds,location,areaMin,areaMax,areaUnit,srMin,srMax,valueMin,valueMax,marketMin,marketMax,primaryIds,followIds,primaryGroups,followGroups,contacts,moduleFields]);
  const totals=useMemo(()=>filtered.reduce((acc,record)=>({value:acc.value+(parseIndianAmount(record.value||"")||0),count:acc.count+1}),{value:0,count:0}),[filtered]);
  const clearFilters=()=>{setQuickQuery("");setModuleIds([]);setLocation("");setAreaMin("");setAreaMax("");setAreaUnit("sq ft");setSrMin("");setSrMax("");setValueMin("");setValueMax("");setMarketMin("");setMarketMax("");setPrimaryIds([]);setFollowIds([]);setPrimaryGroups([]);setFollowGroups([]);};
  const labelNames=(ids:string[])=>ids.map(id=>contacts.find(person=>person.id===id)?.name).filter(Boolean).join(", ");
  const reportRows=()=>{
    const data=filtered.map(record=>{
      const prim=labelNames(recordPrimaryIds(record,contacts));
      const follow=labelNames(recordFollowIds(record));
      const primGroup=includePrimaryGroup?resolveGroupLabels(keysOf(record,"primary"),groups).join(", "):"";
      const followGroup=includeFollowGroup?resolveGroupLabels(keysOf(record,"follow"),groups).join(", "):"";
      const next=record.nextFollowUpDate||parseFollowUps(record.moduleData).map(entry=>entry.date+(entry.time?" "+entry.time:"")).filter(Boolean).join("; ");
      const customDetails=(moduleFields[record.module]||[]).filter(field=>String(record.moduleData?.[field.key]||"").trim()).map(field=>field.label+": "+(isIndianAmountLabel(field.label)?money(record.moduleData?.[field.key]||""):String(record.moduleData?.[field.key])));
      const followDetails=parseFollowUps(record.moduleData).map(entry=>entry.date+(entry.time?" "+entry.time:"")+" · "+entry.description+" ("+entry.status+", "+entry.priority+")");
      return {record,title:record.title,module:record.module,location:record.location||"",value:money(record.value||""),srRate:money(record.ratePerUnit||findMoney(record,moduleFields[record.module]||[],"sr")),marketRate:money(findMoney(record,moduleFields[record.module]||[],"market")),settlementValue:money(findMoney(record,moduleFields[record.module]||[],"settlement")),area:record.areaValue?String(record.areaValue)+" "+(record.areaUnit||"sq ft"):"",primaryContact:includePrimary?prim:"",followUpContact:includeFollow?follow:"",primaryGroup:primGroup,followUpGroup:followGroup,contactSummary:[includePrimary?("Primary: "+prim):"",primGroup?("Primary group: "+primGroup):""].filter(Boolean).join(" | "),followUpSummary:[includeFollow?("Follow-up: "+follow):"",followGroup?("Follow-up group: "+followGroup):"",next?"Date/time: "+next:""].filter(Boolean).join(" | "),detailsSummary:[ "Status: "+(record.status||"Unspecified"),record.targetDeadline?"Deadline: "+record.targetDeadline:"",record.nextAction?"Next action: "+record.nextAction:"",...customDetails,...followDetails,record.notes?"Notes: "+record.notes:"" ].filter(Boolean).join("\n")};
    });
    if(reportGroup==="primary")data.sort((a,b)=>a.contactSummary.localeCompare(b.contactSummary)||a.title.localeCompare(b.title));
    else if(reportGroup==="follow")data.sort((a,b)=>a.followUpSummary.localeCompare(b.followUpSummary)||a.title.localeCompare(b.title));
    else if(reportGroup==="date")data.sort((a,b)=>a.followUpSummary.localeCompare(b.followUpSummary)||a.title.localeCompare(b.title));
    return data;
  };
  const exportReport=(kind:"pdf"|"pptx")=>{
    setReportBusy(true);
    try{const data=reportRows();const subtitle="Intelligence Hub · "+filtered.length+" filtered records · Recorded value / exposure "+money(totals.value)+(reportGroup==="primary"?" · Primary-contact-wise":reportGroup==="follow"?" · Follow-up-contact-wise":reportGroup==="date"?" · Follow-up date/time-wise":" · All filtered records");if(kind==="pdf")downloadIntelligencePdf("Intelligence Hub",subtitle,data);else downloadIntelligencePptx("Intelligence Hub",subtitle,data);}
    finally{window.setTimeout(()=>setReportBusy(false),700);}
  };
  const activeSelectedRecord=selectedRecord?properties.find(record=>record.id===selectedRecord.id)||selectedRecord:null;
  const selectedFollowUps=activeSelectedRecord?(()=>{const saved=parseFollowUps(activeSelectedRecord.moduleData);const legacy=legacyRecordFollowUp(activeSelectedRecord);return saved.length?saved:(legacy?[legacy]:[]);})():[];
  return <section className="ax-hub-explorer data-panel">
    <div className="ax-hub-explorer__head"><div><span className="section-kicker">INSIGHTS · SAVED RECORDS</span><h2>Search your records.</h2><p>Start with a name, address, module or contact. Advanced filters and report settings stay out of the way until needed.</p></div><div className="ax-hub-explorer__head-actions"><button type="button" className="secondary-button" onClick={()=>setShowFilters(value=>!value)}><Filter size={15}/>{showFilters?"Hide filters":"Show filters"}</button><button type="button" className="secondary-button" onClick={clearFilters}>Clear all filters</button></div></div>
    <label className="ax-hub-quick-search"><Search size={17}/><input type="search" value={quickQuery} onChange={event=>setQuickQuery(event.target.value)} placeholder="Search name, address, contact or reference…" aria-label="Search all saved records"/>{quickQuery&&<button type="button" aria-label="Clear record search" onClick={()=>setQuickQuery("")}><X size={14}/></button>}<span>{filtered.length.toLocaleString("en-IN")} matches</span></label>
    {showFilters&&<div className="ax-hub-filter-grid">
      <CheckList title="Module type" items={moduleOptions} selected={moduleIds} onChange={setModuleIds}/>
      <div className="ax-hub-filter-field"><label><MapPin size={14}/> Location search</label><input value={location} onChange={event=>setLocation(event.target.value)} placeholder="Search location / collateral"/></div>
      <div className="ax-hub-filter-field"><label>Area / size range</label><div className="ax-hub-range"><input value={areaMin} onChange={event=>setAreaMin(event.target.value)} placeholder="From" inputMode="decimal"/><input value={areaMax} onChange={event=>setAreaMax(event.target.value)} placeholder="To" inputMode="decimal"/><select value={areaUnit} onChange={event=>setAreaUnit(event.target.value)}>{AREA_UNITS.map(unit=><option key={unit}>{unit}</option>)}</select></div></div>
      <div className="ax-hub-filter-field"><label>SR / guidance rate (₹)</label><div className="ax-hub-range"><input value={srMin} onChange={event=>setSrMin(event.target.value)} placeholder="From (e.g. 2 Cr)"/><input value={srMax} onChange={event=>setSrMax(event.target.value)} placeholder="To (e.g. 5 Cr)"/></div></div>
      <div className="ax-hub-filter-field"><label>Value / exposure (₹)</label><div className="ax-hub-range"><input value={valueMin} onChange={event=>setValueMin(event.target.value)} placeholder="From"/><input value={valueMax} onChange={event=>setValueMax(event.target.value)} placeholder="To"/></div></div>
      <div className="ax-hub-filter-field"><label>Market value / rate (₹)</label><div className="ax-hub-range"><input value={marketMin} onChange={event=>setMarketMin(event.target.value)} placeholder="From"/><input value={marketMax} onChange={event=>setMarketMax(event.target.value)} placeholder="To"/></div></div>
      <CheckList title="Primary contact" items={primaryContactOptions} selected={primaryIds} onChange={setPrimaryIds}/>
      <CheckList title="Follow-up contact" items={followContactOptions} selected={followIds} onChange={setFollowIds}/>
      <CheckList title="Primary WhatsApp group" items={primaryGroupOptions} selected={primaryGroups} onChange={setPrimaryGroups}/>
      <CheckList title="Follow-up WhatsApp group" items={followGroupOptions} selected={followGroups} onChange={setFollowGroups}/>
    </div>}
    <div className="ax-hub-export-panel">
      <div className="ax-hub-export-summary"><strong>{filtered.length.toLocaleString("en-IN")} matching records</strong><span>Recorded value / exposure: {money(totals.value)}</span></div>
      <details className="ax-hub-report-options"><summary>Report output choices</summary>
        <div className="ax-hub-export-options">
          <label>Report scope<select value={reportGroup} onChange={event=>setReportGroup(event.target.value)}><option value="all">All filtered records</option><option value="primary">Primary-contact-wise</option><option value="follow">Follow-up-contact-wise</option><option value="date">Follow-up date/time-wise</option></select></label>
          <label><input type="checkbox" checked={includePrimary} onChange={event=>setIncludePrimary(event.target.checked)}/> Include primary names</label>
          <label><input type="checkbox" checked={includeFollow} onChange={event=>setIncludeFollow(event.target.checked)}/> Include follow-up names</label>
          <label><input type="checkbox" checked={includePrimaryGroup} onChange={event=>setIncludePrimaryGroup(event.target.checked)}/> Include primary groups</label>
          <label><input type="checkbox" checked={includeFollowGroup} onChange={event=>setIncludeFollowGroup(event.target.checked)}/> Include follow-up groups</label>
        </div>
      </details>
      <div className="ax-hub-export-buttons"><button type="button" className="secondary-button" disabled={reportBusy} onClick={()=>exportReport("pdf")}><FileDown size={15}/> Download PDF</button><button type="button" className="primary-button" disabled={reportBusy} onClick={()=>exportReport("pptx")}><Download size={15}/> Download PPT</button></div>
    </div>
    <div className="ax-hub-results-wrap"><table className="ax-hub-results"><thead><tr><th>Record / module</th><th>Location</th><th>Value / exposure</th><th>SR rate</th><th>Market rate</th><th>Settlement value</th><th>Area</th><th>Primary / follow-up</th><th>Follow-up date / time</th></tr></thead><tbody>
      {filtered.map(record=>{
        const primary=labelNames(recordPrimaryIds(record,contacts)),follow=labelNames(recordFollowIds(record)),entries=parseFollowUps(record.moduleData),next=entries[0]||null;
        const sr=record.ratePerUnit||findMoney(record,moduleFields[record.module]||[],"sr");
        return <tr key={record.id}><td data-label="Record / module"><button type="button" className="ax-hub-record-link" onClick={()=>setSelectedRecord(record)}><strong>{record.title}</strong><small>{record.module} · {record.status||"Unspecified"}</small></button></td><td data-label="Location">{record.location||"—"}</td><td data-label="Value / exposure">{money(record.value||"")}</td><td data-label="SR rate">{money(sr)}</td><td data-label="Market rate">{money(findMoney(record,moduleFields[record.module]||[],"market"))}</td><td data-label="Settlement value">{money(findMoney(record,moduleFields[record.module]||[],"settlement"))}</td><td data-label="Area">{record.areaValue?record.areaValue+" "+(record.areaUnit||"sq ft"):"—"}</td><td data-label="Primary / follow-up"><button type="button" className="ax-hub-text-link" onClick={()=>setSelectedRecord(record)}>{primary?"P: "+primary:"Primary: —"}<br/>{follow?"F: "+follow:"Follow-up: —"}</button></td><td data-label="Follow-up date / time"><button type="button" className="ax-hub-text-link" aria-haspopup="dialog" data-testid={"hub-date-open-"+record.id} onClick={()=>setSelectedRecord(record)}>{next?next.date+(next.time?" · "+next.time:""):(record.nextFollowUpDate||"No follow-up date")}</button></td></tr>;
      })}
      {filtered.length===0&&<tr><td colSpan={9}>No saved records match the selected filters.</td></tr>}
    </tbody></table></div>
    {activeSelectedRecord&&<div className="ax-hub-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSelectedRecord(null);}}><section className="ax-hub-record-modal" role="dialog" aria-modal="true" aria-label={"Record details: "+activeSelectedRecord.title}>
      <div className="ax-hub-record-modal__head"><div><span className="section-kicker">{activeSelectedRecord.module}</span><h2>{activeSelectedRecord.title}</h2><p>{activeSelectedRecord.location||"Location not entered"} · {activeSelectedRecord.status||"Unspecified"}</p></div><button type="button" aria-label="Close record details" onClick={()=>setSelectedRecord(null)}><X size={18}/></button></div>
      <div className="ax-hub-record-modal__grid">
        {[["Record / module",activeSelectedRecord.module],["Status",activeSelectedRecord.status||"—"],["Manual address",activeSelectedRecord.location||"—"],["GPS coordinates",[activeSelectedRecord.moduleData?.__gpsLatitude,activeSelectedRecord.moduleData?.__gpsLongitude].filter(Boolean).join(", ")||"—"],["GPS-detected address",activeSelectedRecord.moduleData?.__gpsResolvedAddress||"—"],["Value / exposure",money(activeSelectedRecord.value||"")],["SR / guidance rate",money(activeSelectedRecord.ratePerUnit||findMoney(activeSelectedRecord,moduleFields[activeSelectedRecord.module]||[],"sr"))],["Market rate",money(findMoney(activeSelectedRecord,moduleFields[activeSelectedRecord.module]||[],"market"))],["Settlement value",money(findMoney(activeSelectedRecord,moduleFields[activeSelectedRecord.module]||[],"settlement"))],["Area",activeSelectedRecord.areaValue?activeSelectedRecord.areaValue+" "+(activeSelectedRecord.areaUnit||"sq ft"):"—"],["Survey / property ID",activeSelectedRecord.surveyNumber||"—"],["Ownership / parties",activeSelectedRecord.ownershipDetails||"—"],["Primary contact",labelNames(recordPrimaryIds(activeSelectedRecord,contacts))||activeSelectedRecord.contact||"—"],["Follow-up contacts",labelNames(recordFollowIds(activeSelectedRecord))||"—"],["Primary groups",resolveGroupLabels(keysOf(activeSelectedRecord,"primary"),groups).join(", ")||"—"],["Follow-up groups",resolveGroupLabels(keysOf(activeSelectedRecord,"follow"),groups).join(", ")||"—"],["Target deadline",activeSelectedRecord.targetDeadline||"—"],["Next action",activeSelectedRecord.nextAction||"—"],["Notes / evidence",activeSelectedRecord.notes||"—"]].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}
        {(moduleFields[activeSelectedRecord.module]||[]).filter(field=>String(activeSelectedRecord.moduleData?.[field.key]||"").trim()).map(field=><article key={field.key}><span>{field.label}</span><strong>{isIndianAmountLabel(field.label)?money(activeSelectedRecord.moduleData?.[field.key]||""):String(activeSelectedRecord.moduleData?.[field.key])}</strong></article>)}
      </div>
      {activeSelectedRecord.notes&&<div className="ax-hub-modal-followups"><h3>Notes / evidence</h3><p>{activeSelectedRecord.notes}</p></div>}
      <div className="ax-hub-modal-followups"><h3><CalendarClock size={16}/> Follow-up entries</h3>{selectedFollowUps.length?selectedFollowUps.map(entry=><article key={entry.id}><div><strong>{entry.description}</strong><small>{entry.date}{entry.time?" · "+entry.time:" · Time not set"} · {entry.status} · {entry.priority}</small><small>{labelNames(entry.contactIds)}</small></div><button type="button" className="secondary-button" onClick={()=>onEditFollowUp(activeSelectedRecord,entry)}>Edit date / time and follow-up</button></article>):<p>No structured follow-up entries are saved on this record.</p>}</div>
      <div className="ax-hub-modal-actions"><button type="button" className="secondary-button" onClick={()=>onOpenModule(activeSelectedRecord.module)}>Open this module</button><button type="button" className="primary-button" onClick={()=>onEditRecord(activeSelectedRecord)}>Edit record</button></div>
    </section></div>}
    <p className="ax-hub-footnote">Filters only match fields present on saved records. Group filters resolve saved group IDs, JIDs or names; no contact or WhatsApp-group association is invented.</p>
  </section>;
}
