/**
 * AXIVESTRA free-only open-source integration shortlist.
 * No third-party integration is enabled by this registry.
 */
export const OPEN_SOURCE_TOOL_REGISTRY = Object.freeze([
  { id:"chatwoot", repository:"chatwoot/chatwoot", license:"MIT community code; enterprise/ excluded", purpose:"self_hosted_communication_inbox_and_webchat", integrationMode:"isolated_self_hosted_service", requiresSourceRightsReview:false, requiresProviderCostReview:true, outboundMessaging:"explicit_recipient_and_user_confirmation", defaultEnabled:false, notes:"Use MIT community paths outside enterprise/. Self-host webchat/inbox; paid channels and chargeable WhatsApp messages stay blocked." },
  { id:"documenso", repository:"documenso/documenso", license:"AGPL-3.0", purpose:"self_hosted_document_workflow_and_esignature", integrationMode:"isolated_self_hosted_service", requiresSourceRightsReview:false, requiresProviderCostReview:true, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Self-host community service; preserve AGPL obligations for modified network-served versions; use local storage and zero-cost mail." },
  { id:"saleor", repository:"saleor/saleor", license:"BSD-3-Clause", purpose:"self_hosted_commerce_core", integrationMode:"isolated_self_hosted_service", requiresSourceRightsReview:false, requiresProviderCostReview:true, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Use self-hosted core only; no paid cloud, enterprise add-ons or paid payment gateway. Use manual/offline methods until zero-fee options are verified." },
  { id:"dolibarr", repository:"Dolibarr/dolibarr", license:"GPL-3.0", purpose:"self_hosted_invoicing_and_business_management", integrationMode:"isolated_self_hosted_service", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Built-in GPL-3.0 modules only; no paid marketplace add-ons. Keep as a separate service, not a second AXIVESTRA source of truth." },
  { id:"easyappointments", repository:"alextselegidis/easyappointments", license:"GPL-3.0", purpose:"self_hosted_appointment_scheduling", integrationMode:"isolated_self_hosted_service", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Self-host GPL-3.0 application; disable paid SMS, calendar or email providers." },
  { id:"keelead", repository:"Atum246/keelead", license:"MIT", purpose:"free_source_lead_discovery_and_company_research", integrationMode:"isolated_free_source_adapter", requiresSourceRightsReview:true, requiresProviderCostReview:false, outboundMessaging:"disabled", defaultEnabled:false, notes:"Only no-key/free sources after source-by-source rights review, plus local Ollama. Exclude premium APIs, paid keys, personal-contact harvesting and automatic outreach." },
  { id:"web_check", repository:"Lissy93/web-check", license:"MIT", purpose:"authorised_domain_technical_inspection", integrationMode:"isolated_read_only_service", requiresSourceRightsReview:true, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Free public checks on explicitly authorised domains only; no paid APIs, broad scanning or access-control bypass." },
  { id:"openserp", repository:"karust/openserp", license:"MIT", purpose:"self_hosted_public_search", integrationMode:"existing_search_gateway_adapter", requiresSourceRightsReview:true, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Self-host without paid search API keys. Respect search engine terms/rate limits; results remain unverified candidates." },
  { id:"crawlee", repository:"apify/crawlee", license:"Apache-2.0", purpose:"bounded_source_approved_fetching", integrationMode:"existing_discovery_worker", requiresSourceRightsReview:true, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Use library locally, not Apify hosted services or paid proxies. Preserve exact host/path, quota, robots, evidence and audit gates." },
  {id:"activepieces", repository:"activepieces/activepieces", license:"MIT core; packages/ee excluded", purpose:"self_hosted_internal_workflow_automation", integrationMode:"isolated_self_hosted_service", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"disabled", defaultEnabled:false, notes:"MIT community code only; exclude packages/ee and paid cloud." },
  {id:"moneyprinterturbo", repository:"harry0703/MoneyPrinterTurbo", license:"MIT", purpose:"local_only_marketing_video_generation", integrationMode:"separate_local_application", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Only Ollama local LLM, local assets, local ComfyUI/Stable Diffusion and local TTS. Block Moonshot, paid LLM/video/image APIs and hosted aggregators." },
  {id:"ollama", repository:"ollama/ollama", license:"MIT", purpose:"local_ai_inference", integrationMode:"local_runtime", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Local inference only; review each downloaded model's separate licence and commercial-use terms." },
  {id:"comfyui", repository:"Comfy-Org/ComfyUI", license:"GPL-3.0", purpose:"local_image_generation", integrationMode:"local_runtime", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Local inference only; review each model/checkpoint licence, no paid cloud generation." },
  {id:"openshot", repository:"OpenShot/openshot-qt", license:"GPL-3.0", purpose:"local_video_editing", integrationMode:"separate_local_desktop_application", requiresSourceRightsReview:false, requiresProviderCostReview:false, outboundMessaging:"not_applicable", defaultEnabled:false, notes:"Free local editor; keep separate from AXIVESTRA runtime and retain GPL notices/source obligations for distributed modifications." }
]);

export const RETAINED_PRODUCT_AREAS = Object.freeze([
  "communication","documents","commerce","invoicing","scheduling","discovery",
  "research","analysis","qualification","internal_automation","marketing"
]);
export const REMOVED_OPTIONAL_PRODUCT_AREAS = Object.freeze([]);

export const FREE_ONLY_POLICY = Object.freeze({
  paidHostedServicesAllowed:false, paidApiProvidersAllowed:false,
  paidDataCreditsAllowed:false, paidProxyServicesAllowed:false,
  providerSpendCeilingInr:0, defaultFeatureState:"disabled"
});

export const EXCLUDED_PAID_OR_RESTRICTED_OPTIONS = Object.freeze([
  {repository:"eracle/OpenOutreach",reason:"Documented lead flow depends on licensed data providers and credits; use KeeLead free-source subset."},
  {repository:"n8n-io/n8n",reason:"Sustainable Use License restricts commercial use; use Activepieces MIT community code."},
  {repository:"invoiceninja/invoiceninja",reason:"Elastic License 2.0 hosted-service restrictions; use Dolibarr GPL-3.0."},
  {repository:"calcom/cal.diy",reason:"README recommends personal, non-production use; use EasyAppointments GPL-3.0."},
  {repository:"medusajs/medusa",reason:"Current repository has separately licensed Enterprise materials; use Saleor BSD-3-Clause core."}
]);

export const WHATSAPP_FREE_CHANNEL_POLICY = Object.freeze({
  paidTemplatesAllowed:false, chargeableMessagesAllowed:false,
  serviceRepliesRequireVerifiedFreeQuota:true,
  hardStopWhenFreeQuotaExhausted:true, spendCeilingInr:0
});

export function isOpenSourceToolEnabled(toolId, env=process.env, context={}) {
  const tool=OPEN_SOURCE_TOOL_REGISTRY.find(item=>item.id===toolId);
  if(!tool) throw new Error("Unknown AXIVESTRA open-source tool: "+toolId);
  const flag="AXIVESTRA_TOOL_"+toolId.toUpperCase()+"_ENABLED";
  if(tool.defaultEnabled!==true && env[flag]!=="true") return false;
  try { assertToolCanRun(toolId,context); return true; } catch { return false; }
}

export function assertWhatsAppSendFree(context={}) {
  if(context.paidTemplate===true || context.messageCategory!=="service")
    throw new Error("Only non-template service replies inside a verified free WhatsApp quota are permitted.");
  if(!(Number(context.freeQuotaRemaining)>0) || context.chargeable===true || Number(context.chargeInr||0)>0)
    throw new Error("WhatsApp free quota is unavailable or a charge may apply; outbound sending is blocked.");
  if(!context.explicitRecipient || context.userConfirmedSend!==true || context.optOutChecked!==true)
    throw new Error("WhatsApp sends require an explicit recipient, user confirmation and opt-out check.");
  return true;
}

export function assertToolCanRun(toolId,context={}) {
  const tool=OPEN_SOURCE_TOOL_REGISTRY.find(item=>item.id===toolId);
  if(!tool) throw new Error("Unknown AXIVESTRA open-source tool: "+toolId);
  if(context.freeOnly!==true) throw new Error("Free-only mode must be explicitly selected.");
  if(context.paidProviderRequested===true || context.providerCostIncurred===true || Number(context.providerSpendInr||0)>0)
    throw new Error("Paid providers and non-zero provider spend are excluded from AXIVESTRA free-only integrations.");
  if(tool.id==="moneyprinterturbo" &&
    (context.llmProvider!=="ollama" || context.videoSource!=="local" || context.imageBackend!=="local" || context.ttsBackend!=="local"))
    throw new Error("MoneyPrinterTurbo must use local Ollama, local assets, local image generation and local TTS.");
  if(tool.id==="keelead" && (context.premiumSourcesEnabled===true || context.remoteAiProvider===true || context.personalContactHarvest===true))
    throw new Error("KeeLead is restricted to approved free sources and local AI; premium sources and personal-contact harvesting are disabled.");
  if(tool.id==="activepieces" && context.enterpriseComponents===true)
    throw new Error("Activepieces Enterprise components are excluded; use MIT-licensed community code only.");
  if(tool.id==="chatwoot" && context.enterpriseCode===true)
    throw new Error("Chatwoot Enterprise directory code is excluded; use MIT-licensed community code only.");
  if(tool.id==="documenso" && context.selfHosted!==true)
    throw new Error("Documenso must be self-hosted; paid hosted services are excluded.");
  if(tool.id==="saleor" && context.enterpriseComponents===true)
    throw new Error("Only the BSD-3-Clause Saleor core is permitted; paid add-ons and hosted services are excluded.");
  if(tool.requiresSourceRightsReview && !context.sourceRightsApproved)
    throw new Error("Source rights review is required before this tool can access external sources.");
  if(tool.requiresProviderCostReview && !context.providerCostReviewed)
    throw new Error("Zero-cost channel/provider review is required before this tool can run.");
  if(!context.ownerApproved) throw new Error("Owner approval is required before enabling this tool.");
  if(tool.id==="web_check" && context.authorisedDomain!==true)
    throw new Error("Web-Check requires an explicitly authorised target domain.");
  if(tool.id==="chatwoot" && context.requestOutboundMessaging===true) {
    if(context.channel==="whatsapp") return assertWhatsAppSendFree(context);
    if(!context.explicitRecipient || context.userConfirmedSend!==true || context.optOutChecked!==true)
      throw new Error("Communication sends require an explicit recipient, user confirmation and opt-out check.");
  }
  return true;
}
