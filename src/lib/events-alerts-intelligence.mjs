/** Phase 18: deterministic, evidence-first alert rules. No network, scheduler or notification side effects. */
export const ALERT_CATEGORIES=Object.freeze(["portfolio_change","investment_round","acquisition_exit","patent_activity","research_publication","grant_deadline","public_filing","product_launch","regulatory_update","market_event","thesis_change","other"]);
export const ALERT_FREQUENCIES=Object.freeze(["manual","daily","weekly"]);
export const ALERT_SEVERITIES=Object.freeze(["info","watch","important"]);
const clean=v=>String(v??"").trim();
const validDate=s=>{const v=clean(s);return /^\\d{4}-\\d{2}-\\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v};
const https=s=>/^https:\/\//i.test(clean(s));
const validId=s=>/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,119}$/.test(clean(s));
const unique=a=>[...new Set(a)];
export function validateAlertRule(rule){
 const issues=[];
 if(!validId(rule?.id))issues.push("Rule ID must be 1–120 safe characters.");
 if(!clean(rule?.name)||clean(rule.name).length>120)issues.push("Rule name is required (max 120 characters).");
 if(!ALERT_CATEGORIES.includes(clean(rule?.category)))issues.push("Unsupported alert category.");
 if(!ALERT_FREQUENCIES.includes(clean(rule?.frequency)))issues.push("Unsupported scan frequency.");
 if(typeof rule?.enabled!=="boolean")issues.push("Enabled must be boolean.");
 if(rule?.entityId&& !validId(rule.entityId))issues.push("Invalid entity ID.");
 if(rule?.keyword&&clean(rule.keyword).length>120)issues.push("Keyword too long.");
 if(rule?.sourceAllowlist&&(!Array.isArray(rule.sourceAllowlist)||rule.sourceAllowlist.some(s=>!https(s))))issues.push("Source allowlist must contain HTTPS URLs.");
 return unique(issues);
}
export function validateAlertEvent(event){
 const issues=[];
 if(!validId(event?.id))issues.push("Event ID is required.");
 if(!ALERT_CATEGORIES.includes(clean(event?.category)))issues.push("Unsupported event category.");
 if(!clean(event?.title)||clean(event.title).length>240)issues.push("Event title is required (max 240 characters).");
 if(!validDate(event?.observedAt))issues.push("Observed date must be valid YYYY-MM-DD.");
 if(!https(event?.sourceUrl))issues.push("Evidence source must be HTTPS.");
 if(!clean(event?.sourceName))issues.push("Source name is required.");
 if(!clean(event?.evidenceRef))issues.push("Evidence locator is required.");
 if(event?.entityId&&!validId(event.entityId))issues.push("Invalid entity ID.");
 if(event?.severity&&!ALERT_SEVERITIES.includes(event.severity))issues.push("Unsupported severity.");
 return unique(issues);
}
export function alertFingerprint(event){
 if(validateAlertEvent(event).length)throw new Error("Cannot fingerprint an invalid event.");
 const normalizedUrl=new URL(event.sourceUrl);normalizedUrl.hash="";normalizedUrl.searchParams.sort();
 return [event.category,clean(event.entityId).toLowerCase(),clean(event.externalId||event.id).toLowerCase(),normalizedUrl.toString().toLowerCase()].join("|");
}
export function evaluateAlertRules(events,rules,history=[],options={}){
 const now=clean(options.now)||new Date().toISOString().slice(0,10);
 if(!validDate(now))throw new Error("Invalid evaluation date.");
 const accepted=[],suppressed=[],errors=[],seen=new Set(history.filter(x=>x&&x.fingerprint).map(x=>x.fingerprint));
 for(const rule of rules){
  const problems=validateAlertRule(rule);if(problems.length){errors.push({ruleId:rule?.id||"",issues:problems});continue}
  if(!rule.enabled)continue;
  for(const event of events){
   const issues=validateAlertEvent(event);if(issues.length){errors.push({eventId:event?.id||"",issues});continue}
   if(event.category!==rule.category)continue;
   if(rule.entityId&&event.entityId!==rule.entityId)continue;
   if(rule.keyword&&!([event.title,event.summary].join(" ").toLowerCase().includes(clean(rule.keyword).toLowerCase())))continue;
   if(rule.sourceAllowlist?.length&&!rule.sourceAllowlist.some(s=>new URL(event.sourceUrl).origin===new URL(s).origin))continue;
   if(event.observedAt>now){suppressed.push({ruleId:rule.id,eventId:event.id,reason:"future_dated"});continue}
   const fingerprint=alertFingerprint(event);
   const key=rule.id+"|"+fingerprint;
   if(seen.has(key)){suppressed.push({ruleId:rule.id,eventId:event.id,reason:"duplicate"});continue}
   seen.add(key);
   accepted.push({id:key,ruleId:rule.id,eventId:event.id,category:event.category,title:event.title,severity:event.severity||"info",observedAt:event.observedAt,sourceName:event.sourceName,sourceUrl:event.sourceUrl,evidenceRef:event.evidenceRef,entityId:event.entityId||"",fingerprint:key,status:"pending_review",createdAt:now});
  }
 }
 return {alerts:accepted,suppressed,errors,evaluatedAt:now,notice:"Candidates require human review; no email, push, scheduled scan, or investment action has been sent."};
}
export function summarizeAlertHistory(history=[]){
 const counts={pending_review:0,acknowledged:0,dismissed:0};
 for(const row of history)if(Object.hasOwn(counts,row?.status))counts[row.status]++;
 return {total:history.length,...counts};
}
