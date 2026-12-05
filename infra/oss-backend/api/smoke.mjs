import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";

const env = process.env;
const keycloak = env.KEYCLOAK_INTERNAL_URL || "http://keycloak:8080";
const api = env.API_INTERNAL_URL || "http://api:3000";
const postgrest = env.POSTGREST_INTERNAL_URL || "http://postgrest:3000";
const issuer = env.OIDC_ISSUER || "http://localhost:8180/realms/axivestra";
const s3Endpoint = new URL(env.S3_ENDPOINT || "http://seaweedfs:8333");
const s3AccessKey = env.S3_ACCESS_KEY || "axivestra-local-s3-user";
const s3SecretKey = env.S3_SECRET_KEY || "axivestra-local-s3-secret-change-me";

let lenderTokenForInvite = "";
let customerTokenForInvite = "";

const tenants = [
  {
    username: "lender.demo",
    password: "LenderDemoOnly!2026",
    expectedCompany: "AXIVESTRA Lender Demo Company",
    expectedRecord: "LENDER-DEMO-ONLY",
    expectedPersonalRecord: "LENDER-DEMO-PRIVATE",
    foreignCompanyId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    foreignUserId: "22222222-2222-4222-8222-222222222222"
  },
  {
    username: "customer.demo",
    password: "CustomerDemoOnly!2026",
    expectedCompany: "AXIVESTRA Customer Demo Company",
    expectedRecord: "CUSTOMER-DEMO-ONLY",
    expectedPersonalRecord: "CUSTOMER-DEMO-PRIVATE",
    foreignCompanyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    foreignUserId: "11111111-1111-4111-8111-111111111111"
  }
];

async function waitFor(url, label) {
  const deadline = Date.now() + 120_000;
  let last = "not reached";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(4_000) });
      if (response.ok) return;
      last = "HTTP " + response.status;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await new Promise(resolve => setTimeout(resolve, 2_000));
  }
  throw new Error(label + " did not become ready: " + last);
}

