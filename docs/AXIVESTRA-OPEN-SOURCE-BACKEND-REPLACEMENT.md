# AXIVESTRA — open-source backend replacement assessment

**Status:** isolated prototype branch; no production cutover authorized or performed  
**Prototype:** infra/oss-backend/  
**Parent:** current AXIVESTRA search-readiness fixes

## 1. Decision

Prototype a modular PostgreSQL-centred stack:

- PostgreSQL remains the source of truth.
- Keycloak provides OIDC identity and browser/mobile sign-in.
- PostgREST provides table/RPC-style REST access with JWT role switching and PostgreSQL RLS.
- Hono provides the first-party API for workflows currently implemented as Supabase Edge Functions.
- SeaweedFS provides an S3-compatible object-storage target for documents and evidence.

This is a more compatible path than replacing PostgreSQL with a document database or adopting an integrated backend with a different data/API model. It is also more modular than a single all-in-one platform.

## 2. Why not use Appwrite or Nhost as the first replacement

Appwrite is a capable self-hosted application backend, but adopting it as the primary AXIVESTRA backend would introduce a different data model and API contract. Nhost combines PostgreSQL, Hasura GraphQL, authentication, storage and functions; it is a useful option, but would still require a broad migration from Supabase Auth/PostgREST/Edge Function interfaces. Neither is a drop-in replacement for the existing Supabase SDK calls.

The modular choice preserves PostgreSQL and a PostgREST-shaped query interface. Its cost is that identity, API and storage integration have to be operated and secured separately.

## 3. Compatibility findings from the AXIVESTRA code

The current frontend is materially coupled to the Supabase SDK:

| Existing integration | Observed use | Prototype replacement |
|---|---|---|
| Supabase Auth in src/AuthGate.tsx | getSession, onAuthStateChange, password sign-in, sign-up, password reset, user update and sign-out | Keycloak OIDC authorization-code flow with PKCE; self-registration, verified-email invitations and password recovery use the local SMTP/Mailpit relay in the prototype |
| Supabase query client in src/lib/supabase.ts | extensive .from() reads, inserts, upserts and RPC calls across cloud sync and workspaces | PostgREST for compatible table filters/CRUD; explicit repository adapters for SDK-specific behaviour and RPC differences |
| Supabase function calls in application modules | functions.invoke(...), including company invitation and WhatsApp proxy actions | Hono first-party API routes; port each action with the same authorization, validation and audit semantics |
| Discovery Edge Functions | discovery-control and orchestration endpoints use user JWT verification, admin/service-role operations, database RPCs and audit writes | Hono handlers with explicit database roles, RLS context, scoped service operations and preserved fail-closed checks |
| Discovery worker | uses Supabase service client for queue leasing, quota RPCs, evidence writes and job state | keep Crawlee/Playwright worker; replace DB client and RPC calls with a narrow worker API or dedicated least-privilege Postgres role |
| Supabase Storage | no direct supabase.storage.from(...) usage was found in the repository search | SeaweedFS S3 is a candidate for future evidence/document storage; do not migrate files until inventory and retention rules are known |

The app also has local-first storage and sync logic. That should remain intact during the backend transition.

## 4. Identity and tenant isolation model

The prototype uses Keycloak's UUID subject as the AXIVESTRA user ID. The local demo realm imports two synthetic users whose IDs also exist in the local auth.users compatibility table.

The access token includes:

- iss: exact Keycloak realm issuer
- aud: axivestra-api
- sub: UUID identity
- role: static authenticated database role

The role claim selects only the PostgreSQL execution role. It does not grant a company role. Company owner/admin/manager/staff permissions continue to come from company membership rows and RLS checks.

Both PostgREST and the Hono API establish the same transaction/session claims consumed by auth.uid(). Hono uses BEGIN, SET LOCAL ROLE authenticated and set_config('request.jwt.claims', ..., true); the role/claims are transaction-local so a pooled connection cannot retain one user's context for the next request.

