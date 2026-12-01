import test from "node:test";
import assert from "node:assert/strict";
import {
  OPEN_SOURCE_TOOL_REGISTRY,
  RETAINED_PRODUCT_AREAS,
  REMOVED_OPTIONAL_PRODUCT_AREAS,
  isOpenSourceToolEnabled,
  assertToolCanRun
} from "../open-source-tool-registry.mjs";

test("communication and the approved discovery, inspection, internal automation and marketing tools are listed", () => {
  assert.deepEqual(OPEN_SOURCE_TOOL_REGISTRY.map(tool => tool.id), [
    "documenso", "medusa", "invoice_ninja", "cal_diy", "chatwoot",
    "openoutreach", "web_check", "openserp", "crawlee", "n8n_internal", "moneyprinterturbo"
  ]);
});

test("communication, documents, commerce and scheduling are retained", () => {
  for (const area of ["communication", "documents", "commerce", "scheduling"]) {
    assert.ok(RETAINED_PRODUCT_AREAS.includes(area));
  }
  assert.deepEqual(REMOVED_OPTIONAL_PRODUCT_AREAS, []);
});

test("document and commerce tools remain optional and disabled by default", () => {
  for (const id of ["documenso", "medusa", "invoice_ninja", "cal_diy"]) {
    const tool = OPEN_SOURCE_TOOL_REGISTRY.find(item => item.id === id);
    assert.ok(tool, id + " should be present in the optional tool registry");
    assert.equal(tool.defaultEnabled, false);
  }
});

test("Chatwoot outbound communication requires recipient, confirmation and opt-out checks", () => {
  assert.throws(() => assertToolCanRun("chatwoot", {
    ownerApproved: true, requestOutboundMessaging: true
  }), /explicit recipient, user confirmation and opt-out check/);
  assert.equal(assertToolCanRun("chatwoot", {
    ownerApproved: true, requestOutboundMessaging: true,
    explicitRecipient: "customer@example.com", userConfirmedSend: true, optOutChecked: true
  }), true);
});



test("all optional integrations are disabled by default and require approval even when the server flag is true", () => {
  for (const tool of OPEN_SOURCE_TOOL_REGISTRY) {
    assert.equal(tool.defaultEnabled, false);
    assert.equal(isOpenSourceToolEnabled(tool.id, {
      ["AXIVESTRA_TOOL_" + tool.id.toUpperCase() + "_ENABLED"]: "true"
    }), false);
  }
  assert.equal(isOpenSourceToolEnabled("openoutreach", {
    AXIVESTRA_TOOL_OPENOUTREACH_ENABLED: "true"
  }, {
    ownerApproved: true, sourceRightsApproved: true, providerCostReviewed: true
  }), true);
  assert.equal(isOpenSourceToolEnabled("web_check", {
    AXIVESTRA_TOOL_WEB_CHECK_ENABLED: "true"
  }, {
    ownerApproved: true, sourceRightsApproved: true, authorisedDomain: true
  }), true);
});

test("unknown tools fail closed", () => {
  assert.throws(() => isOpenSourceToolEnabled("unknown"), /Unknown AXIVESTRA open-source tool/);
  assert.throws(() => assertToolCanRun("unknown"), /Unknown AXIVESTRA open-source tool/);
});

test("OpenOutreach requires owner, source-rights and provider-cost approval", () => {
  assert.throws(() => assertToolCanRun("openoutreach"), /Owner approval/);
  assert.throws(() => assertToolCanRun("openoutreach", { ownerApproved: true }), /Source rights review/);
  assert.throws(() => assertToolCanRun("openoutreach", {
    ownerApproved: true, sourceRightsApproved: true
  }), /Provider cost review/);
  assert.equal(assertToolCanRun("openoutreach", {
    ownerApproved: true, sourceRightsApproved: true, providerCostReviewed: true
  }), true);
});

test("OpenOutreach cannot send outbound messages through the AXIVESTRA integration", () => {
  assert.throws(() => assertToolCanRun("openoutreach", {
    ownerApproved: true, sourceRightsApproved: true, providerCostReviewed: true,
    requestOutboundMessaging: true
  }), /Outbound messaging is disabled/);
});

test("Web-Check requires explicit authorisation for the target domain", () => {
  assert.throws(() => assertToolCanRun("web_check", {
    ownerApproved: true, sourceRightsApproved: true
  }), /explicitly authorised target domain/);
  assert.equal(assertToolCanRun("web_check", {
    ownerApproved: true, sourceRightsApproved: true, authorisedDomain: true
  }), true);
});

test("OpenSERP results cannot bypass source-rights approval", () => {
  assert.throws(() => assertToolCanRun("openserp", { ownerApproved: true }), /Source rights review/);
  assert.equal(assertToolCanRun("openserp", {
    ownerApproved: true, sourceRightsApproved: true
  }), true);
});

test("n8n internal and MoneyPrinterTurbo remain subject to provider-cost review", () => {
  assert.throws(() => assertToolCanRun("n8n_internal", { ownerApproved: true }), /Provider cost review/);
  assert.throws(() => assertToolCanRun("moneyprinterturbo", { ownerApproved: true }), /Provider cost review/);
});
