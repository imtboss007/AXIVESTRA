# AXIVESTRA — isolated open-source backend prototype

This folder adds a **separate, disposable backend pilot** to the existing AXIVESTRA repository. It does not replace the current Supabase provider, change production configuration, migrate company records, merge PR #95/#96, or deploy anything.

## Stack chosen

| Responsibility | Prototype | Upstream repository |
|---|---|---|
| Relational database | PostgreSQL 16 | https://github.com/postgres/postgres |
| REST data API | PostgREST 16.6 | https://github.com/PostgREST/postgrest |
| Authentication / identity | Keycloak 26.8.2 | https://github.com/keycloak/keycloak |
| API auth bridge | Hono + jose | https://github.com/honojs/hono and https://github.com/panva/jose |
| Evidence/object storage | SeaweedFS 4.55 (S3 API) | https://github.com/seaweedfs/seaweedfs |

Repository licence files were checked when selecting the stack: PostgREST is MIT, Keycloak and SeaweedFS are Apache-2.0, and Hono is MIT. PostgreSQL uses the PostgreSQL Licence. This is a repository-level check, not a legal opinion; verify transitive dependency notices and the separate jose/pg package terms before distributing a build.

## Why this design

AXIVESTRA currently depends on Supabase-specific interfaces: @supabase/supabase-js, auth.users, auth.uid(), RPC calls, Edge Function invocation, and Supabase-specific server clients. A package swap would break sign-in, company membership, record sync, discovery governance, invitation handling, and workers.

The pilot preserves the current company/membership/record concepts and introduces a **Keycloak → Hono verification bridge → short-lived PostgREST JWT → PostgreSQL RLS** path. PostgreSQL enforces company membership and row isolation. The private user identity table is not exposed through PostgREST. SeaweedFS is present as an independent S3-compatible object-storage candidate; no app files are sent to it.

## Start locally (synthetic data only)

Requirements: Docker Engine with Compose plugin, Node.js 22+, and free local ports 55432, 3300, 8180, 8787, 8333, 8888, and 9333.

From the repository root:

    cd infra/open-source-backend
    cp .env.example .env
    docker compose up -d --build

After PostgreSQL, Keycloak, PostgREST, and the gateway have started, load the **separate demo-only seed** from this directory:

    docker compose exec -T postgres psql -U postgres -d axivestra < demo/seed.sql

Run the end-to-end acceptance test from repository root:

    node infra/open-source-backend/tests/isolation.test.mjs

Demo-only local logins:

| Workspace | Username | Password |
|---|---|---|
| LENDER | lender.demo | DemoOnly!123 |
| CUSTOMER | customer.demo | DemoOnly!123 |

These accounts and records are synthetic, isolated in a separate Postgres volume/network, and use the reserved .invalid email domain. Never reuse these credentials. Do not change the fixtures to include real customer, lender, contact, financial, evidence, or employee data.

## What the acceptance test checks

- Keycloak issues a token for each disposable user.
- The Hono gateway verifies issuer, algorithm, client identity and expiry, then issues a 60-second PostgREST token.
- PostgREST exposes only the api schema.
- PostgreSQL RLS limits each user to their own company memberships and records.
- LENDER cannot read CUSTOMER records or discovery profiles.
- A cross-company insert is rejected.
- Requests without a bearer token are rejected.
- Discovery profiles and unverified candidate fixtures remain tenant-scoped.

A passing test is a useful foundation, not proof of full application parity, production hardening, or regulatory compliance.

## Important limits / next engineering gates

1. **No app cutover yet.** React/Electron/Capacitor still uses Supabase calls. No frontend or worker provider adapter is enabled.
2. **Schema parity is partial.** The pilot models core companies, memberships, personal/company records, and a minimal discovery-profile/candidate slice. It is not a replay or automatic conversion of every AXIVESTRA Supabase migration or Edge Function.
3. **Identity mapping is prototype-only.** The local Keycloak realm uses UUID subjects so they can map to AXIVESTRA user UUIDs. A production migration needs a durable subject mapping and account-linking/duplicate-resolution plan.
4. **Local secrets are not production secrets.** Replace sample passwords, enforce TLS, rotate JWT signing keys, configure secure CORS, add rate limits, use a least-privilege identity-registration DB role, and store secrets in a secret manager before any shared deployment.
5. **SeaweedFS is not integrated into evidence/document flows.** Bucket policy, private access, signed URLs, retention, malware scanning, backup and restore must be tested before use.
6. **Workers are not cut over.** The discovery worker still uses Supabase service credentials and RPC. Its lease/quota/audit semantics must be ported and tested separately.
7. **No actual data migration.** The only optional seed is synthetic; never point this Compose stack at a hosted Supabase database.

## Stop and remove this disposable stack

    docker compose down -v --remove-orphans

This removes the local Postgres and SeaweedFS named volumes for this Compose project. It does not touch the hosted Supabase project, Render, Cloudflare, the live app, or production data.

## Alternatives not selected in this iteration

- Nhost and Appwrite are viable integrated-backend candidates, but they represent a larger API/data-model migration than keeping PostgreSQL as the system of record with PostgREST.
- TinyFish is not a runtime dependency in the current AXIVESTRA implementation. Existing SearXNG + Crawlee + Playwright discovery components remain in place; this prototype does not add an AI browser agent.
- PocketBase is not selected as the primary backend; the current company/record/RLS model is a better fit for PostgreSQL policies and constraints.
