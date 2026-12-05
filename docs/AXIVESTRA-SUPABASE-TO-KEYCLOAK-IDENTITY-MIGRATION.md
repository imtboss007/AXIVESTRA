# AXIVESTRA — Supabase to Keycloak Identity Migration Runbook

**Status:** Design and disposable-rehearsal plan only. No Supabase user export, Keycloak account import, hosted schema change or cutover has been executed.

## 1. Objective and invariants

Move authentication from Supabase Auth to the self-hosted Keycloak provider without changing an existing AXIVESTRA user's primary UUID or silently changing company ownership and membership.

The following invariants are mandatory:

1. **Preserve existing user IDs.** For every migrated account, the Keycloak JWT `sub` must equal the existing Supabase `auth.users.id`, because AXIVESTRA data rows, audit actors, ownership columns, memberships and RLS policies reference those UUIDs.
2. **Preserve company membership exactly.** Company IDs, user IDs, roles, created/updated actors and audit history must match the frozen source snapshot. Never infer or elevate a role.
3. **Never migrate password hashes.** Supabase password hashes and auth secrets must not be copied into Keycloak, a CSV, migration log, issue, fixture, repository or CI artifact. Users establish new credentials through Keycloak's own sign-up/reset/verified-email process.
4. **No implicit email-based identity linking.** An email match is a reconciliation hint, not proof that two accounts are the same person. Duplicate, changed, unverified or conflicting addresses are a manual-review exception.
5. **Keep the provider opt-in.** Supabase remains the default until separate human approval. A successful local rehearsal is not a production cutover.
6. **Do not move refresh tokens or active sessions.** Existing Supabase sessions are not portable; users authenticate again with Keycloak.
7. **Keep secrets out of Vite/mobile/desktop bundles.** Keycloak admin credentials, service-role tokens, database passwords and SMTP credentials remain in a protected migration runner / secret store only.

## 2. Current prototype facts

The current local prototype has a deliberately minimal compatibility identity table:

`auth.users(id uuid primary key, email text unique not null, created_at timestamptz)`.

The API validates the signed Keycloak access token, uses its UUID `sub` as the AXIVESTRA identity, then sets the complete verified JWT claims within a transaction as the PostgREST-compatible `authenticated` database role. `auth.uid()` resolves the token subject, and the `ensure_axivestra_auth_user()` RPC creates a compatibility row only when the verified Keycloak email claim matches the signed subject. The current company-membership tables reference this UUID.

The local Keycloak realm currently contains only synthetic demo identities. These are test fixtures, not imported Supabase accounts. The prototype schema does not yet represent the entire production AXIVESTRA/Supabase schema or all Supabase Auth behaviours.

## 3. Source snapshot — read-only preflight

Before a rehearsal, a separately authorised operator must take a consistent, encrypted, access-controlled snapshot of the source Supabase system. Do not use this runbook to connect to a live database automatically.

The preflight export should contain only the minimum approved fields:

| Dataset | Minimum fields | Exclusions |
|---|---|---|
| Auth account inventory | Existing UUID, normalised email, email-confirmed status, created/updated timestamps, account-disabled/deleted status if available | Password hash, recovery tokens, access/refresh tokens, MFA seed, session rows, raw credentials |
| Company inventory | Company UUID, stable name/key, ownership references | Personal payloads not needed for identity checks |
| Membership inventory | Company UUID, user UUID, exact role, created/updated actor UUIDs, timestamps | Password/session/security secrets |
| Identity conflicts | Duplicate/alias/changed-email markers and source provenance | Assumptions that two emails represent one person |

The exact source columns and meanings must be introspected from the real Supabase version before any query is authored. Do not assume a column exists or derive verification/disabled status from unrelated metadata. Keep a row count, extraction timestamp, source project identifier and snapshot hash alongside the encrypted snapshot.

## 4. Identity mapping strategy

### Preferred strategy — retain the UUID as Keycloak `sub`

For each eligible existing user, provision a Keycloak user with the exact source `auth.users.id` as the Keycloak subject. Use only a Keycloak-supported import/provisioning method that demonstrably preserves the requested user ID. Do not assume the regular create-user Admin REST endpoint honours a caller-supplied ID; prove the behaviour against the pinned Keycloak version and assert the token `sub` after signing in.

If the supported method cannot preserve a requested UUID, stop the rehearsal and evaluate an explicit identity-translation layer before any data migration. Do not silently accept newly generated subjects: the current `auth.uid()` and existing foreign keys would then point at different users.

### Mapping manifest

Create a protected, deterministic manifest with one row per source user:

- `source_user_id`
- `keycloak_user_id`
- `normalised_email`
- `source_email_verified`
- `target_email_verified`
- `source_status`
- `mapping_status` (`ready`, `manual_review`, `blocked`, `imported`, `verified`)
- `exception_code`
- `source_snapshot_hash`

The mapping file must not contain passwords, hashes, tokens, MFA seeds or raw auth metadata. For the preferred strategy, both UUID fields are required to be byte-for-byte identical. The manifest is encrypted and access-controlled; CI fixtures use synthetic data only.

### Exception handling

Stop and route to a human reviewer for:

- duplicate normalised emails across different Supabase UUIDs;
- missing, malformed or unverified email addresses;
- disabled, deleted, banned, service, test or non-human accounts;
- existing Keycloak subject collision;
- an email already linked to a different UUID;
- ownership or membership records referencing a missing source user;
- unsupported MFA, federation, SSO, provider-linking or account-recovery state;
- any user ID that cannot be preserved by the supported Keycloak import path.

