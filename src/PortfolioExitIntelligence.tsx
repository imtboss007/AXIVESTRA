import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Activity, Building2, CalendarClock, CircleDollarSign, Plus, TrendingUp } from "lucide-react";
import {
  PORTFOLIO_EXIT_TYPES, PORTFOLIO_INSTRUMENT_TYPES, PORTFOLIO_METRIC_CATEGORIES,
  PORTFOLIO_MILESTONE_STATUSES, PORTFOLIO_VALUATION_BASES, buildPortfolioCompanyReport,
  evaluatePortfolioSignals, getFollowOnReadiness, summarizePortfolio, validatePortfolioExit,
  validatePortfolioInvestmentEvent, validatePortfolioMetric, validatePortfolioMilestone,
  validatePortfolioPosition, validatePortfolioValuation
} from "./lib/portfolio-intelligence.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
const clean = (value: unknown) => String(value ?? "").trim();
const today = () => new Date().toISOString().slice(0,10);
const makeId = () => globalThis.crypto?.randomUUID?.() || "port-"+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const title = (value: unknown) => clean(value).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const money = (value: unknown,currency: unknown) => {
  const amount=Number(value), code=clean(currency||"INR").toUpperCase();
  if(!Number.isFinite(amount)) return "—";
  try { return new Intl.NumberFormat("en-IN",{style:"currency",currency:code,maximumFractionDigits:0}).format(amount); }
  catch { return amount.toLocaleString("en-IN")+" "+code; }
};

