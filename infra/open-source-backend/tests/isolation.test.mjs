import assert from "node:assert/strict";
const KEYCLOAK = process.env.KEYCLOAK_URL || "http://localhost:8180";
const GATEWAY = process.env.GATEWAY_URL || "http://localhost:8787";
const REALM = "axivestra-local";
const CLIENT = "axivestra-local";
const PASSWORD = "DemoOnly!123";

async function waitForKeycloak() {
  const deadline = Date.now() + 180_000;
  let last = "not reachable";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${KEYCLOAK}/realms/${REALM}/.well-known/openid-configuration`);
      if (response.ok) return;
      last = "HTTP " + response.status;
    } catch (error) { last = error.message; }
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw new Error("Keycloak did not become ready: " + last);
}
async function login(username) {
  const body = new URLSearchParams({ client_id: CLIENT, grant_type: "password", username, password: PASSWORD });
  const response = await fetch(`${KEYCLOAK}/realms/${REALM}/protocol/openid-connect/token`, {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body
  });
  const data = await response.json();
  assert.equal(response.status, 200, `Login failed for ${username}: ${JSON.stringify(data)}`);
  assert.ok(data.access_token, "Keycloak must return an access token");
  return data.access_token;
}
async function api(token, path, init = {}) {
  const response = await fetch(GATEWAY + "/api" + path, {
    ...init, headers: { ...(init.headers || {}), authorization: "Bearer " + token }
  });
  const raw = await response.text();
  let body;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  return { status: response.status, body };
}

await waitForKeycloak();
const [lenderToken, customerToken] = await Promise.all([login("lender.demo"), login("customer.demo")]);
const [lenderCompanies, customerCompanies, missingAuth] = await Promise.all([
  api(lenderToken, "/companies?select=id,name"),
  api(customerToken, "/companies?select=id,name"),
  fetch(GATEWAY + "/api/companies?select=id").then(async r => ({ status: r.status, body: await r.text() }))
]);
assert.equal(lenderCompanies.status, 200, JSON.stringify(lenderCompanies.body));
assert.equal(customerCompanies.status, 200, JSON.stringify(customerCompanies.body));
assert.equal(lenderCompanies.body.length, 1);
assert.equal(customerCompanies.body.length, 1);
assert.equal(lenderCompanies.body[0].id, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
assert.equal(customerCompanies.body[0].id, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
assert.equal(missingAuth.status, 401);

const [lenderRecords, customerRecords, lenderProfiles, customerProfiles] = await Promise.all([
  api(lenderToken, "/company_records?select=company_id,record_key"),
  api(customerToken, "/company_records?select=company_id,record_key"),
  api(lenderToken, "/discovery_profiles?select=company_id,workspace_key,discovery_mode"),
  api(customerToken, "/discovery_profiles?select=company_id,workspace_key,discovery_mode")
]);
for (const result of [lenderRecords, customerRecords, lenderProfiles, customerProfiles]) assert.equal(result.status, 200, JSON.stringify(result.body));
assert.deepEqual(lenderRecords.body.map(row => row.record_key), ["SYNTHETIC-LENDER-001"]);
assert.deepEqual(customerRecords.body.map(row => row.record_key), ["SYNTHETIC-CUSTOMER-001"]);
assert.deepEqual(lenderProfiles.body.map(row => row.discovery_mode), ["LENDER"]);
assert.deepEqual(customerProfiles.body.map(row => row.discovery_mode), ["CUSTOMER"]);

const crossRead = await api(lenderToken, "/company_records?select=record_key&company_id=eq.bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
assert.equal(crossRead.status, 200);
assert.deepEqual(crossRead.body, [], "RLS must hide another company's records");

const forbiddenWrite = await api(lenderToken, "/company_records", {
  method: "POST",
  headers: { "content-type": "application/json", prefer: "return=representation" },
  body: JSON.stringify({
    company_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    record_type: "property", record_key: "SYNTHETIC-CROSS-TENANT-ATTACK", payload: { demo: true },
    created_by: "11111111-1111-4111-8111-111111111111",
    updated_by: "11111111-1111-4111-8111-111111111111"
  })
});
assert.ok([401, 403].includes(forbiddenWrite.status), "Cross-company write must be rejected: " + JSON.stringify(forbiddenWrite));
console.log("PASS: Keycloak login, PostgREST JWT bridge, tenant isolation, LENDER/CUSTOMER workspace isolation, unauthenticated denial, cross-company read/write denial.");
