import { z } from "zod";

const SOURCE_TYPES = new Set(["official_api", "licensed_api", "open_dataset"]);
const PENDING_MARKERS = new Set(["", "pending", "pending review", "unreviewed", "unknown", "not reviewed"]);
const SENSITIVE_KEY = /(?:^|_)(?:email|phone|mobile|telephone|contact|person|date_of_birth|dob|pan|aadhaar|passport|password|token|secret|api_key)(?:$|_)/i;
const ROUTE_SEGMENT = /^[a-z][a-z0-9_-]{0,63}$/;
const RESPONSE_SCHEMA = z.object({
  results: z.array(z.record(z.string(), z.unknown())).max(2_000)
}).passthrough();

const text = value => typeof value === "string" ? value.trim() : "";
const isRecord = value => Boolean(value && typeof value === "object" && !Array.isArray(value));

function approvedOrigin(baseUrl, allowedServiceOrigins) {
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new TypeError("OpenBB service URL is invalid.");
  }

  const localHttp = url.protocol === "http:" &&
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !localHttp) {
    throw new TypeError("OpenBB service must use HTTPS, except for a local loopback service.");
  }
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new TypeError("OpenBB service URL must be an origin only, without credentials or path.");
  }
  if (!Array.isArray(allowedServiceOrigins) ||
      !allowedServiceOrigins.includes(url.origin)) {
    throw new TypeError("OpenBB service origin is not in the trusted server allow-list.");
  }
  return url.origin;
}

function validateRoute(route, source) {
  if (typeof route !== "string" || !route.startsWith("/api/v1/") ||
      route.includes("%") || route.includes("?") || route.includes("#") ||
      route.includes("\\\\")) {
    throw new TypeError("OpenBB route must be an exact V5 API route.");
  }
  const segments = route.split("/").slice(1);
  if (segments.length < 5 || segments.length > 9 ||
      segments.some(segment => !ROUTE_SEGMENT.test(segment)) ||
      segments[0] !== "api" || segments[1] !== "v1" ||
      segments[2] !== text(source.providerId)) {
    throw new TypeError("OpenBB route does not match the approved provider namespace.");
  }
  if (!Array.isArray(source.allowedRoutes) || !source.allowedRoutes.includes(route)) {
    throw new Error("OpenBB route is not approved for this financial data source.");
  }
}

function isHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validateSource({ companyId, source, origin }) {
  if (!isRecord(source) || !text(companyId) || source.companyId !== companyId ||
      !text(source.id) || source.status !== "approved" || !SOURCE_TYPES.has(source.sourceType)) {
    throw new Error("An approved company-scoped financial data source is required.");
  }
  if (!Array.isArray(source.allowedPurposes) ||
      !source.allowedPurposes.includes("financial_research")) {
    throw new Error("The source is not approved for financial research.");
  }
  if (source.openbbMajorVersion !== 5 ||
      text(source.openbbLicenseRef) !== "Apache-2.0") {
    throw new Error("Only a separately reviewed OpenBB ODP V5 Apache-2.0 service is supported.");
  }
  if (source.openbbOrigin !== origin) {
    throw new Error("OpenBB service origin does not match the approved source record.");
  }
  if (source.providerTermsReviewed !== true ||
      !isHttpsUrl(text(source.providerTermsUrl)) ||
      PENDING_MARKERS.has(text(source.providerDataRightsRef).toLowerCase())) {
    throw new Error("Underlying financial provider terms and data rights are not approved.");
  }
  if (!Array.isArray(source.allowedFields) || source.allowedFields.length < 1 ||
      source.allowedFields.length > 80 ||
      source.allowedFields.some(field => typeof field !== "string" ||
        !ROUTE_SEGMENT.test(field) || SENSITIVE_KEY.test(field))) {
    throw new Error("The financial field allow-list is invalid or includes a sensitive field.");
  }
  if (!Array.isArray(source.allowedParams) || source.allowedParams.length > 40 ||
      source.allowedParams.some(param => typeof param !== "string" ||
        !ROUTE_SEGMENT.test(param) || SENSITIVE_KEY.test(param))) {
    throw new Error("The financial query-parameter allow-list is invalid.");
  }
}

function validateParams(params, allowedParams) {
  if (params === undefined) return {};
  if (!isRecord(params) || Object.keys(params).length > 20) {
    throw new TypeError("OpenBB query parameters must be a small plain object.");
  }
  const clean = {};
  for (const [key, value] of Object.entries(params)) {
    if (!allowedParams.includes(key) || SENSITIVE_KEY.test(key)) {
      throw new TypeError("OpenBB request contains an unapproved query parameter.");
    }
    if (typeof value === "string") {
      if (value.length > 128 || /[\u0000-\u001f\u007f]/.test(value)) {
        throw new TypeError("OpenBB query parameter is too long or contains control characters.");
      }
      clean[key] = value;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      clean[key] = String(value);
    } else if (typeof value === "boolean") {
      clean[key] = String(value);
    } else {
      throw new TypeError("OpenBB query parameters must be scalar strings, numbers or booleans.");
    }
  }
  return clean;
}

function safeScalar(value) {
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") return value.length <= 4_000;
  return typeof value === "number" && Number.isFinite(value);
}

function filterRows(rows, allowedFields) {
  const fieldSet = new Set(allowedFields);
  return rows.map(row => {
    const filtered = {};
    for (const [key, value] of Object.entries(row)) {
      if (fieldSet.has(key) && !SENSITIVE_KEY.test(key) && safeScalar(value)) {
        filtered[key] = value;
      }
    }
    return filtered;
  }).filter(row => Object.keys(row).length > 0);
}

