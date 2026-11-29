import test from "node:test";
import assert from "node:assert/strict";
import { createOpenBbV5FinancialAdapter } from "./openbb-v5-financial-data-adapter.mjs";
import { createOpenBbV5FinancialAdapter as createFromE10Worker } from "./enrichment-worker.mjs";

const BASE_URL = "http://127.0.0.1:6900";
const SOURCE = Object.freeze({
  id: "finance-source-01",
  companyId: "company-01",
  status: "approved",
  sourceType: "licensed_api",
  allowedPurposes: ["financial_research"],
  openbbMajorVersion: 5,
  openbbLicenseRef: "Apache-2.0",
  openbbOrigin: BASE_URL,
  providerId: "cboe",
  providerTermsReviewed: true,
  providerTermsUrl: "https://data-provider.example/terms",
  providerDataRightsRef: "reviewed-provider-rights-2026-11",
  allowedRoutes: ["/api/v1/cboe/equity/historical"],
  allowedParams: ["symbol", "start_date", "end_date"],
  allowedFields: ["symbol", "date", "open", "high", "low", "close", "volume"]
});

const okResponse = payload => ({
  ok: true,
  status: 200,
  headers: { get: name => name === "content-length" ? String(Buffer.byteLength(JSON.stringify(payload))) : null },
  text: async () => JSON.stringify(payload)
});

function enabledAdapter(fetchImpl, extra = {}) {
  return createOpenBbV5FinancialAdapter({
    enabled: true,
    baseUrl: BASE_URL,
    allowedServiceOrigins: [BASE_URL],
    fetchImpl,
    clock: () => "2026-11-29T12:00:00.000Z",
    ...extra
  });
}

test("E10 enrichment worker exposes the optional OpenBB V5 adapter without starting it", () => {
  assert.equal(createFromE10Worker, createOpenBbV5FinancialAdapter);
});

test("OpenBB V5 adapter is disabled by default and makes no request", async () => {
  let called = false;
  const adapter = createOpenBbV5FinancialAdapter({
    fetchImpl: async () => { called = true; return okResponse({ results: [] }); }
  });
  assert.equal(adapter.enabled, false);
  await assert.rejects(
    adapter.fetchFinancialData({ companyId: "company-01", source: SOURCE, route: SOURCE.allowedRoutes[0] }),
    /adapter is disabled/
  );
  assert.equal(called, false);
});

test("approved V5 route returns only approved financial fields with provenance metadata", async () => {
  let request;
  const adapter = enabledAdapter(async (url, options) => {
    request = { url: String(url), options };
    return okResponse({ results: [{
      symbol: "AAPL",
      date: "2026-11-28",
      open: 270.1,
      high: 272.5,
      low: 269.8,
      close: 271.4,
      volume: 1200000,
      contact_email: "not-for-ingestion@example.invalid",
      unapproved_value: "drop-me"
    }] });
  }, { gatewayBearerToken: "server-test-token-only" });

  const result = await adapter.fetchFinancialData({
    companyId: "company-01",
    source: SOURCE,
    route: SOURCE.allowedRoutes[0],
    params: { symbol: "AAPL", start_date: "2026-11-01", end_date: "2026-11-29" }
  });

  assert.equal(result.recordType, "openbb_financial_data_observation");
  assert.equal(result.status, "unverified_provider_observation");
  assert.equal(result.sourceId, "finance-source-01");
  assert.equal(result.providerId, "cboe");
  assert.equal(result.openbbMajorVersion, 5);
  assert.equal(result.fetchedAt, "2026-11-29T12:00:00.000Z");
  assert.equal(result.rowCount, 1);
  assert.deepEqual(result.rows[0], {
    symbol: "AAPL",
    date: "2026-11-28",
    open: 270.1,
    high: 272.5,
    low: 269.8,
    close: 271.4,
    volume: 1200000
  });

  const parsedUrl = new URL(request.url);
  assert.equal(parsedUrl.pathname, "/api/v1/cboe/equity/historical");
  assert.equal(parsedUrl.searchParams.get("symbol"), "AAPL");
  assert.equal(parsedUrl.searchParams.get("start_date"), "2026-11-01");
  assert.equal(parsedUrl.searchParams.get("end_date"), "2026-11-29");
  assert.equal(request.options.method, "GET");
  assert.equal(request.options.redirect, "error");
  assert.equal(request.options.headers.authorization, "Bearer server-test-token-only");
  assert.equal(request.options.headers.accept, "application/json");
});

test("pending or wrong-company sources fail before any provider request", async () => {
  let called = false;
  const adapter = enabledAdapter(async () => { called = true; return okResponse({ results: [] }); });

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: { ...SOURCE, status: "pending" },
    route: SOURCE.allowedRoutes[0]
  }), /approved company-scoped/);

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "another-company",
    source: SOURCE,
    route: SOURCE.allowedRoutes[0]
  }), /approved company-scoped/);

  assert.equal(called, false);
});

