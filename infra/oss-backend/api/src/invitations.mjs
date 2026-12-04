import nodemailer from "nodemailer";

function required(value, name, max=512) {
  if (typeof value !== "string" || !value.trim() || value.length > max || /[\\r\\n]/.test(value)) {
    throw new Error(name + " is invalid.");
  }
  return value.trim();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[character]);
}

function parseBoolean(value, fallback=false) {
  if (value === undefined || value === null || value === "") return fallback;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error("SMTP_SECURE must be true or false.");
}

function validatePublicAppUrl(value) {
  const url = new URL(required(value, "PUBLIC_APP_URL", 2048));
  const loopback = ["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
    throw new Error("PUBLIC_APP_URL must use HTTPS outside loopback development.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("PUBLIC_APP_URL must not contain credentials, query or fragment.");
  }
  return url;
}

export function createInvitationMailer(env=process.env, transportFactory=nodemailer.createTransport) {
  const host = typeof env.SMTP_HOST === "string" ? env.SMTP_HOST.trim() : "";
  const from = typeof env.SMTP_FROM === "string" ? env.SMTP_FROM.trim() : "";
  const appUrlValue = typeof env.PUBLIC_APP_URL === "string" ? env.PUBLIC_APP_URL.trim() : "";
  if (!host || !from || !appUrlValue) return null;

  required(host,"SMTP_HOST",255);
  required(from,"SMTP_FROM",320);
  const port = Number(env.SMTP_PORT || 1025);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("SMTP_PORT must be between 1 and 65535.");
  const secure = parseBoolean(env.SMTP_SECURE,false);
  const username = typeof env.SMTP_USER === "string" ? env.SMTP_USER : "";
  const password = typeof env.SMTP_PASSWORD === "string" ? env.SMTP_PASSWORD : "";
  if (Boolean(username) !== Boolean(password)) throw new Error("SMTP_USER and SMTP_PASSWORD must be configured together.");
  const appUrl = validatePublicAppUrl(appUrlValue);
  const transport = transportFactory({
    host,port,secure,
    ...(username ? {auth:{user:username,pass:password}} : {}),
    connectionTimeout:10000,
    greetingTimeout:10000,
    socketTimeout:20000,
    tls:{rejectUnauthorized:true}
  });

  return Object.freeze({
    async verify() {
      await transport.verify();
      return true;
    },
    async sendInvitation({email,companyName,role,token,expiresAt}) {
      const recipient = required(email,"Invitation email",254);
      const company = required(companyName,"Company name",160);
      const invitationRole = required(role,"Invitation role",32);
      const rawToken = required(token,"Invitation token",128);
      if (!/^[a-f0-9]{64}$/.test(rawToken)) throw new Error("Invitation token format is invalid.");
      const expires = new Date(expiresAt);
      if (!Number.isFinite(expires.getTime())) throw new Error("Invitation expiry is invalid.");
      const link = new URL("/",appUrl);
      link.searchParams.set("invite",rawToken);
      const safeCompany = escapeHtml(company);
      const safeRole = escapeHtml(invitationRole.replaceAll("_"," "));
      const safeLink = escapeHtml(link.href);
      const expiresText = expires.toISOString();
      return await transport.sendMail({
        from,
        to:recipient,
        subject:"You're invited to join " + company,
        text:[
          "You have been invited to join " + company + " on AXIVESTRA.",
          "Access level: " + invitationRole.replaceAll("_"," "),
          "",
          "Accept the invitation: " + link.href,
          "",
          "This one-time invitation expires at " + expiresText + ".",
          "If you were not expecting this invitation, ignore this email."
        ].join("\\n"),
        html:"<!doctype html><html><body><h1>AXIVESTRA company invitation</h1><p>You have been invited to join <strong>"+safeCompany+"</strong>.</p><p>Access level: <strong>"+safeRole+"</strong></p><p><a href=\\""+safeLink+"\\">Accept invitation</a></p><p>This one-time link expires at "+escapeHtml(expiresText)+".</p><p>If you were not expecting this invitation, you can ignore this email.</p></body></html>"
      });
    }
  });
}
