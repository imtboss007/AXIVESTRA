import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CircleDollarSign, HandCoins, Landmark, ShieldCheck } from "lucide-react";
import {
  VC_CALL_STATUSES, VC_COMMITMENT_STATUSES, VC_DISTRIBUTION_STATUSES, VC_DISTRIBUTION_TYPES,
  VC_FUND_STATUSES, VC_NAV_BASES, getVCCommitmentAvailability, summarizeVCFund,
  validateVCCallPayment, validateVCCapitalCall, validateVCCommitment, validateVCDistribution,
  validateVCFundNAV, validateVCFundProfile
} from "./lib/vc-operations.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
type FundForm = { fundEntityId:string; gpEntityId:string; targetSize:string; currency:string; vintageYear:string; status:string; firstCloseDate:string; investmentPeriodEnd:string; termEnd:string; evidenceRef:string; notes:string };
type CommitmentForm = { fundEntityId:string; lpEntityId:string; commitmentAmount:string; currency:string; commitmentDate:string; status:string; evidenceRef:string; notes:string };
type CallForm = { commitmentId:string; callReference:string; callAmount:string; currency:string; issuedAt:string; dueDate:string; status:string; evidenceRef:string; notes:string };
type PaymentForm = { capitalCallId:string; paymentAmount:string; currency:string; paidAt:string; evidenceRef:string; notes:string };
type DistributionForm = { commitmentId:string; distributionAmount:string; currency:string; distributedAt:string; distributionType:string; status:string; evidenceRef:string; notes:string };
type NavForm = { fundEntityId:string; navAmount:string; currency:string; valuationDate:string; valuationBasis:string; evidenceRef:string; notes:string };
const clean = (value:unknown) => String(value ?? "").trim();
const today = () => new Date().toISOString().slice(0,10);
const makeId = () => globalThis.crypto?.randomUUID?.() || "vc-ops-"+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const label = (value:unknown) => clean(value).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const money = (value:unknown,currency:unknown) => {
 const n=Number(value), code=clean(currency||"INR").toUpperCase();
 if(!Number.isFinite(n)) return "—";
 try { return new Intl.NumberFormat("en-IN",{style:"currency",currency:code,maximumFractionDigits:2}).format(n); }
 catch { return n.toLocaleString("en-IN")+" "+code; }
};
const ratio = (value:number|null) => value===null?"—":value.toFixed(2)+"x";
const emptyFund = ():FundForm => ({fundEntityId:"",gpEntityId:"",targetSize:"",currency:"INR",vintageYear:String(new Date().getUTCFullYear()),status:"fundraising",firstCloseDate:"",investmentPeriodEnd:"",termEnd:"",evidenceRef:"",notes:""});
const emptyCommitment = (fundEntityId="",currency="INR"):CommitmentForm => ({fundEntityId,lpEntityId:"",commitmentAmount:"",currency,commitmentDate:today(),status:"draft",evidenceRef:"",notes:""});
const emptyCall = (commitmentId="",currency="INR"):CallForm => ({commitmentId,callReference:"",callAmount:"",currency,issuedAt:today(),dueDate:"",status:"draft",evidenceRef:"",notes:""});
const emptyPayment = (capitalCallId="",currency="INR"):PaymentForm => ({capitalCallId,paymentAmount:"",currency,paidAt:today(),evidenceRef:"",notes:""});
const emptyDistribution = (commitmentId="",currency="INR"):DistributionForm => ({commitmentId,distributionAmount:"",currency,distributedAt:today(),distributionType:"return_of_capital",status:"draft",evidenceRef:"",notes:""});
const emptyNav = (fundEntityId="",currency="INR"):NavForm => ({fundEntityId,navAmount:"",currency,valuationDate:today(),valuationBasis:"manager_reported",evidenceRef:"",notes:""});