export default function PortfolioExitIntelligence({records,onChange,entities,companyRole}:Props) {
  const [notice,setNotice]=useState("");
  const [selectedPosition,setSelectedPosition]=useState("");
  const [selectedCompany,setSelectedCompany]=useState("");
  const [position,setPosition]=useState({fundEntityId:"",companyEntityId:"",instrumentType:"ordinary_equity",investedAmount:"",currency:"INR",investmentDate:today(),status:"active",ownershipPercentage:"",trancheReference:"",evidenceRef:"",notes:""});
  const [event,setEvent]=useState({positionId:"",eventType:"follow_on",amount:"",currency:"INR",occurredAt:today(),status:"recorded",reference:"",evidenceRef:"",notes:""});
  const [milestone,setMilestone]=useState({companyEntityId:"",title:"",category:"business",status:"planned",targetDate:today(),completedAt:"",evidenceRef:"",notes:""});
  const [metric,setMetric]=useState({companyEntityId:"",metricName:"Revenue",category:"financial",value:"",unit:"INR",periodStart:today(),periodEnd:today(),reportedAt:today(),dataStatus:"reported",evidenceRef:"",notes:""});
  const [valuation,setValuation]=useState({positionId:"",valuationAmount:"",currency:"INR",valuationDate:today(),valuationBasis:"last_funding_round",reviewStatus:"draft",approvalEvidenceRef:"",evidenceRef:"",notes:""});
  const [exit,setExit]=useState({positionId:"",exitType:"merger_acquisition",status:"proposed",eventDate:today(),completedAt:"",proceedsAmount:"",currency:"INR",proceedsType:"cash",counterparty:"",reference:"",evidenceRef:"",notes:""});
  const readOnly=companyRole==="read_only";
  const funds=entities.filter(row=>row.entityType==="fund");
  const companies=entities.filter(row=>["startup","company"].includes(clean(row.entityType)));
  const positions=useMemo(()=>records.filter(row=>row.kind==="portfolio_position"),[records]);
  const selected=selectedPosition || clean(positions[0]?.id);
  const portfolio=summarizePortfolio(records);
  const signals=evaluatePortfolioSignals(records);
  const append=(row:RecordItem)=>onChange([...records,row]);
  const save=(kind:string,input:Record<string,unknown>,validate:(input:Record<string,unknown>,records:RecordItem[])=>string[],reset:()=>void)=>{
    if(readOnly)return;
    const issues=validate(input,records);
    if(issues.length){setNotice(issues.join(" "));return;}
    const now=new Date().toISOString();
    append({id:makeId(),kind,...input,createdAt:now,updatedAt:now} as RecordItem);
    reset();setNotice(title(kind)+" saved with its evidence reference.");
  };
  const savePosition=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const input={...position,investedAmount:Number(position.investedAmount),ownershipPercentage:position.ownershipPercentage===""?null:Number(position.ownershipPercentage)};save("portfolio_position",input,validatePortfolioPosition,()=>setPosition({...position,investedAmount:"",ownershipPercentage:"",trancheReference:"",evidenceRef:"",notes:""}));};
  const saveEvent=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const input={...event,amount:Number(event.amount)};save("portfolio_investment_event",input,validatePortfolioInvestmentEvent,()=>setEvent({...event,amount:"",reference:"",evidenceRef:"",notes:""}));};
  const saveMilestone=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const input={...milestone,completedAt:milestone.status==="completed"?milestone.completedAt:""};save("portfolio_milestone",input,validatePortfolioMilestone,()=>setMilestone({...milestone,title:"",evidenceRef:"",notes:""}));};
  const saveMetric=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const input={...metric,value:Number(metric.value)};save("portfolio_metric",input,validatePortfolioMetric,()=>setMetric({...metric,value:"",evidenceRef:"",notes:""}));};
  const saveValuation=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const input={...valuation,valuationAmount:Number(valuation.valuationAmount)};save("portfolio_valuation",input,validatePortfolioValuation,()=>setValuation({...valuation,valuationAmount:"",approvalEvidenceRef:"",evidenceRef:"",notes:""}));};
  const saveExit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const input={...exit,proceedsAmount:exit.status==="completed"?Number(exit.proceedsAmount):undefined,completedAt:exit.status==="completed"?exit.completedAt:""};save("portfolio_exit",input,validatePortfolioExit,()=>setExit({...exit,proceedsAmount:"",completedAt:"",reference:"",evidenceRef:"",notes:""}));};
  const changePositionStatus=(row:RecordItem,nextStatus:string)=>{
    if(readOnly)return;
    const next={...row,status:nextStatus};
    const issues=validatePortfolioPosition(next,records.filter(item=>item.id!==row.id));
    if(issues.length){setNotice(issues.join(" "));return;}
    onChange(records.map(item=>item.id===row.id?{...item,status:nextStatus,updatedAt:new Date().toISOString()}:item));
    setNotice("Investment position lifecycle updated.");
  };
  const readiness=selected?getFollowOnReadiness(records,selected):null;
  const report=selectedCompany?buildPortfolioCompanyReport(records,selectedCompany):null;
  const currencyRows=portfolio.currencies;
  const field=(label:string,control:ReactNode)=><label>{label}{control}</label>;
  return <div className="ax-capital-grid">
    <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Portfolio position registry</h2><p>Fund-to-company investment positions, linked by canonical entity IDs.</p></div><Building2 size={20}/></div>
      <form className="ax-capital-form" onSubmit={savePosition}>
        {field("Fund *",<select required value={position.fundEntityId} onChange={e=>setPosition({...position,fundEntityId:e.target.value})}><option value="">Select fund</option>{funds.map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select>)}
        {field("Portfolio company *",<select required value={position.companyEntityId} onChange={e=>setPosition({...position,companyEntityId:e.target.value})}><option value="">Select company</option>{companies.map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select>)}
        {field("Instrument",<select value={position.instrumentType} onChange={e=>setPosition({...position,instrumentType:e.target.value})}>{PORTFOLIO_INSTRUMENT_TYPES.map(v=><option key={v} value={v}>{title(v)}</option>)}</select>)}
        <div className="form-two">{field("Invested amount *",<input required type="number" min="0.01" step="any" value={position.investedAmount} onChange={e=>setPosition({...position,investedAmount:e.target.value})}/>)}{field("Currency *",<input required maxLength={3} value={position.currency} onChange={e=>setPosition({...position,currency:e.target.value.toUpperCase()})}/>)}</div>
        <div className="form-two">{field("Investment date *",<input required type="date" value={position.investmentDate} onChange={e=>setPosition({...position,investmentDate:e.target.value})}/>)}{field("Ownership %",<input type="number" min="0" max="100" step="any" value={position.ownershipPercentage} onChange={e=>setPosition({...position,ownershipPercentage:e.target.value})}/>)}</div>
        <div className="form-two">{field("Lifecycle",<select value={position.status} onChange={e=>setPosition({...position,status:e.target.value})}>{["active","partially_realised","realised","written_off","cancelled"].map(v=><option key={v}>{v}</option>)}</select>)}{field("Tranche reference",<input value={position.trancheReference} onChange={e=>setPosition({...position,trancheReference:e.target.value})}/>)}</div>
        {field("Evidence locator *",<input required value={position.evidenceRef} onChange={e=>setPosition({...position,evidenceRef:e.target.value})} placeholder="Investment agreement / bank reference / data room file"/> )}
        {field("Notes",<textarea rows={2} value={position.notes} onChange={e=>setPosition({...position,notes:e.target.value})}/>)}
        <button className="primary-button" type="submit" disabled={readOnly||funds.length===0||companies.length===0}><Plus size={15}/> Save position</button>
      </form>
      <div className="ax-capital-record-list">{positions.map(row=><article key={row.id}><div><strong>{clean(entities.find(e=>e.id===row.companyEntityId)?.name)||"Unknown company"}</strong><small>{clean(entities.find(e=>e.id===row.fundEntityId)?.name)||"Unknown fund"} · {title(row.instrumentType)} · {money(row.investedAmount,row.currency)}</small><small>{clean(row.investmentDate)} · {title(row.status)} · {row.ownershipPercentage==null?"Ownership not recorded":String(row.ownershipPercentage)+"%"}</small></div><div className="ax-capital-row-actions">{!readOnly&&<select aria-label="Position lifecycle" value={clean(row.status)} onChange={e=>changePositionStatus(row,e.target.value)}>{["active","partially_realised","realised","written_off","cancelled"].map(v=><option key={v}>{v}</option>)}</select>}<button type="button" className="secondary-button" onClick={()=>{setSelectedPosition(row.id);setSelectedCompany(clean(row.companyEntityId));setEvent({...event,positionId:row.id,currency:clean(row.currency)});setValuation({...valuation,positionId:row.id,currency:clean(row.currency)});setExit({...exit,positionId:row.id,currency:clean(row.currency)});}}>Inspect</button></div></article>)}{positions.length===0&&<p className="ax-capital-empty">No investment positions yet. Create a fund and company in the existing directory first.</p>}</div>
    </section>
    <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Position intelligence</h2><p>Recorded capital, approved marks, realised proceeds and review readiness.</p></div><TrendingUp size={20}/></div>
      {positions.length>0&&field("Selected position",<select value={selected} onChange={e=>{setSelectedPosition(e.target.value);const p=positions.find(x=>x.id===e.target.value);if(p){setSelectedCompany(clean(p.companyEntityId));setEvent({...event,positionId:p.id,currency:clean(p.currency)});setValuation({...valuation,positionId:p.id,currency:clean(p.currency)});setExit({...exit,positionId:p.id,currency:clean(p.currency)});}}}>{positions.map(row=><option key={row.id} value={row.id}>{clean(entities.find(e=>e.id===row.companyEntityId)?.name)||clean(row.companyEntityId)} · {row.id.slice(0,8)}</option>)}</select>)}
      {currencyRows.map(row=><div className="ax-capital-ledger-summary" key={row.currency}><article><strong>{row.currency} portfolio totals</strong><div><span>Positions</span><b>{row.positions}</b></div><div><span>Recorded cost basis</span><b>{money(row.costBasis,row.currency)}</b></div><div><span>Cash exit proceeds</span><b>{money(row.realisedProceeds,row.currency)}</b></div><div><span>Marked positions</span><b>{row.markedPositions}</b></div><small>Marked value includes only positions with approved valuation and recorded ownership.</small></article></div>)}
      {readiness&&<div className="ax-capital-control-grid"><div><strong>{readiness.status==="review_ready"?"Review ready":"Human review"}</strong><span>Follow-on screening · never an approval</span></div></div>}
      {readiness?.reasons.map(reason=><p className="ax-capital-muted" key={reason}>• {reason}</p>)}
      <div className="ax-capital-control-grid"><div><strong>{signals.length}</strong><span>Monitoring signals requiring review</span></div><div><strong>{portfolio.positionCount}</strong><span>Recorded positions</span></div></div>
      {signals.slice(0,8).map((signal,index)=><article className="ax-capital-match" key={signal.type+index}><strong>{title(signal.type)}</strong><small>{clean(signal.companyName)||signal.positionId||signal.title} · {signal.severity||"review"}</small></article>)}
      {selectedCompany&&report?.found&&<div className="ax-capital-panel"><h3>{clean(report.company?.name)} — company report</h3><p>{report.positions?.length||0} positions · {report.milestones?.length||0} milestones · {report.metrics?.length||0} metric observations · {report.valuationHistory?.length||0} valuation marks · {report.exitHistory?.length||0} exits</p><small>{report.provenance||""}</small></div>}
    </section>
    <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Follow-ons and company milestones</h2><p>Record each additional investment and dated company objective.</p></div><CalendarClock size={20}/></div>
      <form className="ax-capital-form" onSubmit={saveEvent}>
        {field("Position *",<select required value={event.positionId||selected} onChange={e=>{const p=positions.find(x=>x.id===e.target.value);setEvent({...event,positionId:e.target.value,currency:clean(p?.currency||event.currency)});}}><option value="">Select position</option>{positions.map(row=><option key={row.id} value={row.id}>{clean(entities.find(e=>e.id===row.companyEntityId)?.name)||row.id}</option>)}</select>)}
        {field("Investment event",<select value={event.eventType} onChange={e=>setEvent({...event,eventType:e.target.value})}>{["follow_on","bridge","additional_purchase","conversion","capital_return","other"].map(v=><option key={v}>{v}</option>)}</select>)}
        <div className="form-two">{field("Amount *",<input required type="number" min="0.01" step="any" value={event.amount} onChange={e=>setEvent({...event,amount:e.target.value})}/>)}{field("Date *",<input required type="date" value={event.occurredAt} onChange={e=>setEvent({...event,occurredAt:e.target.value})}/>)}</div>
        {field("Reference",<input value={event.reference} onChange={e=>setEvent({...event,reference:e.target.value})}/>)}{field("Evidence *",<input required value={event.evidenceRef} onChange={e=>setEvent({...event,evidenceRef:e.target.value})}/>)}
        <button className="primary-button" type="submit" disabled={readOnly||positions.length===0}><Plus size={15}/> Save investment event</button>
      </form>
      <form className="ax-capital-form" onSubmit={saveMilestone}>
        {field("Company *",<select required value={milestone.companyEntityId||selectedCompany} onChange={e=>setMilestone({...milestone,companyEntityId:e.target.value})}><option value="">Select company</option>{companies.map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select>)}
        {field("Milestone *",<input required value={milestone.title} onChange={e=>setMilestone({...milestone,title:e.target.value})} placeholder="Regulatory approval / product launch / hiring"/> )}
        <div className="form-two">{field("Status",<select value={milestone.status} onChange={e=>setMilestone({...milestone,status:e.target.value,completedAt:e.target.value==="completed"?today():""})}>{PORTFOLIO_MILESTONE_STATUSES.map(v=><option key={v}>{v}</option>)}</select>)}{field("Target date",<input required type="date" value={milestone.targetDate} onChange={e=>setMilestone({...milestone,targetDate:e.target.value})}/>)}</div>
        {milestone.status==="completed"&&field("Actual completion date",<input required type="date" value={milestone.completedAt} onChange={e=>setMilestone({...milestone,completedAt:e.target.value})}/> )}
        {field("Evidence *",<input required value={milestone.evidenceRef} onChange={e=>setMilestone({...milestone,evidenceRef:e.target.value})}/> )}
        <button className="primary-button" type="submit" disabled={readOnly||companies.length===0}><Plus size={15}/> Save milestone</button>
      </form>
    </section>
    <section className="data-panel ax-capital-panel">
      <div className="section-heading"><div><h2>Performance, valuation and exits</h2><p>Historical records with evidence, dates and explicit review status.</p></div><CircleDollarSign size={20}/></div>
      <form className="ax-capital-form" onSubmit={saveMetric}>
        <h3>Company KPI / metric</h3>
        {field("Company *",<select required value={metric.companyEntityId||selectedCompany} onChange={e=>setMetric({...metric,companyEntityId:e.target.value})}><option value="">Select company</option>{companies.map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select>)}
        <div className="form-two">{field("Metric name",<input required value={metric.metricName} onChange={e=>setMetric({...metric,metricName:e.target.value})}/>)}{field("Category",<select value={metric.category} onChange={e=>setMetric({...metric,category:e.target.value})}>{PORTFOLIO_METRIC_CATEGORIES.map(v=><option key={v}>{v}</option>)}</select>)}</div>
        <div className="form-two">{field("Value",<input required type="number" step="any" value={metric.value} onChange={e=>setMetric({...metric,value:e.target.value})}/>)}{field("Unit",<input required value={metric.unit} onChange={e=>setMetric({...metric,unit:e.target.value})}/> )}</div>
        <div className="form-two">{field("Period start",<input required type="date" value={metric.periodStart} onChange={e=>setMetric({...metric,periodStart:e.target.value})}/>)}{field("Period end",<input required type="date" value={metric.periodEnd} onChange={e=>setMetric({...metric,periodEnd:e.target.value})}/>)}</div>
        {field("Reported date",<input required type="date" value={metric.reportedAt} onChange={e=>setMetric({...metric,reportedAt:e.target.value})}/>)}{field("Evidence *",<input required value={metric.evidenceRef} onChange={e=>setMetric({...metric,evidenceRef:e.target.value})}/> )}
        <button className="primary-button" type="submit" disabled={readOnly||companies.length===0}><Plus size={15}/> Save metric</button>
      </form>
      <form className="ax-capital-form" onSubmit={saveValuation}>
        <h3>Valuation history</h3>
        {field("Position *",<select required value={valuation.positionId||selected} onChange={e=>{const p=positions.find(x=>x.id===e.target.value);setValuation({...valuation,positionId:e.target.value,currency:clean(p?.currency||valuation.currency)});}}><option value="">Select position</option>{positions.map(row=><option key={row.id} value={row.id}>{clean(entities.find(e=>e.id===row.companyEntityId)?.name)||row.id}</option>)}</select>)}
        <div className="form-two">{field("Company valuation *",<input required type="number" min="0" step="any" value={valuation.valuationAmount} onChange={e=>setValuation({...valuation,valuationAmount:e.target.value})}/>)}{field("Currency",<input required maxLength={3} value={valuation.currency} onChange={e=>setValuation({...valuation,currency:e.target.value.toUpperCase()})}/>)}</div>
        <div className="form-two">{field("Valuation date",<input required type="date" value={valuation.valuationDate} onChange={e=>setValuation({...valuation,valuationDate:e.target.value})}/>)}{field("Basis",<select value={valuation.valuationBasis} onChange={e=>setValuation({...valuation,valuationBasis:e.target.value})}>{PORTFOLIO_VALUATION_BASES.map(v=><option key={v}>{v}</option>)}</select>)}</div>
        {field("Review state",<select value={valuation.reviewStatus} onChange={e=>setValuation({...valuation,reviewStatus:e.target.value})}>{["draft","reviewed","approved","rejected"].map(v=><option key={v}>{v}</option>)}</select>)}
        {valuation.reviewStatus==="approved"&&field("Approval evidence *",<input required value={valuation.approvalEvidenceRef} onChange={e=>setValuation({...valuation,approvalEvidenceRef:e.target.value})}/> )}
        {field("Valuation evidence *",<input required value={valuation.evidenceRef} onChange={e=>setValuation({...valuation,evidenceRef:e.target.value})}/> )}
        <button className="primary-button" type="submit" disabled={readOnly||positions.length===0}><Plus size={15}/> Save valuation</button>
      </form>
      <form className="ax-capital-form" onSubmit={saveExit}>
        <h3>Exit / liquidity event</h3>
        {field("Position *",<select required value={exit.positionId||selected} onChange={e=>{const p=positions.find(x=>x.id===e.target.value);setExit({...exit,positionId:e.target.value,currency:clean(p?.currency||exit.currency)});}}><option value="">Select position</option>{positions.map(row=><option key={row.id} value={row.id}>{clean(entities.find(x=>x.id===row.companyEntityId)?.name)||row.id}</option>)}</select>)}
        <div className="form-two">{field("Exit type",<select value={exit.exitType} onChange={e=>setExit({...exit,exitType:e.target.value})}>{PORTFOLIO_EXIT_TYPES.map(v=><option key={v}>{v}</option>)}</select>)}{field("Status",<select value={exit.status} onChange={e=>setExit({...exit,status:e.target.value,completedAt:e.target.value==="completed"?today():""})}>{["proposed","announced","completed","cancelled"].map(v=><option key={v}>{v}</option>)}</select>)}</div>
        <div className="form-two">{field("Event date",<input required type="date" value={exit.eventDate} onChange={e=>setExit({...exit,eventDate:e.target.value})}/>)}{exit.status==="completed"&&field("Completed date",<input required type="date" value={exit.completedAt} onChange={e=>setExit({...exit,completedAt:e.target.value})}/>)}</div>
        {exit.status==="completed"&&<><div className="form-two">{field("Proceeds *",<input required type="number" min="0" step="any" value={exit.proceedsAmount} onChange={e=>setExit({...exit,proceedsAmount:e.target.value})}/>)}{field("Currency",<input required maxLength={3} value={exit.currency} onChange={e=>setExit({...exit,currency:e.target.value.toUpperCase()})}/>)}</div>{field("Proceeds type",<select value={exit.proceedsType} onChange={e=>setExit({...exit,proceedsType:e.target.value})}>{["cash","shares","mixed","non_cash","write_off"].map(v=><option key={v}>{v}</option>)}</select>)}</>}
        {field("Counterparty",<input value={exit.counterparty} onChange={e=>setExit({...exit,counterparty:e.target.value})}/>)}{field("Reference",<input value={exit.reference} onChange={e=>setExit({...exit,reference:e.target.value})}/>)}{field("Evidence *",<input required value={exit.evidenceRef} onChange={e=>setExit({...exit,evidenceRef:e.target.value})}/> )}
        <button className="primary-button" type="submit" disabled={readOnly||positions.length===0}><Plus size={15}/> Save exit event</button>
      </form>
    </section>
    {notice&&<div className="notice"><Activity size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}
  </div>;
}
