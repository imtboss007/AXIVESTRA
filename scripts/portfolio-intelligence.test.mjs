import assert from "node:assert/strict";
import {
 validatePortfolioPosition, validatePortfolioInvestmentEvent, validatePortfolioMilestone,
 validatePortfolioMetric, validatePortfolioValuation, validatePortfolioExit,
 summarizePortfolioPosition, summarizePortfolio, evaluatePortfolioSignals,
 getFollowOnReadiness, buildPortfolioCompanyReport
} from "../src/lib/portfolio-intelligence.mjs";

const fund={id:"f1",kind:"entity",entityType:"fund",name:"Fund I"};
const company={id:"c1",kind:"entity",entityType:"startup",name:"Company One"};
const base=[fund,company];
const position={id:"p1",kind:"portfolio_position",fundEntityId:"f1",companyEntityId:"c1",instrumentType:"ordinary_equity",investedAmount:100000,currency:"INR",investmentDate:"2025-01-01",status:"active",ownershipPercentage:10,trancheReference:"seed-1",evidenceRef:"bank:transfer-1"};
assert.deepEqual(validatePortfolioPosition(position,base),[]);
assert.ok(validatePortfolioPosition({...position,fundEntityId:"missing"},base).some(x=>x.includes("canonical fund")));
assert.ok(validatePortfolioPosition({...position,ownershipPercentage:101},base).some(x=>x.includes("between 0 and 100")));
const records=[...base,position];
const followOn={id:"e1",kind:"portfolio_investment_event",positionId:"p1",eventType:"follow_on",amount:50000,currency:"INR",occurredAt:"2025-06-01",status:"recorded",reference:"fo-1",evidenceRef:"bank:fo-1"};
assert.deepEqual(validatePortfolioInvestmentEvent(followOn,records),[]);
const milestone={id:"m1",kind:"portfolio_milestone",companyEntityId:"c1",title:"Launch pilot",status:"completed",targetDate:"2025-04-01",completedAt:"2025-04-03",evidenceRef:"board:1"};
assert.deepEqual(validatePortfolioMilestone(milestone,records),[]);
const metric={id:"k1",kind:"portfolio_metric",companyEntityId:"c1",metricName:"Cash runway",category:"financial",value:4,unit:"months",periodStart:"2025-05-01",periodEnd:"2025-05-31",reportedAt:"2025-06-02",dataStatus:"reported",evidenceRef:"finance:may"};
assert.deepEqual(validatePortfolioMetric(metric,records),[]);
const valuation={id:"v1",kind:"portfolio_valuation",positionId:"p1",valuationAmount:200000,currency:"INR",valuationDate:"2025-06-30",valuationBasis:"last_funding_round",reviewStatus:"approved",evidenceRef:"round:2",approvalEvidenceRef:"committee:1"};
assert.deepEqual(validatePortfolioValuation(valuation,records),[]);
const exit={id:"x1",kind:"portfolio_exit",positionId:"p1",exitType:"secondary_sale",status:"completed",eventDate:"2025-07-01",completedAt:"2025-07-02",proceedsAmount:25000,currency:"INR",proceedsType:"cash",reference:"sec-1",evidenceRef:"bank:sec"};
assert.deepEqual(validatePortfolioExit(exit,records),[]);
const full=[...records,followOn,milestone,metric,valuation,exit];
const summary=summarizePortfolioPosition(full,"p1");
assert.equal(summary.costBasis,150000);
assert.equal(summary.unrealisedValue,20000);
assert.equal(summary.realisedProceeds,25000);
assert.equal(summary.totalValue,45000);
assert.equal(summary.moic,0.3);
assert.equal(summary.completeness,"calculated_from_recorded_inputs");
assert.equal(summarizePortfolio(full).positionCount,1);
const signals=evaluatePortfolioSignals(full,{asOf:"2025-08-01",runwayWarningMonths:6,valuationStaleAfterDays:30});
assert.ok(signals.some(x=>x.type==="runway_below_user_threshold"));
assert.ok(signals.some(x=>x.type==="valuation_stale"));
assert.ok(getFollowOnReadiness(full,"p1",{minimumRunwayMonths:6}).status==="requires_human_review");
assert.equal(buildPortfolioCompanyReport(full,"c1").found,true);
assert.equal(buildPortfolioCompanyReport(full,"missing").found,false);
assert.equal(summarizePortfolioPosition(full,"missing").found,false);
const unapproved=[...records,{...valuation,id:"v-draft",reviewStatus:"draft"}];
assert.equal(summarizePortfolioPosition(unapproved,"p1").unrealisedValue,null);
const duplicatePosition={...position,id:"p2"};
assert.ok(validatePortfolioPosition(duplicatePosition,[...records,position]).some(x=>x.includes("tranche reference already exists")));
const overdue={...milestone,id:"m-overdue",status:"in_progress",completedAt:"",targetDate:"2025-05-01",title:"File annual return"};
assert.ok(evaluatePortfolioSignals([...full,overdue],{asOf:"2025-08-01"}).some(x=>x.type==="milestone_overdue"));
const fxEvent={...followOn,id:"e-fx",currency:"USD",reference:"fx"};
assert.ok(validatePortfolioInvestmentEvent(fxEvent,records).some(x=>x.includes("currency must match")));
const nonCashExit={...exit,id:"x-shares",proceedsType:"shares",proceedsAmount:90000,reference:"shares-1"};
assert.equal(summarizePortfolioPosition([...full,nonCashExit],"p1").realisedProceeds,25000);
const mixed=[...full,{...position,id:"p-usd",currency:"USD",trancheReference:"usd-1",investedAmount:1000}];
assert.equal(summarizePortfolio(mixed).currencies.length,2);
console.log("Portfolio intelligence tests passed.");

// CI trigger after the ISO date validator correction.