No browser-supplied company_id is accepted as proof of membership.

## 5. Prototype test boundaries

The Compose stack uses local-only Docker volumes and synthetic data:

- one synthetic LENDER user/company
- one synthetic CUSTOMER user/company
- one synthetic probe record per company
- no company source registry rows or real prospects
- no production endpoint or hosted database credentials

The smoke suite obtains demo tokens, checks the API and PostgREST responses, attempts cross-tenant reads and expects empty results, then performs and removes a synthetic S3 object.

The bootstrap schema is deliberately small. Passing its test does not prove the complete AXIVESTRA schema has been migrated.

## 6. Migration sequence before any cutover

1. **Inventory and contract capture.** Enumerate every .from(), .rpc(), Auth method and functions.invoke() call, including services and Electron/mobile code. Capture request/response/error semantics.
2. **Identity mapping.** Design Keycloak subject-to-existing-user mapping, password reset, email verification, MFA, invitation, account disablement, token revocation and audit requirements. Do not migrate password hashes without a reviewed, supported procedure.
3. **Database compatibility.** Port Supabase-specific schemas, functions, extensions, triggers, roles, RLS policies and foreign keys to a vanilla PostgreSQL bootstrap. Preserve the existing UUIDs and membership model. Verify every table's RLS with at least two tenants and each role.
4. **Query adapter.** Introduce a single AXIVESTRA data/auth client adapter. Map supported .from() operations to PostgREST and document differences in filters, errors, upserts, pagination, realtime and RPC.
5. **Function API.** Port Edge Function actions into versioned Hono routes. Preserve validation, admin boundaries, audit events, rate limits, idempotency and fail-closed behaviour. Do not expose service credentials to browser/mobile clients.
6. **Worker migration.** Replace the worker's direct service-role client with explicit internal endpoints or an isolated database role. Retain queue leases, atomic quota reservations, SSRF/DNS controls, robots handling, source approval and evidence provenance.
7. **Storage adapter.** Add S3-compatible upload/download, tenant-specific object keys, signed URL policy, encryption, retention and audit. Inventory current evidence/file stores before moving anything.
8. **Parallel validation.** Run current Supabase and prototype against separate synthetic fixtures. Compare results, auth decisions, RLS behaviour, queue transitions, evidence hashes and audit events.
9. **Controlled cutover.** Only after user approval: backup, rehearsal, change freeze, migration, rollback verification, DNS/client configuration and security sign-off.

## 7. Explicit non-goals for this prototype

- no deployment, merge, production migration or change to Render/Supabase settings
- no real company data or account import
- no automated source registration or public-search activation
- no deletion of the existing Supabase implementation
- no replacement of the Android/Windows app or local-first sync
- no promise of feature parity until each API/auth/worker contract is ported and tested

## 8. Upstream repositories and versions checked

| Project | Repository | Prototype version | Licence |
|---|---|---:|---|
| PostgREST | https://github.com/PostgREST/postgrest | v16.6 | MIT |
| Keycloak | https://github.com/keycloak/keycloak | 26.8.2 | Apache-2.0 |
| SeaweedFS | https://github.com/seaweedfs/seaweedfs | 4.55 | Apache-2.0 |
| Hono | https://github.com/honojs/hono | 4.13.23 | MIT |

Versions were checked against the upstream GitHub release pages on 2026-11-28. Recheck security advisories and update pins before a production rollout. PostgreSQL remains under its own PostgreSQL Licence.

## 9. Current prototype status

The isolated backend prototype and optional browser-side data/auth adapter are implemented in this branch. The consolidated full-stack acceptance run #31 passed on commit `aea26a8900e729b72ec132b21852d9d5df569e9d`:

[Successful isolated backend workflow run #31](https://github.com/imtboss007/AXIVESTRA/actions/runs/46220160233)

Verified in that disposable run:

- Compose configuration validation and Hono API unit tests passed.
- PostgreSQL 17, Keycloak 26.8.2, PostgREST 16.6, Hono and SeaweedFS started successfully.
- Keycloak issued RS256 tokens containing the AXIVESTRA API audience, authenticated database role, UUID subject and email claim.
- LENDER and CUSTOMER users accessed only their own company records through both Hono and PostgREST.
- Company-record and personal-record contracts were available through PostgREST; personal RLS hid the other user's records.
- Company creation RPC worked for both existing demo users.
- A newly registered synthetic Keycloak user was provisioned on first authenticated use and could create a company.
- The company invitation route rejected an unregistered address and allowed a LENDER owner to grant the already-registered CUSTOMER account staff access to the LENDER company.
- The new company membership appeared for the invited user; access remained membership-based rather than inferred from a client-supplied company ID.
- Staff could create a permitted company record but could not soft-delete it.
- A company owner could downgrade the member to read-only; the read-only member was then denied record creation.
- SeaweedFS S3-compatible bucket/object create-read-delete round trip passed.
- All disposable containers, networks and database/object-store volumes were removed by CI cleanup.

The root AXIVESTRA regression/build workflow also passed on the same consolidated PR head:

[Successful root checks and app build — run #2269](https://github.com/imtboss007/AXIVESTRA/actions/runs/46220164772)

This included npm tests, repository checks, Supabase Edge Function type checks, security/RBAC contracts, cross-workspace relationship tests, and the React/Vite app build.

### Browser adapter implementation

- The app can opt in to Keycloak OIDC Authorization Code + PKCE on standard web browser origins using `VITE_AXIVESTRA_BACKEND_PROVIDER=opensource`.
- The adapter preserves the existing Supabase-shaped `.from()`, `.rpc()`, Auth and `functions.invoke("invite-company-member")` call sites for the implemented company/personal workspace slice.
- The PostgreSQL bootstrap contains the current company/personal sync tables and corresponding RLS/RBAC functions, triggers and constraints.
- First-login identity provisioning derives the user UUID and email from the verified Keycloak JWT; it does not accept those fields from an untrusted request body.
- The existing Supabase provider remains the default. If the open-source flag is set in an unsupported native/desktop environment, the app falls back to its configured Supabase client rather than partially initializing Keycloak.
- The app's Keycloak mode explicitly disables the WhatsApp Cloud path because the current Cloudflare worker still validates Supabase-issued tokens.

### Native OIDC implementation and remaining gates

The native authentication foundation is now present on the prototype branch:

- Android/Capacitor uses the system browser with Authorization Code + PKCE S256 and an exact `axivestra://auth/callback` deep link.
- State, nonce and PKCE verifier are persisted as a short-lived pending transaction in the native secure-storage plugin; session/refresh tokens are stored in the plugin-backed Android Keystore/iOS Keychain store. The native factory refuses to run on non-native platforms.
- The callback accepts only the registered scheme, host and path; rejects duplicate/mismatched state, implicit/hybrid tokens and an unexpected issuer; exchanges the one-time code using the PKCE verifier; verifies the ID-token RS256 signature, issuer, audience and nonce; and compares the ID-token subject against the identity returned by the AXIVESTRA API.
- A dedicated public Keycloak client `axivestra-native` is configured for the single redirect URI and PKCE S256. It has no client secret, no implicit flow and no direct-access password grant.
- Native activation remains opt-in through `VITE_AXIVESTRA_BACKEND_PROVIDER=opensource`; Supabase remains the default. If native OSB variables are absent, the existing Supabase configuration is selected.
- The native adapter continues to use the existing company membership/RLS model; the JWT's database role is not treated as a company role.
- Electron now has a separate main-process OIDC service and renderer adapter. It opens the system browser, handles the exact `axivestra://auth/callback` URI through the single-instance launch/second-instance/open-url events, and persists the pending PKCE transaction plus session in Electron `safeStorage`-encrypted files under the existing product user-data directory.
- The Electron auth preload bridge exposes only the required configure/login/session/token/logout operations; every auth IPC call checks that the sender is the trusted main application window. Existing WhatsApp IPC remains separate.
- The Linux `basic_text` safeStorage backend is rejected. On supported platforms, Electron safeStorage uses operating-system key protection (Windows DPAPI and macOS Keychain). No browser localStorage fallback is used for desktop refresh tokens.

**Verification boundary (2026-12-05):** shared PKCE tests, Android callback manifest tests, the web TypeScript/Vite build and the disposable Keycloak/PostgreSQL/PostgREST/Hono/SeaweedFS stack smoke test passed in prototype workflow #52. The root regression suite passed in WhatsApp Hub PR workflow #2456, including the Electron OIDC callback/secure-store/IPC unit tests, Node syntax checks for main/preload/WhatsApp/OIDC services, `npm test`, and `npm run check`. Windows NSIS installer packaging and Android APK packaging both passed in download workflow #594; the newer PR download-build workflow #596 is rebuilding both artifacts on the latest PR head. No physical Android sign-in or packaged Windows browser-return test has yet been completed. Build and unit-test success alone do not prove the external-browser callback, OS secure-store persistence, refresh/logout behavior or actual device deep-link handling on an end-user device.

**Logout limitation:** Electron currently clears the local encrypted session and pending transaction. Server-side Keycloak refresh-token revocation and the RP-initiated browser logout flow remain separate acceptance work; local sign-out must not be represented as remote session revocation.

### Still not ported / cutover gates

This is **not yet a complete replacement** of every Supabase service or every AXIVESTRA module:

1. Existing Supabase accounts and UUIDs have not been imported or linked to Keycloak. The local demo realm uses synthetic identities only.
3. The SQL bootstrap is compatibility coverage for the current company/personal workspace slice, not a replay of every AXIVESTRA Supabase migration or every discovery/orchestration table and RPC.
4. Local email invitations are implemented through the self-hosted API and Mailpit/SMTP adapter. Existing registered accounts can still receive a direct owner/admin membership grant. A new recipient gets a seven-day, single-use pending invitation; Keycloak self-registration and email verification remain recipient-controlled, and acceptance requires an exact verified-email match. The API stores only a SHA-256 token digest, exposes no raw token in its response, and supports owner/admin revocation. SMTP is disabled unless explicitly configured; local Compose routes it to Mailpit. Shared/production SMTP, email deliverability, account recovery, refresh-token revocation, MFA and production rollout still require separate setup and acceptance.
5. Discovery-control/orchestration Edge Function workflows, discovery worker leases/quotas/evidence writes and Supabase service-role operations remain unported.
6. WhatsApp Cloudflare worker/proxy still uses Supabase credentials and is intentionally unavailable when the Keycloak web provider is selected.
7. SeaweedFS is tested via an isolated S3 round trip but is not yet connected to AXIVESTRA document/evidence screens. Retention, signed URLs, malware scanning, encryption policies, backup and restore need separate acceptance tests.
8. Realtime/subscription parity, account disablement/revocation propagation, production secrets/rotation, MFA policy, monitoring, HA, backup/restore and a rehearsed rollback remain outstanding.

No hosted Supabase or Render settings were changed; no real company, personal, lender, customer, financial or evidence records were migrated; no merge or deployment was performed. PR #97 remains draft until the remaining module adapters, native flows and migration/security review are completed.

## 10. Consolidation note — 2026-11-29

The canonical implementation is the existing `infra/oss-backend/` stack and its matching workflow `.github/workflows/axivestra-open-source-backend-prototype.yml`. Keep this as the single backend prototype; do not maintain a second duplicate Compose/auth architecture. The separate experimental duplicate directory was removed from this branch. The existing validated code path remains unchanged, and PR #97 remains draft for review only.

The last full integration result is run #11: https://github.com/imtboss007/AXIVESTRA/actions/runs/46147539159 . Re-run the canonical workflow after this documentation-only consolidation so the current PR head also has a fresh result.