async function getToken(username, password) {
  const body = new URLSearchParams({
    grant_type: "password",
    client_id: "axivestra-test",
    username,
    password
  });
  const response = await fetch(keycloak + "/realms/axivestra/protocol/openid-connect/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });
  const data = await response.json();
  if (!response.ok || typeof data.access_token !== "string") {
    throw new Error("Keycloak demo login failed for " + username + ": " + JSON.stringify(data));
  }
  const tokenParts = data.access_token.split(".");
  let tokenClaims = {};
  try { tokenClaims = JSON.parse(Buffer.from(tokenParts[1], "base64url").toString("utf8")); } catch {}
  process.stdout.write("Keycloak token claims for " + username + ": " + JSON.stringify({
    keys: Object.keys(tokenClaims).sort(),
    iss: tokenClaims.iss,
    aud: tokenClaims.aud ?? null,
    role: tokenClaims.role,
    sub: tokenClaims.sub ?? null,
    scope: tokenClaims.scope,
    email_verified: tokenClaims.email_verified ?? null
  }) + "\\n");
  return data.access_token;
}

async function authorizedJson(url, token) {
  const response = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: response.status, data };
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function hmac(key, value) {
  return createHmac("sha256", key).update(value).digest();
}
function signS3(method, path, body = Buffer.alloc(0)) {
  const date = new Date();
  const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const host = s3Endpoint.host;
  const payloadHash = sha256(body);
  const canonicalHeaders =
    "host:" + host + "\n" +
    "x-amz-content-sha256:" + payloadHash + "\n" +
    "x-amz-date:" + amzDate + "\n";
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [
    method,
    path,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join("\n");
  const scope = dateStamp + "/us-east-1/s3/aws4_request";
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256(canonicalRequest)
  ].join("\n");
  const dateKey = hmac("AWS4" + s3SecretKey, dateStamp);
  const regionKey = hmac(dateKey, "us-east-1");
  const serviceKey = hmac(regionKey, "s3");
  const signingKey = hmac(serviceKey, "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  return {
    "Authorization": "AWS4-HMAC-SHA256 Credential=" + s3AccessKey + "/" + scope +
      ", SignedHeaders=" + signedHeaders + ", Signature=" + signature,
    "x-amz-date": amzDate,
    "x-amz-content-sha256": payloadHash
  };
}

async function s3Request(method, path, body) {
  const bytes = body === undefined ? Buffer.alloc(0) : Buffer.from(body);
  const response = await fetch(new URL(path, s3Endpoint), {
    method,
    headers: signS3(method, path, bytes),
    body: method === "GET" || method === "HEAD" ? undefined : bytes
  });
  return response;
}

async function waitForS3() {
  const deadline = Date.now() + 60_000;
  let last = "not reached";
  while (Date.now() < deadline) {
    try {
      const response = await s3Request("GET", "/");
      if (response.ok) return;
      last = "HTTP " + response.status + " " + (await response.text()).slice(0, 300);
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await new Promise(resolve => setTimeout(resolve, 2_000));
  }
  throw new Error("SeaweedFS S3 endpoint did not become ready: " + last);
}

async function assertStorageRoundTrip() {
  await waitForS3();
  const bucket = "axivestra-oss-smoke";
  const objectPath = "/" + bucket + "/prototype-check.txt";
  const create = await s3Request("PUT", "/" + bucket);
  if (![200, 409].includes(create.status)) {
    throw new Error("SeaweedFS bucket creation failed: HTTP " + create.status + " " + await create.text());
  }
  const content = "AXIVESTRA local synthetic storage test only.";
  const put = await s3Request("PUT", objectPath, content);
  assert.equal(put.status, 200, "S3-compatible object upload must succeed");
  const get = await s3Request("GET", objectPath);
  assert.equal(get.status, 200, "S3-compatible object read must succeed");
  assert.equal(await get.text(), content);
  await s3Request("DELETE", objectPath);
  await s3Request("DELETE", "/" + bucket);
  process.stdout.write("PASS SeaweedFS S3-compatible put/get/delete round trip.\n");
}

await waitFor(api + "/healthz", "Hono API");
await waitFor(postgrest + "/", "PostgREST API");
await waitFor(keycloak + "/realms/axivestra/.well-known/openid-configuration", "Keycloak realm");

for (const tenant of tenants) {
  const token = await getToken(tenant.username, tenant.password);
  if (tenant.username === "lender.demo") lenderTokenForInvite = token;
  if (tenant.username === "customer.demo") customerTokenForInvite = token;

  const session = await authorizedJson(api + "/v1/session", token);
  assert.equal(session.status, 200, "Hono session endpoint must accept the Keycloak token");
  assert.equal(session.data.databaseRole, "authenticated");

  const companyResponse = await authorizedJson(api + "/v1/companies", token);
  assert.equal(companyResponse.status, 200);
  assert.equal(companyResponse.data.companies.length, 1);
  assert.equal(companyResponse.data.companies[0].name, tenant.expectedCompany);

  const restCompanies = await authorizedJson(
    postgrest + "/companies?select=id,name",
    token
  );
  assert.equal(restCompanies.status, 200, "PostgREST must verify the Keycloak JWT");
  assert.equal(restCompanies.data.length, 1);
  assert.equal(restCompanies.data[0].name, tenant.expectedCompany);

  const restRecords = await authorizedJson(
    postgrest + "/company_records?select=record_key",
    token
  );
  assert.equal(restRecords.status, 200, "PostgREST must expose the migrated company record contract");
  assert.equal(restRecords.data.length, 1);
  assert.equal(restRecords.data[0].record_key, tenant.expectedRecord);

  const personalRecords = await authorizedJson(
    postgrest + "/personal_records?select=record_key",
    token
  );
  assert.equal(personalRecords.status, 200, "PostgREST must expose the personal workspace contract");
  assert.equal(personalRecords.data.length, 1);
  assert.equal(personalRecords.data[0].record_key, tenant.expectedPersonalRecord);

  const foreignPersonalRead = await authorizedJson(
    postgrest + "/personal_records?select=record_key&user_id=eq." + tenant.foreignUserId,
    token
  );
  assert.equal(foreignPersonalRead.status, 200);
  assert.deepEqual(foreignPersonalRead.data, [], "Personal RLS must hide another user's records");

  const createCompany = await fetch(postgrest + "/rpc/create_company_with_owner", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ company_name: "DEMO ONLY — RPC tenant creation test" })
  });
  assert.equal(createCompany.status, 200, "The existing company-creation RPC contract must work");
  const createdCompanyId = await createCompany.json();
  assert.match(String(createdCompanyId), /^[0-9a-f-]{36}$/i, "RPC must return a new company UUID");

  const foreignRead = await authorizedJson(
    postgrest + "/companies?select=id,name&id=eq." + tenant.foreignCompanyId,
    token
  );
  assert.equal(foreignRead.status, 200);
  assert.deepEqual(foreignRead.data, [], "RLS must hide the other company's row");

  process.stdout.write("PASS " + tenant.username + " can access only its own company through Hono and PostgREST.\n");
}

