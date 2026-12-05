# AXIVESTRA open-source backend prototype

This directory contains an isolated local proof-of-architecture, not a production deployment.

It tests an open-source alternative to the hosted Supabase backend and demonstrates company-level row isolation with two synthetic tenants. It does not connect to, export from, migrate, or modify the hosted AXIVESTRA project.

## Selected stack

| Responsibility | Component | Pinned prototype version | Upstream licence |
|---|---|---:|---|
| Relational database | PostgreSQL | 17 Alpine series | PostgreSQL Licence |
| Identity and OIDC | Keycloak | 26.8.2 | Apache-2.0 |
| REST and database role switching | PostgREST | 16.6 | MIT |
| Application/function API | Hono + Node.js | Hono 4.13.23 | MIT |
| Object storage | SeaweedFS | 4.55 | Apache-2.0 |

PostgREST verifies Keycloak-signed RS256 access tokens using the realm public JWK set. A fixed role=authenticated claim selects the PostgreSQL authenticated role; company access is still decided by PostgreSQL RLS policies, not by a client-supplied company ID.

Hono validates the same issuer, audience and signing algorithm, then runs database work inside a transaction with transaction-local JWT claims and SET LOCAL ROLE authenticated.

SeaweedFS exposes an S3-compatible endpoint for a future evidence/document adapter. The smoke test writes and reads a synthetic object and removes it afterward.

## Start on a computer with Docker Compose

1. Copy .env.example to .env.
2. Keep the sample values only for a local disposable test. They are not production secrets.
3. Run from this directory:

    docker compose up --build -d
    docker compose exec -T api node smoke.mjs

The smoke suite checks both demo tenants, the Hono API, PostgREST queries, tenant isolation, the first-login path, the existing-account membership grant, the complete verified-email invitation lifecycle through Mailpit, and an S3 put/get/delete round trip.

Stop and delete all prototype database, identity and object-store volumes:

    docker compose down --volumes --remove-orphans

Published ports are bound to loopback only:

- Keycloak: http://localhost:8180
- PostgREST: http://localhost:8300
- Hono API: http://localhost:8380
- SeaweedFS S3: http://localhost:8333
- PostgreSQL: localhost:55432

The demo accounts are lender.demo and customer.demo. Their passwords are synthetic values in the imported local realm. The axivestra-test client enables the password grant only to automate this local smoke test. The browser client uses authorization code + PKCE and has no direct password grant. Do not copy the test client or demo passwords into a shared environment.

## What this prototype proves

- Keycloak can issue an RS256 token with an AXIVESTRA API audience and the PostgREST database-role claim.
- PostgREST accepts the Keycloak JWT and executes queries as the authenticated database role.
- Hono validates a Keycloak token and queries through a separate non-owner PostgreSQL login.
- Both data paths use the same auth.uid() compatibility function and PostgreSQL RLS policy.
- A LENDER demo user cannot read the CUSTOMER demo company's rows, and vice versa.
- The S3-compatible object endpoint can complete a local object round trip.

## Explicit limitations

- The bootstrap SQL creates only a small compatibility fixture (auth.users, companies, company_memberships and oss_backend_probe_records). It does not apply all AXIVESTRA Supabase migrations.
- It does not migrate any production user, password, company, profile, evidence or financial record.
- It does not yet port the full discovery-control action catalogue or the discovery worker's Supabase RPC contracts.
- It does not replace every remaining Supabase-backed service or current production identity configuration; the open-source provider stays opt-in.
- Local user invitations are now supported for synthetic test tenants: owner/admin creates a seven-day one-time invitation, the recipient self-registers or signs in to Keycloak, verifies the same email address, and accepts the invitation in the browser. Company admins do not create Keycloak passwords or receive raw invitation tokens from the API.
- Local Compose uses Mailpit on loopback (web/API 8025, SMTP 1025), so mail is captured locally. To use a real SMTP relay in a separate reviewed deployment, set SMTP_HOST/PORT/SECURE/USER/PASSWORD/FROM and PUBLIC_APP_URL outside Git. No email is sent by this repository workflow to a real recipient.
- Pending invitations store only a SHA-256 token digest, expire after seven days, are single-use, can be revoked by company owners/admins, and require the verified Keycloak email claim to match. If SMTP is not configured, new-address invitations fail before a pending record is inserted; direct access grants to an existing registered account remain available.
- The Keycloak local realm has email verification enabled. It sends verification messages to Mailpit. Existing persistent local Keycloak/PostgreSQL volumes do not automatically re-import updated realm/migration files; follow the safe local update instructions below.
- SeaweedFS is wired as an isolated storage option; existing AXIVESTRA local-first and evidence storage flows are not yet changed.
- Production must use HTTPS, secure secrets, a protected Keycloak admin account, backups, rotation/revocation procedures, least-privilege S3 policies, monitoring and a reviewed migration plan.

## Local invitation/email setup

The local Compose file starts Mailpit and routes both the API invitation mailer and Keycloak verification mail to that service. Open http://localhost:8025 to inspect messages; SMTP is available as `mailpit:1025` inside the Compose network and localhost:1025 on the host. These ports are bound to loopback only.