test("unapproved route and query parameters fail before the network boundary", async () => {
  let called = false;
  const adapter = enabledAdapter(async () => { called = true; return okResponse({ results: [] }); });

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: SOURCE,
    route: "/api/v1/cboe/equity/quote"
  }), /not approved/);

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: SOURCE,
    route: "/api/v1/cboe/equity\\historical"
  }), /exact V5 API route/);

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: SOURCE,
    route: SOURCE.allowedRoutes[0],
    params: { symbol: "AAPL", api_key: "should-not-pass" }
  }), /unapproved query parameter/);

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: SOURCE,
    route: SOURCE.allowedRoutes[0],
    params: { symbol: { injected: true } }
  }), /scalar strings/);

  assert.equal(called, false);
});

test("V4, unreviewed provider rights and personal fields in the allow-list are rejected", async () => {
  let called = false;
  const adapter = enabledAdapter(async () => { called = true; return okResponse({ results: [] }); });

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: { ...SOURCE, openbbMajorVersion: 4, openbbLicenseRef: "AGPL-3.0-only" },
    route: SOURCE.allowedRoutes[0]
  }), /Only a separately reviewed OpenBB ODP V5/);

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: { ...SOURCE, providerDataRightsRef: "pending" },
    route: SOURCE.allowedRoutes[0]
  }), /provider terms and data rights are not approved/);

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01",
    source: { ...SOURCE, allowedFields: [...SOURCE.allowedFields, "contact_email"] },
    route: SOURCE.allowedRoutes[0]
  }), /sensitive field/);

  assert.equal(called, false);
});

test("service origin must be trusted and remote service connections must use HTTPS", () => {
  assert.throws(() => createOpenBbV5FinancialAdapter({
    enabled: true,
    baseUrl: "https://openbb.example",
    allowedServiceOrigins: ["https://other.example"],
    fetchImpl: async () => okResponse({ results: [] })
  }), /not in the trusted server allow-list/);

  assert.throws(() => createOpenBbV5FinancialAdapter({
    enabled: true,
    baseUrl: "http://openbb.example",
    allowedServiceOrigins: ["http://openbb.example"],
    fetchImpl: async () => okResponse({ results: [] })
  }), /must use HTTPS/);
});

test("malformed and oversized OpenBB responses are rejected", async () => {
  const malformed = enabledAdapter(async () => ({
    ok: true,
    status: 200,
    headers: { get: () => null },
    text: async () => "{not-json"
  }));
  await assert.rejects(malformed.fetchFinancialData({
    companyId: "company-01", source: SOURCE, route: SOURCE.allowedRoutes[0]
  }), /not valid JSON/);

  const oversized = enabledAdapter(async () => ({
    ok: true,
    status: 200,
    headers: { get: () => "5000" },
    text: async () => "x".repeat(5000)
  }), { maxResponseBytes: 1024 });
  await assert.rejects(oversized.fetchFinancialData({
    companyId: "company-01", source: SOURCE, route: SOURCE.allowedRoutes[0]
  }), /size limit/);
});

test("upstream transport errors are suppressed and never echo service secrets", async () => {
  const secret = "provider-secret-that-must-not-escape";
  const adapter = enabledAdapter(async () => {
    throw new Error(`upstream echoed ${secret}`);
  }, { gatewayBearerToken: "server-test-token" });

  await assert.rejects(adapter.fetchFinancialData({
    companyId: "company-01", source: SOURCE, route: SOURCE.allowedRoutes[0]
  }), error => {
    assert.match(error.message, /upstream details were suppressed/);
    assert.equal(error.message.includes(secret), false);
    return true;
  });
});

test("native OpenBB Basic authentication is supported for a secured ODP REST service", async () => {
  let request;
  const adapter = enabledAdapter(async (_url, options) => {
    request = options;
    return okResponse({ results: [] });
  }, {
    basicAuth: { username: "axivestra-worker", password: "test-password-not-a-secret" }
  });
  await adapter.fetchFinancialData({
    companyId: "company-01",
    source: SOURCE,
    route: SOURCE.allowedRoutes[0],
    params: { symbol: "AAPL" }
  });
  assert.equal(
    request.headers.authorization,
    "Basic " + Buffer.from("axivestra-worker:test-password-not-a-secret").toString("base64")
  );
});

test("native Basic auth and gateway bearer auth cannot be mixed", () => {
  assert.throws(() => createOpenBbV5FinancialAdapter({
    enabled: true,
    baseUrl: BASE_URL,
    allowedServiceOrigins: [BASE_URL],
    basicAuth: { username: "worker", password: "test-password-long" },
    gatewayBearerToken: "test-gateway-token",
    fetchImpl: async () => okResponse({ results: [] })
  }), /not both/);
});

