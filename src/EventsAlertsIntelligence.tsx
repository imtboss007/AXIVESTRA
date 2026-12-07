import {useMemo,useState} from "react";
import type {FormEvent} from "react";
import {ALERT_CATEGORIES,ALERT_FREQUENCIES,ALERT_SEVERITIES,evaluateAlertRules,summarizeAlertHistory,validateAlertRule} from "./lib/events-alerts-intelligence.mjs";
type Row=Record<string,any>&{id:string;kind:string};
type Props={records:Row[];onChange:(rows:Row[])=>void;entities:Row[];companyRole?:string};
const clean=(v:unknown)=>String(v??"").trim();
const title=(v:unknown)=>clean(v).replace(/_/g," ").replace(/\\b\\w/g,c=>c.toUpperCase());
const today=()=>new Date().toISOString().slice(0,10);
const makeId=()=>globalThis.crypto?.randomUUID?.()||"al-"+Date.now().toString(36);
function toEvent(row:Row){
 const kind=row.kind;
 let category:string|undefined;
 if(kind==="patent_event"||kind==="patent_record"||row.signalType==="patent_publication")category="patent_activity";
 else if(kind==="early_signal"){
  const map:Record<string,string>={research_publication:"research_publication",research_grant:"grant_deadline",government_programme:"grant_deadline",funding_announcement:"investment_round",acquisition:"acquisition_exit",product_launch:"product_launch",regulatory_update:"regulatory_update",public_filing:"public_filing",startup_announcement:"investment_round"};
  category=map[row.signalType]||"other";
 } else if(kind==="portfolio_milestone"||kind==="portfolio_metric"||kind==="portfolio_valuation"||kind==="portfolio_exit")category="portfolio_change";
 else if(kind==="funding_opportunity")category="grant_deadline";
 if(!category)return null;
 const observedAt=clean(row.observedAt||row.eventDate||row.targetDate||row.reportedAt||row.occurredAt||row.publicationDate||row.priorityDate);
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(observedAt))return null;
 return {id:clean(row.id),category,title:clean(row.title||row.name||row.metricName||row.eventType||"AXIVESTRA record"),summary:clean(row.summary||row.notes||row.claimsSummary),observedAt,sourceUrl:clean(row.sourceUrl||row.evidenceUrl||"https://example.invalid/"),sourceName:clean(row.sourceName||row.source||"AXIVESTRA record"),evidenceRef:clean(row.evidenceRef||row.reference||row.sourceUrl||row.id),entityId:clean(row.relatedEntityId||row.companyEntityId||row.entityId||row.startupEntityId),externalId:clean(row.externalId||row.publicationNumber||row.applicationNumber||row.id)};
}
export default function EventsAlertsIntelligence({records,onChange,entities,companyRole}:Props){
 const [form,setForm]=useState({name:"",category:"patent_activity",frequency:"manual",severity:"watch",entityId:"",keyword:"",sourceAllowlist:""});
 const [notice,setNotice]=useState("");
 const [preview,setPreview]=useState<any>(null);
 const readOnly=companyRole==="read_only";
 const rules=useMemo(()=>records.filter(x=>x.kind==="alert_rule"),[records]);
 const history=useMemo(()=>records.filter(x=>x.kind==="alert_history"),[records]);
 const sourceEvents=useMemo(()=>records.map(toEvent).filter(Boolean),[records]);
 const summary=summarizeAlertHistory(history);
 const saveRule=(e:FormEvent)=>{e.preventDefault();const rule={id:makeId(),kind:"alert_rule",...form,enabled:true,sourceAllowlist:form.sourceAllowlist.split(/[,;\\n]+/).map(x=>x.trim()).filter(Boolean),createdAt:new Date().toISOString()};const issues=validateAlertRule(rule);if(issues.length){setNotice(issues.join(" "));return;}onChange([...records,rule]);setForm({name:"",category:"patent_activity",frequency:"manual",severity:"watch",entityId:"",keyword:"",sourceAllowlist:""});setNotice("Monitoring rule saved. It will only evaluate evidence records already stored in this workspace.");};
 const runPreview=()=>{const result=evaluateAlertRules(sourceEvents,rules,history,{now:today()});setPreview(result);setNotice(result.alerts.length+" new alert candidate(s) found. Nothing was sent.");};
 const savePreview=()=>{if(!preview)return;const rows=preview.alerts.map((x:any)=>({...x,kind:"alert_history"}));onChange([...records,...rows]);setPreview(null);setNotice("Alert candidates saved to the review queue.");};
 const updateStatus=(item:Row,status:"acknowledged"|"dismissed")=>onChange(records.map(x=>x.id===item.id?{...x,status,reviewedAt:new Date().toISOString()}:x));
 return <div className="ax-capital-grid">
  <section className="data-panel ax-capital-panel"><div className="section-heading"><div><h2>Events, alerts and research monitoring</h2><p>Rule-based, evidence-first monitoring across saved patents, research signals, funding records and portfolio events. Evaluation is manual and local to this workspace.</p></div></div>
   <div className="ax-capital-control-grid"><div><strong>{rules.length}</strong><span>Monitoring rules</span></div><div><strong>{summary.pending_review}</strong><span>Pending review</span></div><div><strong>{summary.acknowledged}</strong><span>Acknowledged</span></div><div><strong>{summary.dismissed}</strong><span>Dismissed</span></div></div>
   <form className="ax-capital-form" onSubmit={saveRule}>
    <h3>Create a monitoring rule</h3>
    <label>Rule name<input required maxLength={120} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
    <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{ALERT_CATEGORIES.map(x=><option key={x} value={x}>{title(x)}</option>)}</select></label>
    <div className="form-two"><label>Frequency<select value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}>{ALERT_FREQUENCIES.map(x=><option key={x} value={x}>{title(x)}</option>)}</select></label><label>Severity<select value={form.severity} onChange={e=>setForm({...form,severity:e.target.value})}>{ALERT_SEVERITIES.map(x=><option key={x} value={x}>{title(x)}</option>)}</select></label></div>
    <label>Entity filter<select value={form.entityId} onChange={e=>setForm({...form,entityId:e.target.value})}><option value="">All entities</option>{entities.map(x=><option key={x.id} value={x.id}>{clean(x.name)}</option>)}</select></label>
    <label>Keyword<input maxLength={120} value={form.keyword} onChange={e=>setForm({...form,keyword:e.target.value})} placeholder="Optional title or summary keyword"/></label>
    <label>Source origin allowlist (optional, HTTPS URLs separated by commas)<textarea rows={2} value={form.sourceAllowlist} onChange={e=>setForm({...form,sourceAllowlist:e.target.value})} placeholder="https://patents.google.com, https://example.gov"/></label>
    <button className="primary-button" type="submit" disabled={readOnly}>Save monitoring rule</button>
   </form>
   <div className="ax-capital-record-list">{rules.map(rule=><article key={rule.id}><div><strong>{clean(rule.name)}</strong><small>{title(rule.category)} · {title(rule.frequency)} · {title(rule.severity)}</small><small>{rule.entityId?clean(entities.find(x=>x.id===rule.entityId)?.name):"All entities"} · {rule.keyword?"Keyword: "+clean(rule.keyword):"No keyword"} · {rule.enabled?"Enabled":"Disabled"}</small></div>{!readOnly&&<button type="button" className="secondary-button" onClick={()=>onChange(records.map(x=>x.id===rule.id?{...x,enabled:!x.enabled}:x))}>{rule.enabled?"Disable":"Enable"}</button>}</article>)}{rules.length===0&&<p className="ax-capital-empty">No monitoring rules configured.</p>}</div>
   <button type="button" className="primary-button" onClick={runPreview} disabled={!rules.some(x=>x.enabled)}>Preview matching records ({sourceEvents.length} eligible records)</button>
   {preview&&<div className="ax-capital-warning"><strong>Preview: {preview.alerts.length} new alerts</strong><p>{preview.notice}</p>{preview.errors.map((x:any,i:number)=><p key={i}>Validation issue: {(x.issues||[]).join(" ")}</p>)}{preview.suppressed.length>0&&<p>{preview.suppressed.length} duplicates or future-dated events suppressed.</p>}{preview.alerts.map((x:any)=><p key={x.id}>{x.title} · {title(x.category)} · {title(x.severity)} · {x.sourceName}</p>)}<button type="button" className="primary-button" onClick={savePreview} disabled={readOnly||preview.alerts.length===0}>Save candidates for human review</button></div>}
  </section>
  <section className="data-panel ax-capital-panel"><div className="section-heading"><div><h2>Alert review history</h2><p>Review state, source provenance and deterministic duplicate suppression.</p></div></div>
   <div className="ax-capital-record-list">{history.slice().sort((a,b)=>clean(b.createdAt).localeCompare(clean(a.createdAt))).map(item=><article key={item.id}><div><span className="ax-capital-tag">{title(item.status)}</span><strong>{clean(item.title)}</strong><small>{title(item.category)} · {title(item.severity)} · {clean(item.sourceName)}</small><small>{clean(item.evidenceRef)}</small><small>Observed {clean(item.observedAt)} · Rule {clean(item.ruleId)}</small></div>{!readOnly&&item.status==="pending_review"&&<div className="ax-capital-row-actions"><button type="button" className="secondary-button" onClick={()=>updateStatus(item,"acknowledged")}>Acknowledge</button><button type="button" className="secondary-button" onClick={()=>updateStatus(item,"dismissed")}>Dismiss</button></div>}</article>)}{history.length===0&&<p className="ax-capital-empty">No alert history yet. Create a rule and preview existing records.</p>}</div>
  </section>
  {notice&&<div className="notice">{notice}<button type="button" onClick={()=>setNotice("")}>×</button></div>}
 </div>;
}