For a fresh disposable PostgreSQL volume, Compose runs `postgres/migrations/002-company-invitations.sql` after the base bootstrap. If the local PostgreSQL volume was initialized before this migration was added, apply the migration to that disposable local database:

```sh
docker compose exec -T db psql -U postgres -d axivestra < postgres/migrations/002-company-invitations.sql
```

Updated Keycloak realm files are imported when the realm is first created. A previously initialized local Keycloak volume does not silently overwrite an existing realm; enable `verifyEmail` and configure the Mailpit SMTP server in that realm through the Keycloak Admin Console, or recreate only the disposable prototype volumes after confirming they contain no data you need. Do not run `docker compose down --volumes` against a shared or persistent environment.

The invite acceptance page removes the raw one-time token from the URL and keeps it only in the current browser tab until a signed-in account with the same verified email accepts it. The API stores only the token digest. A missing SMTP configuration blocks new-address invitations before any pending invitation record is created.

## Key rotation

The local keycloak-jwks-init service downloads current RS256 public keys when the stack starts. After changing the Keycloak signing key in a persistent environment, refresh the JWK file and restart/reload PostgREST before accepting tokens signed by the new key. A production implementation must automate and test overlapping old/new key rotation; this local one-shot bootstrap is not that production mechanism.

## Useful commands

    docker compose config -q
    docker compose logs --tail=100 keycloak postgrest api seaweedfs
    docker compose exec -T api npm test
    docker compose exec -T api node smoke.mjs
    docker compose down --volumes --remove-orphans


## Optional AXIVESTRA web-app adapter (experimental)

The repository now has an **opt-in browser adapter** that keeps the existing `supabase.auth`, `.from()`, `.rpc()`, and the one app-level `functions.invoke("invite-company-member")` call surface. When selected, it uses:

- `keycloak-js` for Authorization Code + PKCE sign-in, registration, refresh and logout;
- `@supabase/postgrest-js` directly against PostgREST, preserving the existing fluent query/filter/upsert API used by company and personal sync;
- a signed-claim-only `ensure_axivestra_auth_user` RPC to provision a newly authenticated Keycloak subject into the compatibility `auth.users` table;
- the Hono `/v1/functions/invite-company-member` endpoint for company invitations.

### Enable only in a local web browser

Start the Compose stack from this directory as described above. In a separate terminal, create or edit the repository-root `.env.local` file and set:

    VITE_AXIVESTRA_BACKEND_PROVIDER=opensource
    VITE_AXIVESTRA_OSB_KEYCLOAK_URL=http://localhost:8180
    VITE_AXIVESTRA_OSB_KEYCLOAK_REALM=axivestra
    VITE_AXIVESTRA_OSB_KEYCLOAK_CLIENT_ID=axivestra-web
    VITE_AXIVESTRA_OSB_POSTGREST_URL=http://localhost:8300
    VITE_AXIVESTRA_OSB_API_URL=http://localhost:8380

Then run `npm run dev` from the repository root and open http://localhost:5173.

Demo test accounts:

| Account | Username | Password |
|---|---|---|
| LENDER | lender.demo | LenderDemoOnly!2026 |
| CUSTOMER | customer.demo | CustomerDemoOnly!2026 |
| First-login test | new.demo | NewUserDemoOnly!2026 |

These credentials are for the disposable local realm only. Never reuse them outside the test stack.

When `VITE_AXIVESTRA_BACKEND_PROVIDER` is omitted, the existing Supabase implementation remains selected. To return to Supabase in your local web build, remove the provider variable or set it to `supabase`, then restart Vite.

### Adapter boundaries

- This first app adapter is enabled only in a standard HTTP/HTTPS browser. Native Capacitor/Android and Electron `file://` builds deliberately do not select it yet; keep Supabase or local-only mode on those builds until the platform-specific OIDC callback, deep-link and secure token-storage paths are implemented.
- Local Keycloak registration is enabled for prototype testing. Email verification is disabled in the local realm because no SMTP server is configured. Configure SMTP, turn on email verification and reset-password delivery, and test those workflows before any shared deployment.
- Password entry takes place on Keycloak's own page; the AXIVESTRA frontend does not send the password to the Hono/PostgREST APIs. Password recovery is handled in Keycloak's sign-in screen.
- Company/personal record sync and the company creation RPC use the new PostgREST adapter. Existing accounts are not automatically imported from Supabase; preserving account IDs and mapping existing users to Keycloak subjects is a separate migration.
- The current company-member action can grant access to an already registered Keycloak user after that user has signed in at least once. It does **not** send an email invitation or silently create an identity. Unknown email addresses are rejected.
- Discovery-control and orchestration Edge Functions, the discovery worker's queues/leases/quota RPCs, WhatsApp cloud server proxy, full module database catalogue, realtime, and document/evidence upload are not yet ported. Their current Supabase implementation remains in place and must not be assumed to work in open-source mode.

### Acceptance coverage added

The disposable CI stack now also exercises the AXIVESTRA table contracts for `company_records` and `personal_records`, per-company and per-user RLS, a newly authenticated Keycloak user's first-login provisioning, company creation via the existing RPC contract, and owner-authorized membership grants (including refusal of unknown/unregistered emails). These tests use synthetic local identities only.

A successful infrastructure run is still a partial migration milestone, not authorization to cut over hosted users or company data.
