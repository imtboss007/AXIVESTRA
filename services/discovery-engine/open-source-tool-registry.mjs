/**
 * AXIVESTRA's approved open-source tool shortlist.
 *
 * This is a capability/permission registry, not an installer or service launcher.
 * All optional integrations remain disabled unless an owner explicitly enables
 * the exact server-side feature flag after the relevant review gates are met.
 */
export const OPEN_SOURCE_TOOL_REGISTRY = Object.freeze([
  Object.freeze({
    id: "documenso",
    repository: "documenso/documenso",
    license: "AGPL-3.0",
    purpose: "document_preparation_and_e_signature",
    integrationMode: "isolated_document_service",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: true,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Restore document workflows as an optional self-hosted service; review AGPL obligations, storage, signing-provider costs and audit requirements before deployment."
  }),
  Object.freeze({
    id: "medusa",
    repository: "medusajs/medusa",
    license: "MIT core; separately licensed enterprise components",
    purpose: "commerce_and_marketplace",
    integrationMode: "separate_optional_commerce_service",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: true,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Restore commerce as an optional separate service; use only MIT-licensed core components unless enterprise licensing is approved."
  }),
  Object.freeze({
    id: "invoice_ninja",
    repository: "invoiceninja/invoiceninja",
    license: "Elastic License 2.0",
    purpose: "invoicing_and_billing",
    integrationMode: "separate_optional_finance_service",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: true,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Optional invoicing service only; Elastic License 2.0 and hosted-service restrictions require legal review."
  }),
  Object.freeze({
    id: "cal_diy",
    repository: "calcom/cal.diy",
    license: "MIT",
    purpose: "appointment_scheduling",
    integrationMode: "separate_optional_scheduling_service",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: false,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Optional scheduling candidate; verify current project maintenance and production-readiness before adoption."
  }),
  Object.freeze({
    id: "chatwoot",
    repository: "chatwoot/chatwoot",
    license: "MIT",
    purpose: "self_hosted_customer_communication_inbox",
    integrationMode: "isolated_communication_adapter",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: false,
    outboundMessaging: "requires_explicit_recipient_and_user_confirmation",
    defaultEnabled: false,
    notes: "Restore communication capability through a self-hosted inbox; preserve consent, opt-out, audit and existing WhatsApp Hub controls."
  }),
  Object.freeze({
    id: "openoutreach",
    repository: "eracle/OpenOutreach",
    license: "Apache-2.0",
    purpose: "lead_discovery_and_qualification",
    integrationMode: "isolated_adapter",
    requiresSourceRightsReview: true,
    requiresProviderCostReview: true,
    outboundMessaging: "disabled",
    defaultEnabled: false,
    notes: "Use discovery and qualification only. Do not invoke provider purchases or mailbox sending."
  }),
  Object.freeze({
    id: "web_check",
    repository: "Lissy93/web-check",
    license: "MIT",
    purpose: "authorised_domain_technical_inspection",
    integrationMode: "isolated_read_only_service",
    requiresSourceRightsReview: true,
    requiresProviderCostReview: false,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Only inspect domains explicitly submitted by an authorised user; no broad scanning or crawling."
  }),
  Object.freeze({
    id: "openserp",
    repository: "karust/openserp",
    license: "MIT",
    purpose: "self_hosted_public_search",
    integrationMode: "existing_search_gateway_adapter",
    requiresSourceRightsReview: true,
    requiresProviderCostReview: false,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Search results remain unverified candidates; source fetch still requires separate source approval."
  }),
  Object.freeze({
    id: "crawlee",
    repository: "apify/crawlee",
    license: "Apache-2.0",
    purpose: "bounded_source_approved_fetching",
    integrationMode: "existing_discovery_worker",
    requiresSourceRightsReview: true,
    requiresProviderCostReview: false,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Use only within AXIVESTRA's existing exact-host, path, quota, evidence and rights gates."
  }),
  Object.freeze({
    id: "n8n_internal",
    repository: "n8n-io/n8n",
    license: "Sustainable Use License",
    purpose: "internal_operations_automation",
    integrationMode: "external_internal_only",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: true,
    outboundMessaging: "disabled",
    defaultEnabled: false,
    notes: "Not bundled or exposed as an AXIVESTRA customer feature; licence and deployment review required."
  }),
  Object.freeze({
    id: "moneyprinterturbo",
    repository: "harry0703/MoneyPrinterTurbo",
    license: "MIT",
    purpose: "separate_marketing_content_studio",
    integrationMode: "separate_optional_application",
    requiresSourceRightsReview: false,
    requiresProviderCostReview: true,
    outboundMessaging: "not_applicable",
    defaultEnabled: false,
    notes: "Keep outside the core AXIVESTRA runtime; paid generation providers remain off."
  })
]);

export const RETAINED_PRODUCT_AREAS = Object.freeze([
  "communication",
  "documents",
  "commerce",
  "discovery",
  "research",
  "analysis",
  "qualification",
  "internal_automation",
  "marketing",
  "scheduling"
]);

export const REMOVED_OPTIONAL_PRODUCT_AREAS = Object.freeze([]);

export function isOpenSourceToolEnabled(toolId, env = process.env, context = {}) {
  const tool = OPEN_SOURCE_TOOL_REGISTRY.find(item => item.id === toolId);
  if (!tool) throw new Error("Unknown AXIVESTRA open-source tool: " + toolId);
  const flag = "AXIVESTRA_TOOL_" + toolId.toUpperCase() + "_ENABLED";
  if (tool.defaultEnabled !== true && env[flag] !== "true") return false;
  try {
    assertToolCanRun(toolId, context);
    return true;
  } catch {
    return false;
  }
}

export function assertToolCanRun(toolId, context = {}) {
  const tool = OPEN_SOURCE_TOOL_REGISTRY.find(item => item.id === toolId);
  if (!tool) throw new Error("Unknown AXIVESTRA open-source tool: " + toolId);
  if (!context.ownerApproved) throw new Error("Owner approval is required before enabling this tool.");
  if (tool.requiresSourceRightsReview && !context.sourceRightsApproved) {
    throw new Error("Source rights review is required before this tool can access external sources.");
  }
  if (tool.requiresProviderCostReview && !context.providerCostReviewed) {
    throw new Error("Provider cost review is required before this tool can run.");
  }
  if (tool.outboundMessaging === "disabled" && context.requestOutboundMessaging === true) {
    throw new Error("Outbound messaging is disabled for this AXIVESTRA integration.");
  }
  if (tool.outboundMessaging === "requires_explicit_recipient_and_user_confirmation" &&
      context.requestOutboundMessaging === true &&
      (!context.explicitRecipient || context.userConfirmedSend !== true || context.optOutChecked !== true)) {
    throw new Error("Communication sends require an explicit recipient, user confirmation and opt-out check.");
  }
  if (tool.id === "web_check" && context.authorisedDomain !== true) {
    throw new Error("Web-Check requires an explicitly authorised target domain.");
  }
  return true;
}