const unauthenticated = await fetch(api + "/v1/session");
assert.equal(unauthenticated.status, 401, "Hono API must reject missing bearer tokens");

// Synthetic-only legacy-account migration rehearsal: the Keycloak realm import
// must retain the exact legacy UUID as the token subject, not generate a new ID.
const migrationToken = await getToken("migration.demo", "MigrationDemoOnly!2026");
const migrationClaims = JSON.parse(Buffer.from(migrationToken.split(".")[1], "base64url").toString("utf8"));
assert.equal(migrationClaims.sub, "55555555-5555-4555-8555-555555555555",
  "Keycloak must preserve the imported Supabase UUID as the signed subject");
assert.equal(migrationClaims.email, "migration.demo@axivestra.local");
assert.equal(migrationClaims.email_verified, true,
  "The UUID-preserved migration test identity must have a verified email claim");
const migrationSession = await authorizedJson(api + "/v1/session", migrationToken);
assert.equal(migrationSession.status, 200);
assert.equal(migrationSession.data.userId, "55555555-5555-4555-8555-555555555555",
  "The API must expose the same legacy UUID from the signed Keycloak subject");
for (let attempt=0; attempt<2; attempt++) {
  const provision = await fetch(postgrest + "/rpc/ensure_axivestra_auth_user", {
    method: "POST",
    headers: { Authorization: "Bearer " + migrationToken, "Content-Type": "application/json" },
    body: "{}"
  });
  assert.ok(provision.ok, "Legacy UUID provisioning must be idempotent");
}
process.stdout.write("PASS synthetic UUID-preserving Supabase-to-Keycloak account migration and idempotent identity provisioning.\\n");

const newUserToken = await getToken("new.demo", "NewUserDemoOnly!2026");
const newUserClaims = JSON.parse(Buffer.from(newUserToken.split(".")[1], "base64url").toString("utf8"));
assert.equal(newUserClaims.sub, "33333333-3333-4333-8333-333333333333");
const provisioned = await fetch(postgrest + "/rpc/ensure_axivestra_auth_user", {
  method: "POST",
  headers: { Authorization: "Bearer " + newUserToken, "Content-Type": "application/json" },
  body: "{}"
});
assert.ok(provisioned.ok, "A newly registered Keycloak subject must provision its auth.users compatibility row");
const createdCompany = await fetch(postgrest + "/rpc/create_company_with_owner", {
  method: "POST",
  headers: { Authorization: "Bearer " + newUserToken, "Content-Type": "application/json" },
  body: JSON.stringify({ company_name: "DEMO ONLY — First Login Company" })
});
assert.equal(createdCompany.status, 200, "A new Keycloak account must be able to create its first company");
const newUserCompanies = await authorizedJson(api + "/v1/companies", newUserToken);
assert.equal(newUserCompanies.status, 200);
assert.equal(newUserCompanies.data.companies.length, 1);
assert.equal(newUserCompanies.data.companies[0].name, "DEMO ONLY — First Login Company");
process.stdout.write("PASS first-login identity provisioning and company creation for a new Keycloak user.\n");

const customerBeforeInvite = await authorizedJson(api + "/v1/companies", customerTokenForInvite);
assert.equal(customerBeforeInvite.status, 200);
const customerCompanyCountBeforeInvite = customerBeforeInvite.data.companies.length;