/**
 * Creates an opt-in transport adapter for an owner-operated OpenBB ODP V5 API.
 *
 * OpenBB is a connector platform, not the owner/licensor of every underlying
 * financial dataset. Each injected source must separately approve its provider,
 * data rights, purpose, exact route, parameters and output fields.
 *
 * No credentials are read from process.env or persisted. No request occurs
 * unless the trusted server caller explicitly creates the adapter with
 * enabled:true and the source passes all approval checks.
 */
export function createOpenBbV5FinancialAdapter({
  enabled = false,
  baseUrl,
  allowedServiceOrigins = [],
  basicAuth,
  gatewayBearerToken,
  fetchImpl = globalThis.fetch,
  timeoutMs = 15_000,
  maxResponseBytes = 1_000_000,
  clock = () => new Date().toISOString()
} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 30_000) {
    throw new TypeError("OpenBB request timeout must be between 1000 and 30000 ms.");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1_024 ||
      maxResponseBytes > 5_000_000) {
    throw new TypeError("OpenBB response limit must be between 1024 and 5000000 bytes.");
  }
  if (typeof fetchImpl !== "function") {
    throw new TypeError("OpenBB fetch implementation is invalid.");
  }

  if (enabled !== true) {
    return Object.freeze({
      enabled: false,
      providerId: "openbb-odp-v5",
      async fetchFinancialData() {
        throw new Error("OpenBB financial data adapter is disabled.");
      }
    });
  }

  const origin = approvedOrigin(baseUrl, allowedServiceOrigins);
  const hasBasicAuth = basicAuth !== undefined;
  const hasGatewayBearer = gatewayBearerToken !== undefined;
  if (hasBasicAuth && hasGatewayBearer) {
    throw new TypeError("Choose native OpenBB Basic auth or a gateway bearer token, not both.");
  }
  if (hasBasicAuth && (!isRecord(basicAuth) ||
      typeof basicAuth.username !== "string" || basicAuth.username.trim().length < 1 ||
      typeof basicAuth.password !== "string" || basicAuth.password.length < 8 ||
      /[\\r\\n]/.test(basicAuth.username) || /[\\r\\n]/.test(basicAuth.password))) {
    throw new TypeError("OpenBB Basic-auth credentials are invalid.");
  }
  if (hasGatewayBearer &&
      (typeof gatewayBearerToken !== "string" || gatewayBearerToken.trim().length < 8)) {
    throw new TypeError("OpenBB gateway bearer token is invalid.");
  }
  const authHeader = hasBasicAuth
    ? `Basic ${Buffer.from(`${basicAuth.username.trim()}:${basicAuth.password}`, "utf8").toString("base64")}`
    : hasGatewayBearer ? `Bearer ${gatewayBearerToken.trim()}` : null;

  return Object.freeze({
    enabled: true,
    providerId: "openbb-odp-v5",
    async fetchFinancialData({
      companyId,
      source,
      route,
      params,
      signal
    } = {}) {
      validateSource({ companyId, source, origin });
      validateRoute(route, source);
      const query = validateParams(params, source.allowedParams);

      const url = new URL(route, origin);
      for (const key of Object.keys(query).sort()) {
        url.searchParams.set(key, query[key]);
      }

      const headers = { accept: "application/json" };
      if (authHeader) headers.authorization = authHeader;
      const timeoutSignal = AbortSignal.timeout(timeoutMs);
      const requestSignal = signal
        ? AbortSignal.any([signal, timeoutSignal])
        : timeoutSignal;

      let response;
      let raw;
      try {
        response = await fetchImpl(url, {
          method: "GET",
          headers,
          signal: requestSignal,
          redirect: "error"
        });
        if (!response || response.ok !== true) {
          const status = Number.isInteger(response?.status) ? response.status : 0;
          throw new Error(`OpenBB service returned HTTP ${status}.`);
        }
        const declaredLength = Number(response.headers?.get?.("content-length"));
        if (Number.isFinite(declaredLength) && declaredLength > maxResponseBytes) {
          throw new Error("OpenBB response exceeded the configured size limit.");
        }
        raw = await response.text();
        if (Buffer.byteLength(raw, "utf8") > maxResponseBytes) {
          throw new Error("OpenBB response exceeded the configured size limit.");
        }
      } catch (error) {
        if (error?.message === "OpenBB response exceeded the configured size limit.") throw error;
        const statusMessage = /^OpenBB service returned HTTP \d+\.$/.test(error?.message || "")
          ? error.message
          : "OpenBB financial data request failed; upstream details were suppressed.";
        throw new Error(statusMessage);
      }

      let decoded;
      try {
        decoded = JSON.parse(raw);
      } catch {
        throw new Error("OpenBB response was not valid JSON.");
      }
      const parsed = RESPONSE_SCHEMA.safeParse(decoded);
      if (!parsed.success) {
        throw new Error("OpenBB response did not match the expected V5 results envelope.");
      }

      const rows = filterRows(parsed.data.results, source.allowedFields);
      return Object.freeze({
        recordType: "openbb_financial_data_observation",
        status: "unverified_provider_observation",
        companyId,
        sourceId: source.id,
        providerId: source.providerId,
        openbbMajorVersion: 5,
        route,
        fetchedAt: clock(),
        rowCount: rows.length,
        rows
      });
    }
  });
}