Do not auto-merge duplicate users. Do not create a new Keycloak account with a different UUID and then attach it to legacy records by email.

## 5. Password, email and MFA transition

- Do not export or import Supabase password hashes.
- Provision accounts in a non-active / password-reset-required state using the supported Keycloak realm administration path.
- Require Keycloak email verification before sign-in can grant company access or accept an invitation.
- Deliver reset/verification emails only through an explicitly configured, separately tested SMTP service. Local rehearsal uses Mailpit; real delivery is outside the rehearsal.
- Enrol or re-enrol MFA using a reviewed user communication and recovery process. Existing MFA secrets are not copied.
- Existing sessions are invalidated by the cutover plan; users sign in again through Keycloak.
- Account disablement and deletion must be reconciled before activation. A blocked source account must not become active merely because it was imported.

## 6. Disposable rehearsal phases

| Phase | Action | Acceptance gate |
|---|---|---|
| R0 — Snapshot contract | Generate synthetic source users, duplicate/invalid cases, memberships and audit references | Every fixture has a known expected UUID and role |
| R1 — Source preflight | Validate source counts, unique UUIDs, normalised email conflicts and referenced users | Zero unresolved exceptions in the eligible subset |
| R2 — Keycloak import proof | Import synthetic users using the supported UUID-preserving method | Each signed token `sub` equals the manifest UUID |
| R3 — Email/credential setup | Trigger local Keycloak verification/password setup through Mailpit | No password or token secret appears in logs or artifacts |
| R4 — Compatibility provisioning | Provision the same UUID/email in the target compatibility table | Conflict on different email is rejected; same UUID/email is idempotent |
| R5 — Membership parity | Reconcile company IDs, user IDs and exact roles in a disposable target DB | Counts and sorted row hashes match the approved snapshot |
| R6 — Negative access checks | Test two companies, non-members, read-only and owner/admin boundaries | Cross-company reads/writes denied; no role elevation |
| R7 — Sign-in acceptance | Sign in with representative synthetic accounts on browser, Android and Electron | Correct `sub`, verified email, refresh and logout behaviour |
| R8 — Rollback rehearsal | Restore target disposable DB and Keycloak realm to pre-run snapshots | Source snapshot unchanged; target is cleanly reversible |
| R9 — Human review | Review exceptions, counts, logs, mapping manifest and rollback record | Explicit owner/admin, security and operations sign-off |

## 7. Required reconciliation checks

Before and after import, compare:

- total source users, eligible users, blocked users and manual-review exceptions;
- distinct UUID count and distinct normalised email count;
- all imported Keycloak subjects against the mapping manifest;
- company count, membership count and role distribution;
- owner count per company and the exact owner UUID;
- membership references to absent users/companies;
- every non-null `created_by`, `updated_by`, `actor_user_id` and ownership reference in the approved schema scope;
- synthetic sign-in and verified-email behaviour;
- audit trail for imports, rejections, retries, resets and rollback.

The parity report must list discrepancies explicitly. A matching row count alone is insufficient; compare stable composite keys and sorted hashes for the full approved column set.

## 8. Rollback and cutover gates

**Rollback rehearsal:** preserve immutable source snapshots and keep Supabase Auth available. If any identity, membership or RLS invariant fails, stop the target, remove only the disposable target import, restore the target snapshot, and keep the source as the only active provider. Do not delete or mutate source Supabase users during the rehearsal.

**Production cutover is prohibited** until all of the following are separately approved and verified:

- full-schema and RPC parity beyond the current minimal prototype schema;
- UUID-preserving Keycloak user import on the exact pinned Keycloak version;
- verified account mapping with no unresolved critical conflicts;
- membership/owner/audit parity;
- browser, Android and Electron sign-in, refresh, logout and recovery acceptance;
- email deliverability, MFA, disabled/deleted account handling and support procedures;
- backups, restore, rollback, monitoring, rate limits, key rotation and incident response;
- explicit owner/admin and security approval of the cutover window.

The rehearsal does not authorise changing the production provider variable, DNS, OAuth redirect configuration, hosted databases, company records or real user accounts.

## 9. Current status

- **Verified:** the local API can accept Keycloak UUID subjects, validate signed issuer/audience/RS256 tokens, require the `authenticated` database role, provision an `auth.users` compatibility row from signed claims, and read company membership through RLS.
- **Verified:** disposable invitation lifecycle now requires an email-verified Keycloak claim and preserves the invited UUID.
- **Implemented — synthetic rehearsal pending CI:** a disposable `migration.demo` realm user with fixed legacy UUID `55555555-5555-4555-8555-555555555555` is added to the fresh-import realm fixture. The backend smoke now asserts that the token `sub` and API session preserve that exact UUID and that `ensure_axivestra_auth_user()` is idempotent. This proves only the local realm-import path; it does not migrate real accounts.
- **Not yet implemented:** complete production schema/RPC parity, all Supabase Auth edge behaviours and real account/membership import tooling.
- **Not authorised:** export or migration of real users, password hashes, MFA secrets, live memberships or hosted records; production identity cutover.

**Next executable step:** complete the fresh disposable Keycloak import smoke on the current PR head. If it passes, add explicit negative conflict tests for a mismatched email/subject and then prepare the owner-reviewed real-account snapshot contract. Do not export or migrate live users.