const inviteExisting = await fetch(api + "/v1/functions/invite-company-member", {
  method: "POST",
  headers: { Authorization: "Bearer " + lenderTokenForInvite, "Content-Type": "application/json" },
  body: JSON.stringify({
    companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    email: "customer.demo@axivestra.local",
    role: "staff"
  })
});
assert.equal(inviteExisting.status, 200, "A company owner must be able to grant an existing registered user's membership");
const inviteResult = await inviteExisting.json();
assert.equal(inviteResult.userId, "22222222-2222-4222-8222-222222222222");
const customerCompaniesAfterInvite = await authorizedJson(api + "/v1/companies", customerTokenForInvite);
assert.equal(customerCompaniesAfterInvite.status, 200);
assert.equal(
  customerCompaniesAfterInvite.data.companies.length,
  customerCompanyCountBeforeInvite + 1,
  "A successful grant should add exactly one company to the member"
);
assert.ok(
  customerCompaniesAfterInvite.data.companies.some(company => company.name === "AXIVESTRA Lender Demo Company"),
  "The granted member must see the LENDER demo company"
);

const inviteeEmail = "invite.demo@axivestra.local";
const pendingInviteResponse = await fetch(api + "/v1/functions/invite-company-member", {
  method: "POST",
  headers: { Authorization: "Bearer " + lenderTokenForInvite, "Content-Type": "application/json" },
  body: JSON.stringify({
    companyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    email: inviteeEmail,
    role: "manager"
  })
});
assert.equal(pendingInviteResponse.status, 202, "A new email address must receive a pending one-time invitation");
const pendingInvite = await pendingInviteResponse.json();
assert.equal(pendingInvite.status, "invitation_sent");
assert.equal(pendingInvite.email, inviteeEmail);
assert.equal(pendingInvite.role, "manager");
assert.equal("token" in pendingInvite, false, "The raw invitation token must never be returned by the API");

const mailpitApi = env.MAILPIT_API_URL || "http://mailpit:8025/api/v1";
let mailpitMessage = null;
const mailpitDeadline = Date.now() + 20_000;
while (Date.now() < mailpitDeadline && !mailpitMessage) {
  const mailbox = await fetch(mailpitApi + "/messages?limit=100");
  assert.equal(mailbox.status, 200, "Local Mailpit API must be available");
  const mailboxData = await mailbox.json();
  mailpitMessage = (mailboxData.messages || []).find(message =>
    (message.To || []).some(address => String(address.Address || "").toLowerCase() === inviteeEmail) &&
    String(message.Subject || "").includes("invited to join")
  ) || null;
  if (!mailpitMessage) await new Promise(resolve => setTimeout(resolve, 250));
}
assert.ok(mailpitMessage && mailpitMessage.ID, "Mailpit must capture the company invitation email");
const messageResponse = await fetch(mailpitApi + "/message/" + encodeURIComponent(mailpitMessage.ID));
assert.equal(messageResponse.status, 200);
const emailMessage = await messageResponse.json();
const tokenMatch = (String(emailMessage.Text || "") + " " + String(emailMessage.HTML || ""))
  .match(/[?&]invite=([a-f0-9]{64})/);
assert.ok(tokenMatch, "Invitation email must contain a 256-bit one-time token link");
const invitationToken = tokenMatch[1];

const wrongEmailAcceptance = await fetch(api + "/v1/functions/accept-company-invitation", {
  method: "POST",
  headers: { Authorization: "Bearer " + newUserToken, "Content-Type": "application/json" },
  body: JSON.stringify({ token: invitationToken })
});
assert.equal(wrongEmailAcceptance.status, 403, "A different verified email address must not accept the invitation");

