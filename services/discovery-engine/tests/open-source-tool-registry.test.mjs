import test from "node:test";
import assert from "node:assert/strict";
import {
  OPEN_SOURCE_TOOL_REGISTRY, RETAINED_PRODUCT_AREAS, REMOVED_OPTIONAL_PRODUCT_AREAS,
  FREE_ONLY_POLICY, EXCLUDED_PAID_OR_RESTRICTED_OPTIONS, WHATSAPP_FREE_CHANNEL_POLICY,
  isOpenSourceToolEnabled, assertToolCanRun, assertWhatsAppSendFree
} from "../open-source-tool-registry.mjs";

const ids=["chatwoot","documenso","saleor","dolibarr","easyappointments","keelead","web_check","openserp","crawlee","activepieces","moneyprinterturbo","ollama","comfyui","openshot"];

test("all retained product areas remain in scope and none are removed",()=>{
  for(const area of ["communication","documents","commerce","invoicing","scheduling","discovery","research","analysis","qualification","internal_automation","marketing"])
    assert.ok(RETAINED_PRODUCT_AREAS.includes(area),area+" must remain in scope");
  assert.deepEqual(REMOVED_OPTIONAL_PRODUCT_AREAS,[]);
});
test("free-only shortlist contains only selected free or self-hostable projects",()=>{
  assert.deepEqual(OPEN_SOURCE_TOOL_REGISTRY.map(t=>t.id),ids);
  assert.ok(OPEN_SOURCE_TOOL_REGISTRY.every(t=>t.defaultEnabled===false));
});
test("paid or restricted previous options are excluded",()=>{
  const current=new Set(OPEN_SOURCE_TOOL_REGISTRY.map(t=>t.repository));
  for(const item of EXCLUDED_PAID_OR_RESTRICTED_OPTIONS) assert.equal(current.has(item.repository),false,item.repository+" must be excluded");
  assert.deepEqual(EXCLUDED_PAID_OR_RESTRICTED_OPTIONS.map(x=>x.repository),["eracle/OpenOutreach","n8n-io/n8n","invoiceninja/invoiceninja","calcom/cal.diy","medusajs/medusa"]);
});
test("free-only policy has zero provider spend and disables paid SaaS, APIs, credits and proxies",()=>{
  assert.equal(FREE_ONLY_POLICY.paidHostedServicesAllowed,false);
  assert.equal(FREE_ONLY_POLICY.paidApiProvidersAllowed,false);
  assert.equal(FREE_ONLY_POLICY.paidDataCreditsAllowed,false);
  assert.equal(FREE_ONLY_POLICY.paidProxyServicesAllowed,false);
  assert.equal(FREE_ONLY_POLICY.providerSpendCeilingInr,0);
  assert.equal(FREE_ONLY_POLICY.defaultFeatureState,"disabled");
});
test("environment flag alone cannot enable any tool",()=>{
  for(const tool of OPEN_SOURCE_TOOL_REGISTRY) assert.equal(isOpenSourceToolEnabled(tool.id,{["AXIVESTRA_TOOL_"+tool.id.toUpperCase()+"_ENABLED"]:"true"}),false);
});
test("unknown tool names fail closed",()=>{
  assert.throws(()=>isOpenSourceToolEnabled("unknown"),/Unknown AXIVESTRA open-source tool/);
  assert.throws(()=>assertToolCanRun("unknown"),/Unknown AXIVESTRA open-source tool/);
});
test("every tool requires free-only mode and owner approval",()=>{
  assert.throws(()=>assertToolCanRun("ollama"),/Free-only mode/);
  assert.throws(()=>assertToolCanRun("ollama",{freeOnly:true}),/Owner approval/);
  assert.equal(assertToolCanRun("ollama",{freeOnly:true,ownerApproved:true}),true);
});
test("paid provider calls and non-zero spend are blocked",()=>{
  for(const context of [{paidProviderRequested:true},{providerCostIncurred:true},{providerSpendInr:1}])
    assert.throws(()=>assertToolCanRun("ollama",{freeOnly:true,ownerApproved:true,...context}),/Paid providers and non-zero provider spend/);
});
test("KeeLead permits approved free-source subset and local AI only",()=>{
  assert.throws(()=>assertToolCanRun("keelead",{freeOnly:true,ownerApproved:true}),/Source rights review/);
  assert.equal(assertToolCanRun("keelead",{freeOnly:true,ownerApproved:true,sourceRightsApproved:true}),true);
  for(const context of [{premiumSourcesEnabled:true},{remoteAiProvider:true},{personalContactHarvest:true}])
    assert.throws(()=>assertToolCanRun("keelead",{freeOnly:true,ownerApproved:true,sourceRightsApproved:true,...context}),/restricted to approved free sources and local AI/);
});
test("Activepieces excludes Enterprise components",()=>{
  assert.throws(()=>assertToolCanRun("activepieces",{freeOnly:true,ownerApproved:true,enterpriseComponents:true}),/Enterprise components are excluded/);
  assert.equal(assertToolCanRun("activepieces",{freeOnly:true,ownerApproved:true}),true);
});
test("Chatwoot excludes Enterprise code",()=>{
  assert.throws(()=>assertToolCanRun("chatwoot",{freeOnly:true,ownerApproved:true,enterpriseCode:true}),/Enterprise directory code is excluded/);
  assert.equal(assertToolCanRun("chatwoot",{freeOnly:true,ownerApproved:true,providerCostReviewed:true}),true);
});
test("Documenso must be self-hosted",()=>{
  assert.throws(()=>assertToolCanRun("documenso",{freeOnly:true,ownerApproved:true}),/must be self-hosted/);
  assert.equal(assertToolCanRun("documenso",{freeOnly:true,ownerApproved:true,selfHosted:true,providerCostReviewed:true}),true);
});
test("Saleor excludes Enterprise components",()=>{
  assert.throws(()=>assertToolCanRun("saleor",{freeOnly:true,ownerApproved:true,enterpriseComponents:true}),/Only the BSD-3-Clause Saleor core/);
  assert.equal(assertToolCanRun("saleor",{freeOnly:true,ownerApproved:true,providerCostReviewed:true}),true);
});
test("MoneyPrinterTurbo permits only local model and media providers",()=>{
  const base={freeOnly:true,ownerApproved:true};
  assert.throws(()=>assertToolCanRun("moneyprinterturbo",base),/must use local Ollama/);
  assert.equal(assertToolCanRun("moneyprinterturbo",{...base,llmProvider:"ollama",videoSource:"local",imageBackend:"local",ttsBackend:"local"}),true);
});
test("Web-Check requires source rights and an authorised domain",()=>{
  assert.throws(()=>assertToolCanRun("web_check",{freeOnly:true,ownerApproved:true}),/Source rights review/);
  assert.throws(()=>assertToolCanRun("web_check",{freeOnly:true,ownerApproved:true,sourceRightsApproved:true}),/explicitly authorised target domain/);
  assert.equal(assertToolCanRun("web_check",{freeOnly:true,ownerApproved:true,sourceRightsApproved:true,authorisedDomain:true}),true);
});
test("OpenSERP and Crawlee cannot bypass source approval",()=>{
  for(const id of ["openserp","crawlee"]) assert.throws(()=>assertToolCanRun(id,{freeOnly:true,ownerApproved:true}),/Source rights review/);
  assert.equal(assertToolCanRun("openserp",{freeOnly:true,ownerApproved:true,sourceRightsApproved:true}),true);
});
test("WhatsApp outbound is restricted to zero-cost non-template service messages inside verified free quota",()=>{
  assert.equal(WHATSAPP_FREE_CHANNEL_POLICY.paidTemplatesAllowed,false);
  assert.equal(WHATSAPP_FREE_CHANNEL_POLICY.chargeableMessagesAllowed,false);
  assert.equal(WHATSAPP_FREE_CHANNEL_POLICY.spendCeilingInr,0);
  assert.throws(()=>assertWhatsAppSendFree({messageCategory:"marketing",freeQuotaRemaining:10,explicitRecipient:"x",userConfirmedSend:true,optOutChecked:true}),/Only non-template service replies/);
  assert.throws(()=>assertWhatsAppSendFree({messageCategory:"service",freeQuotaRemaining:0,explicitRecipient:"x",userConfirmedSend:true,optOutChecked:true}),/free quota is unavailable/);
  assert.throws(()=>assertWhatsAppSendFree({messageCategory:"service",freeQuotaRemaining:5,chargeInr:0.115,explicitRecipient:"x",userConfirmedSend:true,optOutChecked:true}),/free quota is unavailable/);
  assert.equal(assertWhatsAppSendFree({messageCategory:"service",freeQuotaRemaining:5,chargeable:false,explicitRecipient:"customer@example.com",userConfirmedSend:true,optOutChecked:true}),true);
});
test("Chatwoot WhatsApp sends use the zero-spend service-reply check",()=>{
  assert.throws(()=>assertToolCanRun("chatwoot",{freeOnly:true,ownerApproved:true,providerCostReviewed:true,requestOutboundMessaging:true,channel:"whatsapp",messageCategory:"utility",freeQuotaRemaining:10,explicitRecipient:"customer@example.com",userConfirmedSend:true,optOutChecked:true}),/Only non-template service replies/);
  assert.equal(assertToolCanRun("chatwoot",{freeOnly:true,ownerApproved:true,providerCostReviewed:true,requestOutboundMessaging:true,channel:"whatsapp",messageCategory:"service",freeQuotaRemaining:1,chargeable:false,explicitRecipient:"customer@example.com",userConfirmedSend:true,optOutChecked:true}),true);
});
