export const VC_FUND_STATUSES = Object.freeze(["fundraising","investing","harvesting","closed","wound_down"]);
export const VC_COMMITMENT_STATUSES = Object.freeze(["draft","committed","cancelled"]);
export const VC_CALL_STATUSES = Object.freeze(["draft","issued","cancelled"]);
export const VC_DISTRIBUTION_TYPES = Object.freeze(["return_of_capital","profit","tax_withholding","other"]);
export const VC_DISTRIBUTION_STATUSES = Object.freeze(["draft","approved","paid","cancelled"]);
export const VC_NAV_BASES = Object.freeze(["manager_reported","audited","independent_valuation","other"]);

const clean = value => String(value ?? "").trim();
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0;
const validCurrency = value => /^[A-Z]{3}$/.test(clean(value).toUpperCase());
const validDate = value => {
  const text=clean(value);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d=new Date(text+"T00:00:00.000Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===text;
};
const entities = records => records.filter(row=>row?.kind==="entity"&&typeof row.id==="string");
const fundProfiles = records => records.filter(row=>row?.kind==="vc_fund_profile");
const commitments = records => records.filter(row=>row?.kind==="vc_lp_commitment");
const calls = records => records.filter(row=>row?.kind==="vc_capital_call");
const payments = records => records.filter(row=>row?.kind==="vc_capital_call_payment");
const distributions = records => records.filter(row=>row?.kind==="vc_lp_distribution");
const navSnapshots = records => records.filter(row=>row?.kind==="vc_fund_nav");
const fundCurrency = (records, fundId) => clean(fundProfiles(records).find(row=>row.fundEntityId===fundId)?.currency).toUpperCase();

export function validateVCFundProfile(input, records=[]) {
 const issues=[];
 const fund=entities(records).find(row=>row.id===clean(input?.fundEntityId)&&row.entityType==="fund");
 const gp=entities(records).find(row=>row.id===clean(input?.gpEntityId)&&["company","fund","person","investor"].includes(clean(row.entityType)));
 if(!fund) issues.push("Select an existing canonical fund entity.");
 if(!gp) issues.push("Select an existing canonical general partner or manager entity (company, fund, person or investor).");
 if(fund&&gp&&fund.id===gp.id) issues.push("The fund vehicle and its general partner/manager must be separate entities.");
 if(fundProfiles(records).some(row=>row.id!==input?.id&&row.fundEntityId===clean(input?.fundEntityId))) issues.push("This fund already has an operations profile.");
 if(!positive(input?.targetSize)) issues.push("Target fund size must be a positive amount.");
 if(!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
 const vintage=Number(input?.vintageYear), year=new Date().getUTCFullYear();
 if(!Number.isInteger(vintage)||vintage<1900||vintage>year+10) issues.push("Enter a valid fund vintage year.");
 if(!VC_FUND_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported fund lifecycle status.");
 for(const field of ["firstCloseDate","investmentPeriodEnd","termEnd"]) if(clean(input?.[field])&&!validDate(input[field])) issues.push(field+" must be a valid calendar date.");
 if(clean(input?.firstCloseDate)&&clean(input?.investmentPeriodEnd)&&validDate(input.firstCloseDate)&&validDate(input.investmentPeriodEnd)&&input.investmentPeriodEnd<input.firstCloseDate) issues.push("Investment period end cannot precede first close.");
 if(clean(input?.investmentPeriodEnd)&&clean(input?.termEnd)&&validDate(input.investmentPeriodEnd)&&validDate(input.termEnd)&&input.termEnd<input.investmentPeriodEnd) issues.push("Fund term end cannot precede investment period end.");
 if(clean(input?.evidenceRef).length>4000||clean(input?.notes).length>4000) issues.push("Evidence locator and notes are limited to 4,000 characters.");
 return [...new Set(issues)];
}

export function validateVCCommitment(input, records=[]) {
 const issues=[];
 const profile=fundProfiles(records).find(row=>row.fundEntityId===clean(input?.fundEntityId));
 const lp=entities(records).find(row=>row.id===clean(input?.lpEntityId));
 if(!profile) issues.push("Choose a fund with a saved operations profile.");
 if(!lp||!["investor","person","company","fund"].includes(clean(lp?.entityType))) issues.push("Select an existing canonical LP entity (investor, person, company or fund).");
 if(lp&&lp.id===clean(input?.fundEntityId)) issues.push("A fund cannot be its own LP.");
 if(!positive(input?.commitmentAmount)) issues.push("Commitment amount must be a positive number.");
 if(!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
 if(profile&&clean(input?.currency).toUpperCase()!==clean(profile.currency).toUpperCase()) issues.push("LP commitment currency must match the fund currency.");
 if(!validDate(input?.commitmentDate)) issues.push("Commitment date must be a valid calendar date.");
 if(!VC_COMMITMENT_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported commitment status.");
 if(input?.status==="committed"&&!clean(input?.evidenceRef)) issues.push("A committed LP allocation requires an agreement or evidence locator.");
 if(commitments(records).some(row=>row.id!==input?.id&&row.fundEntityId===clean(input?.fundEntityId)&&row.lpEntityId===clean(input?.lpEntityId)&&row.status!=="cancelled")) issues.push("An active LP commitment already exists for this fund and LP.");
 if(clean(input?.evidenceRef).length>4000||clean(input?.notes).length>4000) issues.push("Evidence locator and notes are limited to 4,000 characters.");
 return [...new Set(issues)];
}

export function getVCCommitmentAvailability(records=[], commitmentId="") {
 const commitment=commitments(records).find(row=>row.id===commitmentId);
 if(!commitment) return {commitmentAmount:0,calledAmount:0,uncalledAmount:0,paidInAmount:0,outstandingCallAmount:0};
 const issued=calls(records).filter(row=>row.commitmentId===commitmentId&&row.status==="issued");
 const calledAmount=issued.reduce((sum,row)=>sum+(Number(row.callAmount)||0),0);
 const callIds=new Set(issued.map(row=>row.id));
 const paidInAmount=payments(records).filter(row=>callIds.has(row.capitalCallId)).reduce((sum,row)=>sum+(Number(row.paymentAmount)||0),0);
 const commitmentAmount=Number(commitment.commitmentAmount)||0;
 return {commitmentAmount,calledAmount,uncalledAmount:Math.max(0,commitmentAmount-calledAmount),paidInAmount,outstandingCallAmount:Math.max(0,calledAmount-paidInAmount)};
}

export function validateVCCapitalCall(input, records=[]) {
 const issues=[];
 const commitment=commitments(records).find(row=>row.id===clean(input?.commitmentId)&&row.status==="committed");
 if(!commitment) issues.push("Choose an active, committed LP allocation.");
 if(!positive(input?.callAmount)) issues.push("Capital call amount must be positive.");
 if(!validDate(input?.issuedAt)) issues.push("Call issue date must be a valid calendar date.");
 if(!validDate(input?.dueDate)) issues.push("Call due date must be a valid calendar date.");
 if(validDate(input?.issuedAt)&&validDate(input?.dueDate)&&input.dueDate<input.issuedAt) issues.push("Call due date cannot precede its issue date.");
 if(!VC_CALL_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported capital-call status.");
 if(commitment&&clean(input?.currency).toUpperCase()!==clean(commitment.currency).toUpperCase()) issues.push("Capital call currency must match the LP commitment currency.");
 if(input?.status==="issued") {
  if(!clean(input?.evidenceRef)) issues.push("An issued capital call requires a call notice or evidence locator.");
  if(commitment) {
   const available=getVCCommitmentAvailability(records,commitment.id).uncalledAmount;
   if(Number(input.callAmount)>available+1e-8) issues.push("Capital call exceeds this LP's remaining uncalled commitment.");
  }
 }
 if(!clean(input?.callReference)) issues.push("Capital call reference is required.");
 if(clean(input?.callReference).length>120) issues.push("Capital call reference is limited to 120 characters.");
 if(calls(records).some(row=>row.id!==input?.id&&row.commitmentId===clean(input?.commitmentId)&&clean(row.callReference).toLowerCase()===clean(input?.callReference).toLowerCase())) issues.push("This call reference already exists for the selected LP commitment.");
 if(clean(input?.evidenceRef).length>4000||clean(input?.notes).length>4000) issues.push("Evidence locator and notes are limited to 4,000 characters.");
 return [...new Set(issues)];
}

export function validateVCCallPayment(input, records=[]) {
 const issues=[];
 const call=calls(records).find(row=>row.id===clean(input?.capitalCallId)&&row.status==="issued");
 if(!call) issues.push("Choose an issued capital call.");
 if(!positive(input?.paymentAmount)) issues.push("Payment amount must be positive.");
 if(!validDate(input?.paidAt)) issues.push("Payment date must be a valid calendar date.");
 if(call&&validDate(input?.paidAt)&&validDate(call.issuedAt)&&input.paidAt<call.issuedAt) issues.push("Payment date cannot precede the capital-call issue date.");
 if(!clean(input?.evidenceRef)) issues.push("A paid-in entry requires a bank, remittance or evidence locator.");
 if(call) {
  const alreadyPaid=payments(records).filter(row=>row.capitalCallId===call.id&&row.id!==input?.id).reduce((sum,row)=>sum+(Number(row.paymentAmount)||0),0);
  if(alreadyPaid+Number(input.paymentAmount)>Number(call.callAmount)+1e-8) issues.push("Recorded payments cannot exceed the issued capital-call amount.");
  const commitment=commitments(records).find(row=>row.id===call.commitmentId);
  if(commitment&&clean(input?.currency).toUpperCase()!==clean(commitment.currency).toUpperCase()) issues.push("Payment currency must match the LP commitment currency.");
 }
 if(!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
 if(clean(input?.evidenceRef).length>4000||clean(input?.notes).length>4000) issues.push("Evidence locator and notes are limited to 4,000 characters.");
 return [...new Set(issues)];
}

export function validateVCDistribution(input, records=[]) {
 const issues=[];
 const commitment=commitments(records).find(row=>row.id===clean(input?.commitmentId)&&row.status==="committed");
 if(!commitment) issues.push("Choose an active, committed LP allocation.");
 if(!positive(input?.distributionAmount)) issues.push("Distribution amount must be positive.");
 if(!validDate(input?.distributedAt)) issues.push("Distribution date must be a valid calendar date.");
 if(!VC_DISTRIBUTION_TYPES.includes(clean(input?.distributionType))) issues.push("Choose a supported distribution type.");
 if(!VC_DISTRIBUTION_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported distribution status.");
 if(commitment&&clean(input?.currency).toUpperCase()!==clean(commitment.currency).toUpperCase()) issues.push("Distribution currency must match the LP commitment currency.");
 if(input?.status==="paid"&&!clean(input?.evidenceRef)) issues.push("A paid distribution requires payment or bank evidence.");
 if(clean(input?.evidenceRef).length>4000||clean(input?.notes).length>4000) issues.push("Evidence locator and notes are limited to 4,000 characters.");
 return [...new Set(issues)];
}

export function validateVCFundNAV(input, records=[]) {
 const issues=[];
 const profile=fundProfiles(records).find(row=>row.fundEntityId===clean(input?.fundEntityId));
 if(!profile) issues.push("Choose a fund with a saved operations profile.");
 if(!Number.isFinite(Number(input?.navAmount))||Number(input?.navAmount)<0) issues.push("Fund NAV must be zero or a positive amount.");
 if(!validDate(input?.valuationDate)) issues.push("NAV valuation date must be a valid calendar date.");
 if(!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
 if(profile&&clean(input?.currency).toUpperCase()!==clean(profile.currency).toUpperCase()) issues.push("NAV currency must match the fund currency.");
 if(!VC_NAV_BASES.includes(clean(input?.valuationBasis))) issues.push("Choose a supported NAV valuation basis.");
 if(!clean(input?.evidenceRef)) issues.push("A NAV snapshot requires an LP report, valuation or financial evidence locator.");
 if(navSnapshots(records).some(row=>row.id!==input?.id&&row.fundEntityId===clean(input?.fundEntityId)&&row.valuationDate===input?.valuationDate)) issues.push("A NAV snapshot already exists for this fund and valuation date.");
 if(clean(input?.evidenceRef).length>4000||clean(input?.notes).length>4000) issues.push("Evidence locator and notes are limited to 4,000 characters.");
 return [...new Set(issues)];
}

export function summarizeVCFund(records=[], fundEntityId="") {
 const profile=fundProfiles(records).find(row=>row.fundEntityId===fundEntityId);
 if(!profile) return {currency:"",targetSize:0,commitmentCount:0,lpCount:0,committedCapital:0,calledCapital:0,paidInCapital:0,uncalledCommitment:0,outstandingCalls:0,paidDistributions:0,dpi:null,latestNAV:null,navDate:"",rvpi:null,tvpi:null,currencyMismatchCount:0};
 const currency=clean(profile.currency).toUpperCase();
 const allCommitments=commitments(records).filter(row=>row.fundEntityId===fundEntityId&&row.status==="committed");
 const goodCommitments=allCommitments.filter(row=>clean(row.currency).toUpperCase()===currency);
 const allFundCalls=calls(records).filter(row=>row.fundEntityId===fundEntityId);
 const fundCalls=allFundCalls.filter(row=>row.status==="issued");
 const goodCalls=fundCalls.filter(row=>clean(row.currency).toUpperCase()===currency);
 const allFundCallIds=new Set(allFundCalls.map(row=>row.id));
 const callIds=new Set(goodCalls.map(row=>row.id));
 const fundPayments=payments(records).filter(row=>allFundCallIds.has(row.capitalCallId));
 const goodPayments=fundPayments.filter(row=>callIds.has(row.capitalCallId)&&clean(row.currency).toUpperCase()===currency);
 const paidDistributions=distributions(records).filter(row=>row.fundEntityId===fundEntityId&&row.status==="paid");
 const goodDistributions=paidDistributions.filter(row=>clean(row.currency).toUpperCase()===currency);
 const allFundNAV=navSnapshots(records).filter(row=>row.fundEntityId===fundEntityId);
 const snapshots=allFundNAV.filter(row=>clean(row.currency).toUpperCase()===currency)
  .sort((a,b)=>clean(b.valuationDate).localeCompare(clean(a.valuationDate)));
 const committedCapital=goodCommitments.reduce((sum,row)=>sum+(Number(row.commitmentAmount)||0),0);
 const calledCapital=goodCalls.reduce((sum,row)=>sum+(Number(row.callAmount)||0),0);
 const paidInCapital=goodPayments.reduce((sum,row)=>sum+(Number(row.paymentAmount)||0),0);
 const paid=goodDistributions.reduce((sum,row)=>sum+(Number(row.distributionAmount)||0),0);
 const latest=snapshots[0]||null, latestNAV=latest?Number(latest.navAmount):null;
 const dpi=paidInCapital>0?paid/paidInCapital:null;
 const rvpi=paidInCapital>0&&latestNAV!==null?latestNAV/paidInCapital:null;
 const tvpi=paidInCapital>0&&latestNAV!==null?(paid+latestNAV)/paidInCapital:null;
 const mismatch=allCommitments.filter(row=>clean(row.currency).toUpperCase()!==currency).length
  +allFundCalls.filter(row=>clean(row.currency).toUpperCase()!==currency).length
  +fundPayments.filter(row=>clean(row.currency).toUpperCase()!==currency).length
  +paidDistributions.filter(row=>clean(row.currency).toUpperCase()!==currency).length
  +allFundNAV.filter(row=>clean(row.currency).toUpperCase()!==currency).length;
 return {
  currency,targetSize:Number(profile.targetSize)||0,commitmentCount:goodCommitments.length,
  lpCount:new Set(goodCommitments.map(row=>row.lpEntityId)).size,committedCapital,calledCapital,paidInCapital,
  uncalledCommitment:Math.max(0,committedCapital-calledCapital),outstandingCalls:Math.max(0,calledCapital-paidInCapital),
  paidDistributions:paid,dpi,latestNAV,navDate:clean(latest?.valuationDate),rvpi,tvpi,currencyMismatchCount:mismatch
 };
}

export function summarizeVCOperations(records=[]) {
 const funds=fundProfiles(records).map(profile=>({profile,summary:summarizeVCFund(records,profile.fundEntityId)}));
 return {fundCount:funds.length,totalFundsTarget:funds.reduce((sum,item)=>sum+item.summary.targetSize,0),funds};
}