const inviteeToken = await getToken("invite.demo", "InviteDemoOnly!2026");
const inviteeClaims = JSON.parse(Buffer.from(inviteeToken.split(".")[1], "base64url").toString("utf8"));
assert.equal(inviteeClaims.email, inviteeEmail);
assert.equal(inviteeClaims.email_verified, true, "Keycloak must issue a verified email claim for the invitee");
const acceptInvite = await fetch(api + "/v1/functions/accept-company-invitation", {
  method: "POST",
  headers: { Authorization: "Bearer " + inviteeToken, "Content-Type": "application/json" },
  body: JSON.stringify({ token: invitationToken })
});
assert.equal(acceptInvite.status, 200, "Only the verified invited account must accept the invitation");
const acceptance = await acceptInvite.json();
assert.equal(acceptance.ok, true);
assert.equal(acceptance.companyId, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
assert.equal(acceptance.role, "manager");
const inviteeCompanies = await authorizedJson(api + "/v1/companies", inviteeToken);
assert.equal(inviteeCompanies.status, 200);
assert.ok(
  inviteeCompanies.data.companies.some(company => company.name === "AXIVESTRA Lender Demo Company"),
  "A newly invited Keycloak user must see the LENDER workspace after acceptance"
);
const replayInvite = await fetch(api + "/v1/functions/accept-company-invitation", {
  method: "POST",
  headers: { Authorization: "Bearer " + inviteeToken, "Content-Type": "application/json" },
  body: JSON.stringify({ token: invitationToken })
});
assert.equal(replayInvite.status, 404, "An accepted invitation token must be single use");
process.stdout.write("PASS company invitations: existing-account grant, SMTP/Mailpit delivery, verified-email match, acceptance, tenant membership and single-use token.\n");

// Verify the same PostgreSQL RBAC tiers used by AXIVESTRA company workspaces.
const staffInsert = await fetch(
  postgrest + "/company_records?select=company_id,record_key,created_by,updated_by",
  {
    method: "POST",
    headers: {
      Authorization: "Bearer " + customerTokenForInvite,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify({
      company_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      record_type: "property",
      record_key: "SYNTHETIC-STAFF-CREATED",
      payload: { classification: "synthetic", actorRole: "staff" }
    })
  }
);
assert.equal(staffInsert.status, 201, "Staff members may create permitted company records");
const staffInsertRows = await staffInsert.json();
assert.equal(staffInsertRows[0].record_key, "SYNTHETIC-STAFF-CREATED");
assert.equal(staffInsertRows[0].created_by, "22222222-2222-4222-8222-222222222222");
assert.equal(staffInsertRows[0].updated_by, "22222222-2222-4222-8222-222222222222");

const staffSoftDelete = await fetch(
  postgrest + "/company_records?company_id=eq.aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&record_key=eq.SYNTHETIC-STAFF-CREATED",
  {
    method: "PATCH",
    headers: {
      Authorization: "Bearer " + customerTokenForInvite,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify({ deleted_at: new Date().toISOString() })
  }
);
assert.ok(!staffSoftDelete.ok, "Staff must not soft-delete company records; manager/owner/admin is required");

const downgradeMember = await fetch(
  postgrest + "/company_memberships?company_id=eq.aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&user_id=eq.22222222-2222-4222-8222-222222222222",
  {
    method: "PATCH",
    headers: {
      Authorization: "Bearer " + lenderTokenForInvite,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify({ role: "read_only" })
  }
);
assert.ok(downgradeMember.ok, "Company owner may downgrade an existing staff member to read-only");

const readOnlyInsert = await fetch(
  postgrest + "/company_records",
  {
    method: "POST",
    headers: {
      Authorization: "Bearer " + customerTokenForInvite,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify({
      company_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      record_type: "property",
      record_key: "SYNTHETIC-READONLY-ATTACK",
      payload: { classification: "synthetic", shouldBeDenied: true }
    })
  }
);
assert.ok(!readOnlyInsert.ok, "Read-only members must not create company records");
const readOnlyMembership = await authorizedJson(
  postgrest + "/company_memberships?select=role&company_id=eq.aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&user_id=eq.22222222-2222-4222-8222-222222222222",
  customerTokenForInvite
);
assert.equal(readOnlyMembership.status, 200);
assert.equal(readOnlyMembership.data[0].role, "read_only");
process.stdout.write("PASS company RBAC: staff insert allowed, staff soft-delete denied, owner role downgrade works, read-only insert denied.\\n");

await assertStorageRoundTrip();
process.stdout.write("PASS unauthenticated API access is rejected.\n");
process.stdout.write("AXIVESTRA open-source backend smoke suite passed.\n");
