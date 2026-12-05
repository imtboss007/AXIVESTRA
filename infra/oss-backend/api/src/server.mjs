import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { createRemoteJWKSet } from "jose";
import pg from "pg";
import { createHash, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequireAuth } from "./auth.mjs";
import { withAuthenticatedRls } from "./db.mjs";
import { createInvitationMailer } from "./invitations.mjs";

const { Pool } = pg;

export function createApp({ pool, requireAuth, invitationMailer = null }) {
  const app = new Hono();
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",").map(value => value.trim()).filter(Boolean);
  app.use("*", cors({
    origin: origin => allowedOrigins.includes(origin) ? origin : "",
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type", "Accept", "Prefer", "Range", "X-Request-Id"],
    exposeHeaders: ["Content-Range", "Preference-Applied"],
    maxAge: 600
  }));

  app.get("/healthz", async context => {
    try {
      await pool.query("SELECT 1");
      return context.json({ ok: true, database: "connected" });
    } catch {
      return context.json({ ok: false, database: "unavailable" }, 503);
    }
  });

  app.use("/v1/*", requireAuth);

  app.get("/v1/session", context => {
    const identity = context.get("identity");
    return context.json({
      userId: identity.sub,
      email: typeof identity.email === "string" ? identity.email : null,
      issuer: identity.iss,
      audience: identity.aud,
      databaseRole: identity.role
    });
  });

  app.get("/v1/companies", async context => {
    try {
      const identity = context.get("identity");
      const companies = await withAuthenticatedRls(pool, identity, async client => {
        const result = await client.query(
          "SELECT c.id, c.name, m.role " +
          "FROM public.company_memberships AS m " +
          "JOIN public.companies AS c ON c.id = m.company_id " +
          "WHERE m.user_id = auth.uid() ORDER BY c.name"
        );
        return result.rows;
      });
      return context.json({ companies });
    } catch {
      return context.json({ error: "Could not load the authenticated company workspace." }, 500);
    }
  });

  app.post("/v1/functions/invite-company-member", async context => {
    const rawBody = await context.req.text();
    if (rawBody.length > 32_000) return context.json({ error: "Invitation request is too large." }, 413);
    let body;
    try { body = JSON.parse(rawBody || "{}"); }
    catch { return context.json({ error: "Invitation request must be valid JSON." }, 400); }

    const companyId = typeof body.companyId === "string" ? body.companyId.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = typeof body.role === "string" ? body.role : "staff";
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!uuidPattern.test(companyId)) return context.json({ error: "A valid company ID is required." }, 400);
    if (!emailPattern.test(email) || email.length > 254) return context.json({ error: "Enter a valid email address." }, 400);
    if (!["admin", "manager", "staff", "read_only"].includes(role)) {
      return context.json({ error: "Choose Admin, Manager, Staff or Read-only. Owner access cannot be granted by invitation." }, 400);
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken, "utf8").digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    try {
      const identity = context.get("identity");
      const result = await withAuthenticatedRls(pool, identity, async client => {
        const query = await client.query(
          "SELECT public.create_company_invitation_or_grant($1::uuid,$2::text,$3::text,$4::text,$5::timestamptz,$6::boolean) AS invitation",
          [companyId, email, role, tokenHash, expiresAt.toISOString(), Boolean(invitationMailer)]
        );
        return query.rows[0]?.invitation || null;
      });
      if (!result || typeof result !== "object") {
        return context.json({ error: "The company invitation operation returned an invalid result." }, 500);
      }
      if (result.status === "granted") {
        return context.json({
          ok: true,
          status: "granted",
          userId: result.userId,
          email: result.email,
          role: result.role,
          companyId: result.companyId,
          message: "Company access granted to the existing AXIVESTRA account " + result.email + "."
        });
      }
      if (result.status !== "pending" || !result.invitationId || !invitationMailer) {
        return context.json({ error: "Invitation delivery is not configured. No invitation was created." }, 503);
      }

      try {
        await invitationMailer.sendInvitation({
          email: result.email,
          companyName: result.companyName,
          role: result.role,
          token: rawToken,
          expiresAt: result.expiresAt
        });
      } catch (deliveryError) {
        await withAuthenticatedRls(pool, identity, async client => {
          await client.query("SELECT public.revoke_company_invitation($1::uuid)", [result.invitationId]);
        }).catch(() => {});
        console.error("Company invitation email delivery failed:", deliveryError instanceof Error ? deliveryError.message.slice(0, 240) : "unknown error");
        return context.json({ error: "The invitation email could not be delivered. The pending invitation was revoked; check SMTP settings and retry." }, 502);
      }
      return context.json({
        ok: true,
        status: "invitation_sent",
        invitationId: result.invitationId,
        companyId: result.companyId,
        email: result.email,
        role: result.role,
        expiresAt: result.expiresAt,
        message: "A one-time company invitation was sent to " + result.email + "."
      }, 202);
    } catch (error) {
      const code = typeof error?.code === "string" ? error.code : "";
      const message = error instanceof Error ? error.message : "";
      if (code === "P0001") return context.json({ error: "Invitations for new email addresses require an explicitly configured SMTP delivery service. Existing registered accounts can still be granted access." }, 503);
      if (code === "P0002") return context.json({ error: message }, 404);
      if (code === "42501") return context.json({ error: "Only this company's owner or admin can invite members." }, 403);
      if (code === "23505") return context.json({ error: message || "This user is already an owner. Owner access cannot be changed by invitations." }, 409);
      if (["22023", "22P02"].includes(code)) return context.json({ error: message || "Invitation details are invalid." }, 400);
      console.error("Company membership invitation failed:", code || "unknown", message.slice(0, 300));
      return context.json({ error: "Could not create the company invitation. Review the AXIVESTRA API logs before retrying." }, 500);
    }
  });

  app.post("/v1/functions/accept-company-invitation", async context => {
    const rawBody = await context.req.text();
    if (rawBody.length > 8_000) return context.json({ error: "Invitation acceptance request is too large." }, 413);
    let body;
    try { body = JSON.parse(rawBody || "{}"); }
    catch { return context.json({ error: "Invitation acceptance request must be valid JSON." }, 400); }
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!/^[a-f0-9]{64}$/.test(token)) {
      return context.json({ error: "The invitation token is invalid." }, 400);
    }
    const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
    try {
      const identity = context.get("identity");
      const result = await withAuthenticatedRls(pool, identity, async client => {
        const query = await client.query(
          "SELECT public.accept_company_invitation($1::text) AS acceptance",
          [tokenHash]
        );
        return query.rows[0]?.acceptance || null;
      });
      if (!result || typeof result !== "object") {
        return context.json({ error: "Invitation acceptance returned an invalid result." }, 500);
      }
      return context.json({
        ok: true,
        companyId: result.companyId,
        companyName: result.companyName,
        role: result.role,
        email: result.email,
        message: "You now have " + String(result.role || "").replaceAll("_", " ") + " access to " + result.companyName + "."
      });
    } catch (error) {
      const code = typeof error?.code === "string" ? error.code : "";
      const message = error instanceof Error ? error.message : "";
      if (code === "P0002") return context.json({ error: message || "This invitation is invalid, expired or already used." }, 404);
      if (code === "42501") return context.json({ error: message || "The verified Keycloak email must match the invitation address." }, 403);
      if (code === "23505") return context.json({ error: message || "This account already has a conflicting company role." }, 409);
      if (["22023", "22P02"].includes(code)) return context.json({ error: message || "Invitation details are invalid." }, 400);
      console.error("Company invitation acceptance failed:", code || "unknown", message.slice(0, 300));
      return context.json({ error: "Could not accept the company invitation. Review the AXIVESTRA API logs before retrying." }, 500);
    }
  });

  app.post("/v1/functions/revoke-company-invitation", async context => {
    const rawBody = await context.req.text();
    if (rawBody.length > 8_000) return context.json({ error: "Invitation revocation request is too large." }, 413);
    let body;
    try { body = JSON.parse(rawBody || "{}"); }
    catch { return context.json({ error: "Invitation revocation request must be valid JSON." }, 400); }
    const invitationId = typeof body.invitationId === "string" ? body.invitationId.trim() : "";
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(invitationId)) return context.json({ error: "A valid invitation ID is required." }, 400);
    try {
      const identity = context.get("identity");
      const revoked = await withAuthenticatedRls(pool, identity, async client => {
        const result = await client.query(
          "SELECT public.revoke_company_invitation($1::uuid) AS revoked",
          [invitationId]
        );
        return result.rows[0]?.revoked === true;
      });
      return context.json({ ok: revoked, revoked });
    } catch (error) {
      const code = typeof error?.code === "string" ? error.code : "";
      if (code === "42501") return context.json({ error: "Only this company's owner or admin can revoke an invitation." }, 403);
      console.error("Company invitation revocation failed:", code || "unknown");
      return context.json({ error: "Could not revoke the company invitation." }, 500);
    }
  });

  app.notFound(context => context.json({ error: "Route not found." }, 404));
  app.onError((_error, context) => context.json({ error: "The AXIVESTRA API request failed." }, 500));
  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const issuer = process.env.OIDC_ISSUER || "http://localhost:8180/realms/axivestra";
  const jwksUrl = process.env.OIDC_JWKS_URL || "http://keycloak:8080/realms/axivestra/protocol/openid-connect/certs";
  const audience = process.env.OIDC_AUDIENCE || "axivestra-api";
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgres://axivestra_api:local-api-password-change-me@db:5432/axivestra",
    max: Number(process.env.DB_POOL_MAX || 10),
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000
  });
  const jwks = createRemoteJWKSet(new URL(jwksUrl));
  const requireAuth = createRequireAuth({ jwks, issuer, audience });
  const invitationMailer = createInvitationMailer(process.env);
  const app = createApp({ pool, requireAuth, invitationMailer });
  const port = Number(process.env.PORT || 3000);

  serve({ fetch: app.fetch, port, hostname: "0.0.0.0" });
  process.stdout.write("AXIVESTRA open-source prototype API listening on " + port + ".\n");

  const shutdown = async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
