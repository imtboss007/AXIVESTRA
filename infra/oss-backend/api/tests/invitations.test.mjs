import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";

const caller = {
  sub: "11111111-1111-4111-8111-111111111111",
  role: "authenticated",
  iss: "http://issuer.test/realms/axivestra",
  aud: "axivestra-api"
};
const invitedUserId = "22222222-2222-4222-8222-222222222222";

function buildPool({ result, failure } = {}) {
  const calls = [];
  const client = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.includes("invite_existing_company_member")) {
        if (failure) throw failure;
        return { rows: [{ user_id: result || invitedUserId }] };
      }
      return { rows: [] };
    },
    release() { calls.push({ sql: "RELEASE" }); }
  };
  return { pool: { connect: async () => client, query: async () => ({ rows: [] }) }, calls };
}

function authenticatedApp(pool) {
  const requireAuth = async (context, next) => {
    context.set("identity", caller);
    await next();
  };
  return createApp({ pool, requireAuth });
}

test("invitation API validates input before opening a database transaction", async () => {
  const { pool, calls } = buildPool();
  const response = await authenticatedApp(pool).request("/v1/functions/invite-company-member", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      email: "not-an-email",
      role: "staff"
    })
  });
  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});

test("invitation API grants a registered account through a transaction-scoped RLS context", async () => {
  const { pool, calls } = buildPool();
  const response = await authenticatedApp(pool).request("/v1/functions/invite-company-member", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      email: "customer@example.test",
      role: "staff"
    })
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.userId, invitedUserId);
  assert.equal(body.email, "customer@example.test");
  assert.ok(calls.some(call => call.sql === "BEGIN"));
  assert.ok(calls.some(call => call.sql === "SET LOCAL ROLE authenticated"));
  assert.ok(calls.some(call => call.sql.includes("set_config('request.jwt.claims'")));
  const invitation = calls.find(call => call.sql.includes("invite_existing_company_member"));
  assert.deepEqual(invitation.params, [
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "customer@example.test",
    "staff"
  ]);
  assert.ok(calls.some(call => call.sql === "COMMIT"));
});

test("invitation API refuses unregistered identities without auto-creating accounts", async () => {
  const { pool } = buildPool({ failure: Object.assign(new Error("User account not registered."), { code: "P0002" }) });
  const response = await authenticatedApp(pool).request("/v1/functions/invite-company-member", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      email: "unknown@example.test",
      role: "staff"
    })
  });
  assert.equal(response.status, 404);
  assert.match((await response.json()).error, /User account not registered/);
});

test("invitation API rejects callers without owner/admin company permission", async () => {
  const { pool } = buildPool({ failure: Object.assign(new Error("permission denied"), { code: "42501" }) });
  const response = await authenticatedApp(pool).request("/v1/functions/invite-company-member", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      email: "customer@example.test",
      role: "staff"
    })
  });
  assert.equal(response.status, 403);
});

test("invitation API does not allow owner role escalation", async () => {
  const { pool, calls } = buildPool();
  const response = await authenticatedApp(pool).request("/v1/functions/invite-company-member", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      email: "customer@example.test",
      role: "owner"
    })
  });
  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});
