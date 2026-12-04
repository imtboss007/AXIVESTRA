import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createApp } from "../src/server.mjs";

const caller = {
  sub: "11111111-1111-4111-8111-111111111111",
  role: "authenticated",
  iss: "http://issuer.test/realms/axivestra",
  aud: "axivestra-api",
  email: "owner@example.test",
  email_verified: true
};
const companyId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const invitedUserId = "22222222-2222-4222-8222-222222222222";
const invitationId = "33333333-3333-4333-8333-333333333333";

function buildPool({ grantResult, acceptanceResult, failureBySql } = {}) {
  const calls = [];
  const pool = {
    async connect() {
      return {
        async query(sql, params=[]) {
          calls.push({sql,params});
          if (sql.includes("create_company_invitation_or_grant")) {
            if (failureBySql?.create) throw failureBySql.create;
            return {rows:[{invitation:grantResult || {
              status:"granted",userId:invitedUserId,email:"customer@example.test",
              role:"staff",companyId,companyName:"Example Company"
            }}]};
          }
          if (sql.includes("accept_company_invitation")) {
            if (failureBySql?.accept) throw failureBySql.accept;
            return {rows:[{acceptance:acceptanceResult || {
              companyId,companyName:"Example Company",role:"staff",email:"invitee@example.test"
            }}]};
          }
          if (sql.includes("revoke_company_invitation")) {
            if (failureBySql?.revoke) throw failureBySql.revoke;
            return {rows:[{revoked:true}]};
          }
          return {rows:[]};
        },
        release() { calls.push({sql:"RELEASE",params:[]}); }
      };
    }
  };
  return {pool,calls};
}

function authenticatedApp(pool, invitationMailer=null) {
  const requireAuth=async(context,next)=>{
    context.set("identity",caller);
    await next();
  };
  return createApp({pool,requireAuth,invitationMailer});
}

const post=(app,path,body)=>app.request(path,{
  method:"POST",
  headers:{"content-type":"application/json"},
  body:JSON.stringify(body)
});

test("invitation API validates input before opening a database transaction",async()=>{
  const {pool,calls}=buildPool();
  const response=await post(authenticatedApp(pool),"/v1/functions/invite-company-member",{
    companyId:"not-a-company",email:"invalid",role:"staff"
  });
  assert.equal(response.status,400);
  assert.equal(calls.length,0);
});

test("registered accounts can receive company access without SMTP delivery",async()=>{
  const {pool,calls}=buildPool();
  const response=await post(authenticatedApp(pool),"/v1/functions/invite-company-member",{
    companyId,email:" CUSTOMER@example.test ",role:"staff"
  });
  assert.equal(response.status,200);
  const body=await response.json();
  assert.equal(body.status,"granted");
  assert.equal(body.userId,invitedUserId);
  assert.equal(body.email,"customer@example.test");
  assert.equal(calls.some(call=>call.sql.includes("create_company_invitation_or_grant")),true);
  const grant=calls.find(call=>call.sql.includes("create_company_invitation_or_grant"));
  assert.deepEqual(grant.params.slice(0,3),[companyId,"customer@example.test","staff"]);
  assert.equal(grant.params[5],false);
  assert.ok(calls.some(call=>call.sql==="SET LOCAL ROLE authenticated"));
});

test("new email addresses are not stored as pending invitations when SMTP is disabled",async()=>{
  const {pool,calls}=buildPool({
    failureBySql:{create:Object.assign(new Error("SMTP delivery required"),{code:"P0001"})}
  });
  const response=await post(authenticatedApp(pool),"/v1/functions/invite-company-member",{
    companyId,email:"new@example.test",role:"read_only"
  });
  assert.equal(response.status,503);
  assert.match((await response.json()).error,/require an explicitly configured SMTP/);
  const grant=calls.find(call=>call.sql.includes("create_company_invitation_or_grant"));
  assert.equal(grant.params[5],false);
  assert.ok(!calls.some(call=>call.sql.includes("revoke_company_invitation")));
});

test("new users receive one-time invitation mail while raw tokens are never returned by the API",async()=>{
  let mailed;
  const {pool,calls}=buildPool({
    grantResult:{
      status:"pending",invitationId,companyId,companyName:"Example Company",
      email:"invitee@example.test",role:"read_only",expiresAt:"2026-12-12T10:00:00.000Z"
    }
  });
  const mailer={sendInvitation:async value=>{mailed=value;return {messageId:"mail-1"};}};
  const response=await post(authenticatedApp(pool,mailer),"/v1/functions/invite-company-member",{
    companyId,email:"invitee@example.test",role:"read_only"
  });
  assert.equal(response.status,202);
  const body=await response.json();
  assert.equal(body.status,"invitation_sent");
  assert.equal(body.invitationId,invitationId);
  assert.equal(body.email,"invitee@example.test");
  assert.equal("token" in body,false);
  assert.ok(mailed.token);
  assert.equal(mailed.token.length,64);
  const grant=calls.find(call=>call.sql.includes("create_company_invitation_or_grant"));
  assert.equal(grant.params[5],true);
  assert.equal(grant.params[3],createHash("sha256").update(mailed.token).digest("hex"));
  assert.equal(mailed.role,"read_only");
});

test("failed SMTP delivery revokes the pending invitation",async()=>{
  const {pool,calls}=buildPool({
    grantResult:{status:"pending",invitationId,companyId,companyName:"Example Company",
      email:"invitee@example.test",role:"staff",expiresAt:"2026-12-12T10:00:00.000Z"}
  });
  const mailer={sendInvitation:async()=>{throw new Error("SMTP unavailable");}};
  const response=await post(authenticatedApp(pool,mailer),"/v1/functions/invite-company-member",{
    companyId,email:"invitee@example.test",role:"staff"
  });
  assert.equal(response.status,502);
  assert.match((await response.json()).error,/pending invitation was revoked/);
  const revoke=calls.find(call=>call.sql.includes("revoke_company_invitation"));
  assert.deepEqual(revoke.params,[invitationId]);
});

test("invitation acceptance hashes the one-time token and returns only company membership details",async()=>{
  const {pool,calls}=buildPool();
  const token="b".repeat(64);
  const response=await post(authenticatedApp(pool),"/v1/functions/accept-company-invitation",{token});
  assert.equal(response.status,200);
  const body=await response.json();
  assert.equal(body.ok,true);
  assert.equal(body.companyId,companyId);
  assert.equal(body.role,"staff");
  assert.equal("token" in body,false);
  const accept=calls.find(call=>call.sql.includes("accept_company_invitation"));
  assert.deepEqual(accept.params,[createHash("sha256").update(token).digest("hex")]);
});

test("invitation acceptance rejects malformed tokens before database access",async()=>{
  const {pool,calls}=buildPool();
  const response=await post(authenticatedApp(pool),"/v1/functions/accept-company-invitation",{token:"not-valid"});
  assert.equal(response.status,400);
  assert.equal(calls.length,0);
});

test("acceptance requires verified matching email; revocation is owner/admin scoped in SQL",async()=>{
  const {pool,calls}=buildPool({
    failureBySql:{accept:Object.assign(new Error("Verify this email address with Keycloak"),{code:"42501"})}
  });
  const token="c".repeat(64);
  const response=await post(authenticatedApp(pool),"/v1/functions/accept-company-invitation",{token});
  assert.equal(response.status,403);
  const [accept]=calls.filter(call=>call.sql.includes("accept_company_invitation"));
  assert.deepEqual(accept.params,[createHash("sha256").update(token).digest("hex")]);
});
