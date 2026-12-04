import test from "node:test";
import assert from "node:assert/strict";
import { createInvitationMailer } from "../src/invitations.mjs";

test("invitation mailer stays disabled unless SMTP and a public app URL are configured",()=>{
  assert.equal(createInvitationMailer({}),null);
  assert.equal(createInvitationMailer({SMTP_HOST:"mailpit",SMTP_FROM:"no-reply@example.test"}),null);
});

test("invitation mailer sends a one-time link over the configured SMTP transport",async()=>{
  let transportConfig;
  let sent;
  const mailer=createInvitationMailer({
    SMTP_HOST:"mailpit",SMTP_PORT:"1025",SMTP_SECURE:"false",
    SMTP_FROM:"AXIVESTRA <no-reply@example.test>",
    PUBLIC_APP_URL:"http://localhost:5173"
  },config=>{
    transportConfig=config;
    return {
      verify:async()=>true,
      sendMail:async message=>{sent=message;return {messageId:"test-message"};}
    };
  });
  assert.equal(transportConfig.host,"mailpit");
  assert.equal(transportConfig.port,1025);
  assert.equal(transportConfig.secure,false);
  const result=await mailer.sendInvitation({
    email:"invitee@example.test",
    companyName:"Example <Company>",
    role:"read_only",
    token:"a".repeat(64),
    expiresAt:"2026-12-12T10:00:00.000Z"
  });
  assert.equal(result.messageId,"test-message");
  assert.equal(sent.to,"invitee@example.test");
  assert.ok(sent.text.includes("http://localhost:5173/?invite="+"a".repeat(64)));
  assert.ok(sent.html.includes("Example &lt;Company&gt;"));
  assert.ok(sent.html.includes("read only"));
  assert.ok(!sent.html.includes("<Company>"));
});

test("invitation mailer rejects insecure non-loopback links and incomplete SMTP auth",()=>{
  assert.throws(()=>createInvitationMailer({
    SMTP_HOST:"smtp.example.test",SMTP_FROM:"no-reply@example.test",PUBLIC_APP_URL:"http://app.example.test"
  }),/HTTPS outside loopback/);
  assert.throws(()=>createInvitationMailer({
    SMTP_HOST:"smtp.example.test",SMTP_FROM:"no-reply@example.test",PUBLIC_APP_URL:"https://app.example.test",
    SMTP_USER:"sender"
  }),/must be configured together/);
  assert.throws(()=>createInvitationMailer({
    SMTP_HOST:"smtp.example.test",SMTP_FROM:"no-reply@example.test",PUBLIC_APP_URL:"https://app.example.test",
    SMTP_SECURE:"maybe"
  }),/SMTP_SECURE must be true or false/);
});

test("invitation mailer rejects malformed one-time tokens and header injection",async()=>{
  const mailer=createInvitationMailer({
    SMTP_HOST:"mailpit",SMTP_FROM:"no-reply@example.test",PUBLIC_APP_URL:"http://localhost:5173"
  },()=>({sendMail:async()=>({})}));
  await assert.rejects(mailer.sendInvitation({
    email:"invitee@example.test",companyName:"Example",role:"staff",token:"not-a-token",expiresAt:"2026-12-12"
  }),/token format is invalid/);
  assert.throws(()=>createInvitationMailer({
    SMTP_HOST:"mailpit",SMTP_FROM:"no-reply@example.test\\r\\nBcc:attacker@example.test",PUBLIC_APP_URL:"http://localhost:5173"
  }),/SMTP_FROM is invalid/);
});