export default function VCOperations({records,onChange,entities,companyRole}:Props) {
 const [section,setSection]=useState<"overview"|"funds"|"commitments"|"calls"|"distributions"|"nav">("overview");
 const [fundId,setFundId]=useState("");
 const [fundForm,setFundForm]=useState<FundForm>(emptyFund);
 const [commitmentForm,setCommitmentForm]=useState<CommitmentForm>(emptyCommitment);
 const [callForm,setCallForm]=useState<CallForm>(emptyCall);
 const [paymentForm,setPaymentForm]=useState<PaymentForm>(emptyPayment);
 const [distributionForm,setDistributionForm]=useState<DistributionForm>(emptyDistribution);
 const [navForm,setNavForm]=useState<NavForm>(emptyNav);
 const [notice,setNotice]=useState("");
 const readOnly=companyRole==="read_only";
 const funds=useMemo(()=>records.filter(row=>row.kind==="vc_fund_profile"),[records]);
 const eligibleFunds=useMemo(()=>entities.filter(row=>row.entityType==="fund"),[entities]);
 const eligibleLPs=useMemo(()=>entities.filter(row=>["investor","person","company","fund"].includes(clean(row.entityType))),[entities]);
 const selectedFundId=funds.some(row=>row.fundEntityId===fundId)?fundId:clean(funds[0]?.fundEntityId);
 const selectedProfile=funds.find(row=>row.fundEntityId===selectedFundId);
 const gp=entities.find(row=>row.id===selectedProfile?.gpEntityId);
 const summary=summarizeVCFund(records,selectedFundId);
 const commitments=useMemo(()=>records.filter(row=>row.kind==="vc_lp_commitment"&&row.fundEntityId===selectedFundId),[records,selectedFundId]);
 const calls=useMemo(()=>records.filter(row=>row.kind==="vc_capital_call"&&row.fundEntityId===selectedFundId),[records,selectedFundId]);
 const payments=useMemo(()=>records.filter(row=>row.kind==="vc_capital_call_payment"&&row.fundEntityId===selectedFundId),[records,selectedFundId]);
 const distributions=useMemo(()=>records.filter(row=>row.kind==="vc_lp_distribution"&&row.fundEntityId===selectedFundId),[records,selectedFundId]);
 const navSnapshots=useMemo(()=>records.filter(row=>row.kind==="vc_fund_nav"&&row.fundEntityId===selectedFundId).sort((a,b)=>clean(b.valuationDate).localeCompare(clean(a.valuationDate))),[records,selectedFundId]);
 const activeCommitments=commitments.filter(row=>row.status==="committed");
 const issuedCalls=calls.filter(row=>row.status==="issued");
 const currency=clean(selectedProfile?.currency||"INR").toUpperCase();
 const append=(record:RecordItem)=>onChange([...records,record]);

 const saveFund=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault(); if(readOnly)return;
  const input={...fundForm,targetSize:Number(fundForm.targetSize),vintageYear:Number(fundForm.vintageYear),fundEntityId:fundForm.fundEntityId};
  const issues=validateVCFundProfile(input,records);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString(),id=makeId();
  const profileRecord={id,kind:"vc_fund_profile",...input,createdAt:now,updatedAt:now};
  const gpLinkExists=records.some(row=>row.kind==="relationship"&&row.fromEntityId===input.gpEntityId&&row.toEntityId===input.fundEntityId&&row.relationshipType==="general_partner_of");
  const gpLink=gpLinkExists?[]:[{id:makeId(),kind:"relationship",fromEntityId:input.gpEntityId,toEntityId:input.fundEntityId,relationshipType:"general_partner_of",verificationStatus:"unverified",evidenceRef:input.evidenceRef||"",notes:"Linked from the Phase 15 fund operations profile; not independently verified.",createdAt:now,updatedAt:now}];
  onChange([...records,profileRecord,...gpLink]);
  setFundId(input.fundEntityId); setFundForm(emptyFund()); setCommitmentForm(emptyCommitment(input.fundEntityId,input.currency)); setCallForm(emptyCall("",input.currency)); setPaymentForm(emptyPayment("",input.currency)); setDistributionForm(emptyDistribution("",input.currency)); setNavForm(emptyNav(input.fundEntityId,input.currency)); setNotice("Fund operations profile saved and GP/fund relationship added to the existing relationship graph as unverified.");
 };
 const saveCommitment=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault(); if(readOnly)return;
  const input={...commitmentForm,commitmentAmount:Number(commitmentForm.commitmentAmount)};
  const issues=validateVCCommitment(input,records);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString(),id=makeId();
  const commitmentRecord={id,kind:"vc_lp_commitment",...input,createdAt:now,updatedAt:now};
  const lpLinkExists=records.some(row=>row.kind==="relationship"&&row.fromEntityId===input.lpEntityId&&row.toEntityId===input.fundEntityId&&row.relationshipType==="limited_partner_of");
  const lpLink=input.status==="committed"&&!lpLinkExists?[{id:makeId(),kind:"relationship",fromEntityId:input.lpEntityId,toEntityId:input.fundEntityId,relationshipType:"limited_partner_of",verificationStatus:"unverified",evidenceRef:input.evidenceRef||"",notes:"Linked from the Phase 15 committed LP allocation; not independently verified.",createdAt:now,updatedAt:now}]:[];
  onChange([...records,commitmentRecord,...lpLink]);
  setCommitmentForm(emptyCommitment(selectedFundId,currency)); setNotice("LP commitment saved in the operations register.");
 };
 const commitLPAllocation=(row:RecordItem)=>{
  if(readOnly)return;
  const next={...row,status:"committed"};
  const rest=records.filter(item=>item.id!==row.id);
  const issues=validateVCCommitment(next,rest);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  const hasLink=records.some(item=>item.kind==="relationship"&&item.fromEntityId===row.lpEntityId&&item.toEntityId===row.fundEntityId&&item.relationshipType==="limited_partner_of");
  const link=hasLink?[]:[{id:makeId(),kind:"relationship",fromEntityId:row.lpEntityId,toEntityId:row.fundEntityId,relationshipType:"limited_partner_of",verificationStatus:"unverified",evidenceRef:clean(row.evidenceRef),notes:"Linked from the Phase 15 committed LP allocation; not independently verified.",createdAt:now,updatedAt:now}];
  onChange(records.map(item=>item.id===row.id?{...item,status:"committed",updatedAt:now}:item).concat(link));
  setNotice("LP allocation marked committed and linked in the existing relationship graph as unverified.");
 };
 const issueDraftCall=(row:RecordItem)=>{
  if(readOnly)return;
  const next={...row,status:"issued"};
  const issues=validateVCCapitalCall(next,records.filter(item=>item.id!==row.id));
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  onChange(records.map(item=>item.id===row.id?{...item,status:"issued",updatedAt:now}:item));
  setNotice("Capital call marked issued. This does not send a notice to the LP.");
 };
 const markDistributionPaid=(row:RecordItem)=>{
  if(readOnly)return;
  const next={...row,status:"paid"};
  const issues=validateVCDistribution(next,records.filter(item=>item.id!==row.id));
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  onChange(records.map(item=>item.id===row.id?{...item,status:"paid",updatedAt:now}:item));
  setNotice("Distribution marked paid against its recorded evidence locator. No bank feed was checked.");
 };
 const saveCall=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault(); if(readOnly)return;
  const input={...callForm,callAmount:Number(callForm.callAmount),fundEntityId:selectedFundId};
  const commitment=commitments.find(row=>row.id===input.commitmentId);
  const issues=validateVCCapitalCall(input,records);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  append({id:makeId(),kind:"vc_capital_call",...input,lpEntityId:commitment?.lpEntityId||"",createdAt:now,updatedAt:now});
  setCallForm(emptyCall(commitmentForm.commitmentId,currency)); setNotice("Capital-call record saved. An issued call is not automatically delivered to the LP.");
 };
 const savePayment=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault(); if(readOnly)return;
  const call=calls.find(row=>row.id===paymentForm.capitalCallId);
  const input={...paymentForm,paymentAmount:Number(paymentForm.paymentAmount),fundEntityId:selectedFundId,lpEntityId:call?.lpEntityId||""};
  const issues=validateVCCallPayment(input,records);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  append({id:makeId(),kind:"vc_capital_call_payment",...input,createdAt:now,updatedAt:now});
  setPaymentForm(emptyPayment("",currency)); setNotice("Paid-in receipt recorded with its supplied evidence locator. No bank feed was checked.");
 };
 const saveDistribution=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault(); if(readOnly)return;
  const commitment=commitments.find(row=>row.id===distributionForm.commitmentId);
  const input={...distributionForm,distributionAmount:Number(distributionForm.distributionAmount),fundEntityId:selectedFundId,lpEntityId:commitment?.lpEntityId||""};
  const issues=validateVCDistribution(input,records);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  append({id:makeId(),kind:"vc_lp_distribution",...input,createdAt:now,updatedAt:now});
  setDistributionForm(emptyDistribution("",currency)); setNotice("Distribution record saved. Only a paid status with evidence contributes to reported distributions.");
 };
 const saveNAV=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault(); if(readOnly)return;
  const input={...navForm,navAmount:Number(navForm.navAmount),fundEntityId:selectedFundId};
  const issues=validateVCFundNAV(input,records);
  if(issues.length){setNotice(issues.join(" "));return;}
  const now=new Date().toISOString();
  append({id:makeId(),kind:"vc_fund_nav",...input,createdAt:now,updatedAt:now});
  setNavForm(emptyNav(selectedFundId,currency)); setNotice("Fund NAV snapshot saved with its source locator. The value is not independently audited.");
 };
 const switchFund=(id:string)=>{
  setFundId(id);
  const profile=funds.find(row=>row.fundEntityId===id), code=clean(profile?.currency||"INR").toUpperCase();
  setCommitmentForm(emptyCommitment(id,code));setCallForm(emptyCall("",code));
  setPaymentForm(emptyPayment("",code));setDistributionForm(emptyDistribution("",code));setNavForm(emptyNav(id,code));
 };
 const startPayment=(call:RecordItem)=>{
  const commitment=commitments.find(row=>row.id===call.commitmentId);
  setPaymentForm(emptyPayment(call.id,clean(commitment?.currency||currency)));
  setSection("calls");
 };

 return <section className="ax-capital-panel" aria-label="LP GP and venture capital operations">
  <div className="section-heading"><div><h2>LP/GP & VC Operations</h2><p>Manual fund vehicle, LP commitment, capital call, paid-in receipt, distribution and NAV register</p></div><Landmark size={20}/></div>
  <div className="notice" role="note"><ShieldCheck size={16}/><span><strong>Evidence-led operations register.</strong> Amounts and statuses are user-entered records; there is no bank integration, automatic call notice, payment instruction or fund accounting.</span></div>
  {funds.length>0&&<div className="ax-capital-form">
   <label>Fund vehicle *<select value={selectedFundId} onChange={event=>switchFund(event.target.value)}>{funds.map(row=>{const entity=entities.find(item=>item.id===row.fundEntityId);return <option key={row.id} value={row.fundEntityId}>{clean(entity?.name||row.fundEntityId)} · Vintage {clean(row.vintageYear)}</option>;})}</select></label>
  </div>}
  {funds.length===0&&<div className="ax-capital-empty">No fund operations profiles yet. First create a canonical Fund entity and a separate GP/manager entity in Investor & Fund Directory, then register the vehicle below.</div>}
  {notice&&<div className="notice"><span>{notice}</span><button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}
  <nav className="ax-capital-tabs" aria-label="VC operations sections">
   {([["overview","Fund Overview"],["funds","Fund Setup"],["commitments","LP Commitments"],["calls","Capital Calls"],["distributions","Distributions"],["nav","Fund NAV"]] as const).map(([key,title])=><button key={key} type="button" className={section===key?"active":""} onClick={()=>setSection(key)}>{title}</button>)}
  </nav>

  {section==="overview"&&<>
   {selectedProfile?<>
    <div className="ax-capital-kpis">
     <article><span><Landmark size={15}/> COMMITTED CAPITAL</span><strong>{money(summary.committedCapital,currency)}</strong><small>{summary.lpCount} active LPs · target {money(summary.targetSize,currency)}</small></article>
     <article><span><HandCoins size={15}/> CALLED CAPITAL</span><strong>{money(summary.calledCapital,currency)}</strong><small>Issued calls only · uncalled {money(summary.uncalledCommitment,currency)}</small></article>
     <article><span><CircleDollarSign size={15}/> PAID-IN CAPITAL</span><strong>{money(summary.paidInCapital,currency)}</strong><small>Recorded receipts against issued calls</small></article>
     <article><span>DISTRIBUTIONS PAID</span><strong>{money(summary.paidDistributions,currency)}</strong><small>DPI {ratio(summary.dpi)}</small></article>
     <article><span>OUTSTANDING CALLS</span><strong>{money(summary.outstandingCalls,currency)}</strong><small>Issued call balance not yet matched by receipts</small></article>
     <article><span>LATEST FUND NAV</span><strong>{summary.latestNAV===null?"—":money(summary.latestNAV,currency)}</strong><small>{summary.navDate||"No NAV snapshot"} · RVPI {ratio(summary.rvpi)}</small></article>
     <article><span>TVPI</span><strong>{ratio(summary.tvpi)}</strong><small>(Paid distributions + latest NAV) ÷ paid-in capital</small></article>
     <article><span>GP / MANAGER</span><strong>{clean(gp?.name)||"—"}</strong><small>{label(selectedProfile.status)} · vintage {clean(selectedProfile.vintageYear)}</small></article>
    </div>
    {summary.currencyMismatchCount>0&&<div className="ax-capital-warning">Some commitment, call or distribution records use a different currency from the fund profile. They are excluded from these metrics and must be reviewed.</div>}
    <div className="ax-capital-record-list">
     <article><div><strong>LP allocations</strong><small>{activeCommitments.length} committed · {commitments.filter(row=>row.status==="draft").length} draft · {commitments.filter(row=>row.status==="cancelled").length} cancelled</small></div><div className="ax-capital-row-actions"><button type="button" className="secondary-button" onClick={()=>setSection("commitments")}>Open LP register</button></div></article>
     <article><div><strong>Capital-call register</strong><small>{issuedCalls.length} issued · {payments.length} receipt records · {calls.filter(row=>row.status==="draft").length} draft calls</small></div><div className="ax-capital-row-actions"><button type="button" className="secondary-button" onClick={()=>setSection("calls")}>Open call register</button></div></article>
     <article><div><strong>LP distributions</strong><small>{distributions.filter(row=>row.status==="paid").length} marked paid · {distributions.filter(row=>row.status!=="paid").length} other statuses</small></div><div className="ax-capital-row-actions"><button type="button" className="secondary-button" onClick={()=>setSection("distributions")}>Open distributions</button></div></article>
    </div>
   </>:<div className="ax-capital-empty">Create the first fund operations profile to start tracking LP commitments and capital activity.</div>}
  </>}

  {section==="funds"&&<>
   <form className="ax-capital-form" onSubmit={saveFund}>
    <h3>Register a fund vehicle</h3>
    <label>Canonical fund entity *<select required value={fundForm.fundEntityId} onChange={event=>setFundForm(v=>({...v,fundEntityId:event.target.value}))}><option value="">Select existing fund</option>{eligibleFunds.filter(row=>!funds.some(profile=>profile.fundEntityId===row.id)).map(row=><option key={row.id} value={row.id}>{clean(row.name)}</option>)}</select></label>
    <label>General partner / manager *<select required value={fundForm.gpEntityId} onChange={event=>setFundForm(v=>({...v,gpEntityId:event.target.value}))}><option value="">Select canonical GP / manager</option>{entities.filter(row=>row.id!==fundForm.fundEntityId).map(row=><option key={row.id} value={row.id}>{clean(row.name)} · {label(row.entityType)}</option>)}</select></label>
    <div className="form-two">
     <label>Target fund size *<input required type="number" min="0.01" step="any" value={fundForm.targetSize} onChange={event=>setFundForm(v=>({...v,targetSize:event.target.value}))}/></label>
     <label>Currency *<input required maxLength={3} value={fundForm.currency} onChange={event=>setFundForm(v=>({...v,currency:event.target.value.toUpperCase()}))}/></label>
    </div>
    <div className="form-two">
     <label>Vintage year *<input required type="number" min="1900" max="2100" step="1" value={fundForm.vintageYear} onChange={event=>setFundForm(v=>({...v,vintageYear:event.target.value}))}/></label>
     <label>Fund lifecycle *<select value={fundForm.status} onChange={event=>setFundForm(v=>({...v,status:event.target.value}))}>{VC_FUND_STATUSES.map(item=><option key={item} value={item}>{label(item)}</option>)}</select></label>
    </div>
    <div className="form-two">
     <label>First close date<input type="date" value={fundForm.firstCloseDate} onChange={event=>setFundForm(v=>({...v,firstCloseDate:event.target.value}))}/></label>
     <label>Investment period end<input type="date" value={fundForm.investmentPeriodEnd} onChange={event=>setFundForm(v=>({...v,investmentPeriodEnd:event.target.value}))}/></label>
    </div>
    <label>Fund term end<input type="date" value={fundForm.termEnd} onChange={event=>setFundForm(v=>({...v,termEnd:event.target.value}))}/></label>
    <label>Fund mandate / formation evidence<input value={fundForm.evidenceRef} onChange={event=>setFundForm(v=>({...v,evidenceRef:event.target.value}))} placeholder="Fund agreement or source locator"/></label>
    <label>Notes<textarea rows={2} value={fundForm.notes} onChange={event=>setFundForm(v=>({...v,notes:event.target.value}))}/></label>
    <button className="primary-button" type="submit" disabled={readOnly||eligibleFunds.filter(row=>!funds.some(profile=>profile.fundEntityId===row.id)).length===0}>Save fund operations profile</button>
   </form>
   <div className="ax-capital-record-list">{funds.map(row=><article key={row.id}><div><strong>{clean(entities.find(item=>item.id===row.fundEntityId)?.name||row.fundEntityId)} · Vintage {clean(row.vintageYear)}</strong><small>GP / manager: {clean(entities.find(item=>item.id===row.gpEntityId)?.name)||"—"} · {label(row.status)}</small><small>Target {money(row.targetSize,row.currency)} · {clean(row.currency)}</small><small>First close: {clean(row.firstCloseDate)||"Not recorded"} · Term end: {clean(row.termEnd)||"Not recorded"}</small></div></article>)}</div>
  </>}

  {section==="commitments"&&<>
   {selectedProfile&&<form className="ax-capital-form" onSubmit={saveCommitment}>
    <h3>Record an LP commitment</h3>
    <label>LP / investor entity *<select required value={commitmentForm.lpEntityId} onChange={event=>setCommitmentForm(v=>({...v,lpEntityId:event.target.value}))}><option value="">Select LP</option>{eligibleLPs.filter(row=>row.id!==selectedFundId).map(row=><option key={row.id} value={row.id}>{clean(row.name)} · {label(row.entityType)}</option>)}</select></label>
    <div className="form-two">
     <label>Commitment amount *<input required type="number" min="0.01" step="any" value={commitmentForm.commitmentAmount} onChange={event=>setCommitmentForm(v=>({...v,commitmentAmount:event.target.value}))}/></label>
     <label>Currency *<input required maxLength={3} value={commitmentForm.currency} onChange={event=>setCommitmentForm(v=>({...v,currency:event.target.value.toUpperCase()}))}/></label>
    </div>
    <div className="form-two">
     <label>Commitment date *<input required type="date" value={commitmentForm.commitmentDate} onChange={event=>setCommitmentForm(v=>({...v,commitmentDate:event.target.value}))}/></label>
     <label>Status *<select value={commitmentForm.status} onChange={event=>setCommitmentForm(v=>({...v,status:event.target.value}))}>{VC_COMMITMENT_STATUSES.map(item=><option key={item} value={item}>{label(item)}</option>)}</select></label>
    </div>
    <label>Subscription / commitment evidence<input value={commitmentForm.evidenceRef} onChange={event=>setCommitmentForm(v=>({...v,evidenceRef:event.target.value}))} placeholder="Executed subscription or signed commitment locator"/></label>
    <label>Notes<textarea rows={2} value={commitmentForm.notes} onChange={event=>setCommitmentForm(v=>({...v,notes:event.target.value}))}/></label>
    <button className="primary-button" type="submit" disabled={readOnly}>Save LP commitment</button>
   </form>}
   <div className="ax-capital-record-list">{commitments.map(row=>{const lp=entities.find(item=>item.id===row.lpEntityId),availability=getVCCommitmentAvailability(records,row.id);return <article key={row.id}><div><strong>{clean(lp?.name||row.lpEntityId)} · {money(row.commitmentAmount,row.currency)}</strong><small>{label(row.status)} · Commitment date: {clean(row.commitmentDate)}</small><small>Called {money(availability.calledAmount,row.currency)} · Paid in {money(availability.paidInAmount,row.currency)} · Uncalled {money(availability.uncalledAmount,row.currency)}</small><small>{clean(row.evidenceRef)||"No commitment evidence locator"}</small></div>{row.status==="draft"&&<div className="ax-capital-row-actions"><button type="button" className="secondary-button" disabled={readOnly} onClick={()=>commitLPAllocation(row)}>Mark committed</button></div>}</article>;})}{commitments.length===0&&<p className="ax-capital-empty">No LP commitments recorded for this fund.</p>}</div>
  </>}

  {section==="calls"&&<>
   {selectedProfile&&<form className="ax-capital-form" onSubmit={saveCall}>
    <h3>Issue or draft a capital call</h3>
    <label>Committed LP allocation *<select required value={callForm.commitmentId} onChange={event=>{const selected=commitments.find(row=>row.id===event.target.value);setCallForm(v=>({...v,commitmentId:event.target.value,currency:clean(selected?.currency||currency)}));}}><option value="">Select committed LP allocation</option>{activeCommitments.map(row=><option key={row.id} value={row.id}>{clean(entities.find(item=>item.id===row.lpEntityId)?.name||row.lpEntityId)} · uncalled {money(getVCCommitmentAvailability(records,row.id).uncalledAmount,row.currency)}</option>)}</select></label>
    <div className="form-two">
     <label>Call reference *<input required maxLength={120} value={callForm.callReference} onChange={event=>setCallForm(v=>({...v,callReference:event.target.value}))} placeholder="CALL-2026-01"/></label>
     <label>Call amount *<input required type="number" min="0.01" step="any" value={callForm.callAmount} onChange={event=>setCallForm(v=>({...v,callAmount:event.target.value}))}/></label>
    </div>
    <div className="form-two">
     <label>Issue date *<input required type="date" value={callForm.issuedAt} onChange={event=>setCallForm(v=>({...v,issuedAt:event.target.value}))}/></label>
     <label>Due date *<input required type="date" value={callForm.dueDate} onChange={event=>setCallForm(v=>({...v,dueDate:event.target.value}))}/></label>
    </div>
    <div className="form-two">
     <label>Currency *<input required maxLength={3} value={callForm.currency} onChange={event=>setCallForm(v=>({...v,currency:event.target.value.toUpperCase()}))}/></label>
     <label>Status *<select value={callForm.status} onChange={event=>setCallForm(v=>({...v,status:event.target.value}))}>{VC_CALL_STATUSES.map(item=><option key={item} value={item}>{label(item)}</option>)}</select></label>
    </div>
    <label>Call notice / evidence locator<input value={callForm.evidenceRef} onChange={event=>setCallForm(v=>({...v,evidenceRef:event.target.value}))}/></label>
    <label>Notes<textarea rows={2} value={callForm.notes} onChange={event=>setCallForm(v=>({...v,notes:event.target.value}))}/></label>
    <button className="primary-button" type="submit" disabled={readOnly||activeCommitments.length===0}>Save capital call</button>
   </form>}
   {paymentForm.capitalCallId&&<form className="ax-capital-form" onSubmit={savePayment}>
    <h3>Record a receipt against {clean(calls.find(row=>row.id===paymentForm.capitalCallId)?.callReference)}</h3>
    <div className="form-two">
     <label>Receipt amount *<input required type="number" min="0.01" step="any" value={paymentForm.paymentAmount} onChange={event=>setPaymentForm(v=>({...v,paymentAmount:event.target.value}))}/></label>
     <label>Currency *<input required maxLength={3} value={paymentForm.currency} onChange={event=>setPaymentForm(v=>({...v,currency:event.target.value.toUpperCase()}))}/></label>
    </div>
    <label>Payment date *<input required type="date" value={paymentForm.paidAt} onChange={event=>setPaymentForm(v=>({...v,paidAt:event.target.value}))}/></label>
    <label>Bank / remittance evidence *<input required value={paymentForm.evidenceRef} onChange={event=>setPaymentForm(v=>({...v,evidenceRef:event.target.value}))}/></label>
    <label>Notes<textarea rows={2} value={paymentForm.notes} onChange={event=>setPaymentForm(v=>({...v,notes:event.target.value}))}/></label>
    <div className="ax-capital-row-actions"><button className="primary-button" type="submit" disabled={readOnly}>Record paid-in receipt</button><button type="button" className="secondary-button" onClick={()=>setPaymentForm(emptyPayment("",currency))}>Cancel</button></div>
   </form>}
   <div className="ax-capital-record-list">{issuedCalls.map(row=>{const lp=entities.find(item=>item.id===row.lpEntityId),availability=getVCCommitmentAvailability(records,row.commitmentId);const paid=payments.filter(item=>item.capitalCallId===row.id).reduce((sum,item)=>sum+(Number(item.paymentAmount)||0),0);return <article key={row.id}><div><strong>{clean(row.callReference)} · {clean(lp?.name||row.lpEntityId)}</strong><small>Issued {clean(row.issuedAt)} · Due {clean(row.dueDate)} · Call {money(row.callAmount,row.currency)}</small><small>Received {money(paid,row.currency)} · Outstanding {money(Math.max(0,Number(row.callAmount)-paid),row.currency)}</small><small>Evidence: {clean(row.evidenceRef)||"Not recorded"}</small></div><div className="ax-capital-row-actions"><button type="button" className="secondary-button" disabled={readOnly} onClick={()=>startPayment(row)}>Record receipt</button></div></article>;})}
    {calls.filter(row=>row.status!=="issued").map(row=><article key={row.id}><div><strong>{clean(row.callReference)} · {label(row.status)}</strong><small>Draft / cancelled call · {money(row.callAmount,row.currency)}</small></div>{row.status==="draft"&&<div className="ax-capital-row-actions"><button type="button" className="secondary-button" disabled={readOnly} onClick={()=>issueDraftCall(row)}>Issue call</button></div>}</article>)}
    {calls.length===0&&<p className="ax-capital-empty">No capital calls recorded for this fund.</p>}</div>
  </>}

  {section==="distributions"&&<>
   {selectedProfile&&<form className="ax-capital-form" onSubmit={saveDistribution}>
    <h3>Record an LP distribution</h3>
    <label>LP commitment *<select required value={distributionForm.commitmentId} onChange={event=>{const selected=commitments.find(row=>row.id===event.target.value);setDistributionForm(v=>({...v,commitmentId:event.target.value,currency:clean(selected?.currency||currency)}));}}><option value="">Select LP allocation</option>{activeCommitments.map(row=><option key={row.id} value={row.id}>{clean(entities.find(item=>item.id===row.lpEntityId)?.name||row.lpEntityId)}</option>)}</select></label>
    <div className="form-two">
     <label>Distribution amount *<input required type="number" min="0.01" step="any" value={distributionForm.distributionAmount} onChange={event=>setDistributionForm(v=>({...v,distributionAmount:event.target.value}))}/></label>
     <label>Currency *<input required maxLength={3} value={distributionForm.currency} onChange={event=>setDistributionForm(v=>({...v,currency:event.target.value.toUpperCase()}))}/></label>
    </div>
    <div className="form-two">
     <label>Distribution date *<input required type="date" value={distributionForm.distributedAt} onChange={event=>setDistributionForm(v=>({...v,distributedAt:event.target.value}))}/></label>
     <label>Distribution type *<select value={distributionForm.distributionType} onChange={event=>setDistributionForm(v=>({...v,distributionType:event.target.value}))}>{VC_DISTRIBUTION_TYPES.map(item=><option key={item} value={item}>{label(item)}</option>)}</select></label>
    </div>
    <label>Status *<select value={distributionForm.status} onChange={event=>setDistributionForm(v=>({...v,status:event.target.value}))}>{VC_DISTRIBUTION_STATUSES.map(item=><option key={item} value={item}>{label(item)}</option>)}</select></label>
    <label>Payment / bank evidence locator<input value={distributionForm.evidenceRef} onChange={event=>setDistributionForm(v=>({...v,evidenceRef:event.target.value}))}/></label>
    <label>Notes<textarea rows={2} value={distributionForm.notes} onChange={event=>setDistributionForm(v=>({...v,notes:event.target.value}))}/></label>
    <button className="primary-button" type="submit" disabled={readOnly||activeCommitments.length===0}>Save distribution</button>
   </form>}
   <div className="ax-capital-record-list">{distributions.map(row=><article key={row.id}><div><strong>{clean(entities.find(item=>item.id===row.lpEntityId)?.name||row.lpEntityId)} · {money(row.distributionAmount,row.currency)}</strong><small>{label(row.distributionType)} · {clean(row.distributedAt)} · {label(row.status)}</small><small>{clean(row.evidenceRef)||"No payment evidence locator"}</small></div>{["draft","approved"].includes(clean(row.status))&&<div className="ax-capital-row-actions"><button type="button" className="secondary-button" disabled={readOnly} onClick={()=>markDistributionPaid(row)}>Mark paid</button></div>}</article>)}{distributions.length===0&&<p className="ax-capital-empty">No LP distributions recorded for this fund.</p>}</div>
  </>}

  {section==="nav"&&<>
   {selectedProfile&&<form className="ax-capital-form" onSubmit={saveNAV}>
    <h3>Capture a fund NAV snapshot</h3>
    <div className="form-two">
     <label>Fund NAV amount *<input required type="number" min="0" step="any" value={navForm.navAmount} onChange={event=>setNavForm(v=>({...v,navAmount:event.target.value}))}/></label>
     <label>Currency *<input required maxLength={3} value={navForm.currency} onChange={event=>setNavForm(v=>({...v,currency:event.target.value.toUpperCase()}))}/></label>
    </div>
    <div className="form-two">
     <label>Valuation date *<input required type="date" value={navForm.valuationDate} onChange={event=>setNavForm(v=>({...v,valuationDate:event.target.value}))}/></label>
     <label>Valuation basis *<select value={navForm.valuationBasis} onChange={event=>setNavForm(v=>({...v,valuationBasis:event.target.value}))}>{VC_NAV_BASES.map(item=><option key={item} value={item}>{label(item)}</option>)}</select></label>
    </div>
    <label>NAV statement / valuation evidence *<input required value={navForm.evidenceRef} onChange={event=>setNavForm(v=>({...v,evidenceRef:event.target.value}))}/></label>
    <label>Notes<textarea rows={2} value={navForm.notes} onChange={event=>setNavForm(v=>({...v,notes:event.target.value}))}/></label>
    <button className="primary-button" type="submit" disabled={readOnly}>Save NAV snapshot</button>
   </form>}
   <div className="ax-capital-record-list">{navSnapshots.map(row=><article key={row.id}><div><strong>{money(row.navAmount,row.currency)} · {clean(row.valuationDate)}</strong><small>{label(row.valuationBasis)} · {clean(row.currency)}</small><small>{clean(row.evidenceRef)}</small></div></article>)}{navSnapshots.length===0&&<p className="ax-capital-empty">No fund NAV snapshots recorded. DPI can be shown from paid-in and paid distribution records; RVPI and TVPI remain unavailable until an evidence-linked NAV is saved.</p>}</div>
   <p className="ax-capital-footnote">DPI = distributions paid ÷ paid-in capital. RVPI = latest NAV ÷ paid-in capital. TVPI = (distributions paid + latest NAV) ÷ paid-in capital. These are indicative fund-level gross ratios; they exclude fees, carry, waterfalls, FX, recycling and LP-specific net-return adjustments.</p>
  </>}
  {readOnly&&<p className="ax-capital-footnote">Read-only workspace: record creation is disabled.</p>}
 </section>;
}
