import { createServer } from "node:http";
import { Pool } from "pg";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";

const env = name => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("Missing required environment variable: " + name);
  return value;
};

const port = Number(process.env.PORT || 8787);
const issuer = env("KEYCLOAK_ISSUER");
const clientId = env("KEYCLOAK_CLIENT_ID");
const jwks = createRemoteJWKSet(new URL(env("KEYCLOAK_JWKS_URL")));
const postgrestUrl = env("POSTGREST_URL").replace(/\/$/, "");
const signingSecret = new TextEncoder().encode(env("PGRST_JWT_SECRET"));
if (signingSecret.length < 32) throw new Error("PGRST_JWT_SECRET must contain at least 32 bytes.");

const pool = new Pool({ connectionString: env("PG_DIRECT_URL"), max: 5 });
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
const app = new Hono();

app.use("*", cors({
  origin: origin => allowedOrigins.includes(origin) ? origin : "",
  allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Authorization", "Content-Type", "Prefer", "Accept", "Range", "X-Request-Id"],
  exposeHeaders: ["Content-Range", "Preference-Applied"],
  maxAge: 600
}));

app.get("/healthz", async c => {
  try {
    await pool.query("select 1");
    const response = await fetch(postgrestUrl + "/", { signal: AbortSignal.timeout(2500) });
    return c.json({ ok: response.ok, service: "axivestra-open-source-auth-gateway", database: "ready", postgrest: response.ok ? "ready" : "unavailable" }, response.ok ? 200 : 503);
  } catch {
    return c.json({ ok: false, service: "axivestra-open-source-auth-gateway", database: "unavailable" }, 503);
  }
});

app.all("/api/*", async c => {
  const authorization = c.req.header("authorization") || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) return c.json({ error: "Bearer access token required." }, 401);

  let claims;
  try {
    const result = await jwtVerify(match[1], jwks, { issuer, algorithms: ["RS256"] });
    claims = result.payload;
  } catch {
    return c.json({ error: "The Keycloak access token is invalid, expired, or issued by another realm." }, 401);
  }
  if (claims.azp !== clientId && !(Array.isArray(claims.aud) && claims.aud.includes(clientId))) {
    return c.json({ error: "The access token was not issued for the AXIVESTRA client." }, 401);
  }
  // Keycloak's subject is the UUID user ID in the imported local realm. Production
  // rollout must keep an explicit subject-to-app-user mapping instead of assuming UUIDs.
  const userId = typeof claims.sub === "string" ? claims.sub : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return c.json({ error: "This realm must issue UUID subjects for AXIVESTRA users." }, 401);
  }

  try {
    const email = typeof claims.email === "string" ? claims.email.slice(0, 320) : null;
    const displayName = typeof claims.name === "string" ? claims.name.slice(0, 160) : null;
    const identity = await pool.query(
      `INSERT INTO private.app_users (id, keycloak_subject, email, display_name, last_seen_at)
       VALUES ($1::uuid, $2, $3, $4, now())
       ON CONFLICT (id) DO UPDATE
         SET email = EXCLUDED.email, display_name = EXCLUDED.display_name, last_seen_at = now()
       WHERE private.app_users.keycloak_subject = EXCLUDED.keycloak_subject
       RETURNING id`,
      [userId, userId, email, displayName]
    );
    if (identity.rowCount !== 1) {
      return c.json({ error: "The identity subject is already linked to another AXIVESTRA account." }, 409);
    }

    const tokenExpiry = Number(claims.exp || Math.floor(Date.now() / 1000) + 60);
    const dbExpiry = Math.min(tokenExpiry, Math.floor(Date.now() / 1000) + 60);
    const dbToken = await new SignJWT({ role: "authenticated" })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(userId)
      .setIssuer("axivestra-open-source-auth-gateway")
      .setAudience("postgrest")
      .setExpirationTime(dbExpiry)
      .sign(signingSecret);

    const upstreamPath = new URL(c.req.url).pathname.replace(/^\/api/, "") || "/";
    const upstream = new URL(upstreamPath + new URL(c.req.url).search, postgrestUrl);
    const headers = new Headers(c.req.raw.headers);
    headers.delete("host");
    headers.delete("authorization");
    headers.set("authorization", "Bearer " + dbToken);
    let body;
    if (!["GET", "HEAD"].includes(c.req.method)) {
      const bytes = await c.req.arrayBuffer();
      if (bytes.byteLength > 5_000_000) return c.json({ error: "Request body exceeds the 5 MB prototype limit." }, 413);
      body = bytes;
    }
    const response = await fetch(upstream, {
      method: c.req.method,
      headers,
      body,
      redirect: "error",
      signal: AbortSignal.timeout(15_000)
    });
    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch (error) {
    // Do not return connection strings, SQL or token details to the client.
    console.error("Authenticated API request failed:", error?.message || "unknown error");
    return c.json({ error: "The AXIVESTRA data service could not complete this request." }, 503);
  }
});

app.notFound(c => c.json({ error: "Route not found." }, 404));

createServer(app.fetch).listen(port, "0.0.0.0", () => {
  console.log("AXIVESTRA local auth gateway listening on " + port);
});

process.on("SIGTERM", async () => {
  await pool.end();
  process.exit(0);
});
