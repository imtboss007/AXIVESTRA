# AXIVESTRA Sharing Centre — scope, security and release notes

**Implementation branch:** `fix/axivestra-data-portability-contrast`  
**Pull request:** [#130](https://github.com/imtboss007/AXIVESTRA/pull/130)  
**Status:** code and migration are on the draft PR branch; database migration and Edge Function update have not been deployed.

## What is implemented

A dedicated **Sharing & Access** navigation item now opens a purpose-built team access screen. The old company-member controls are no longer buried inside Settings.

The screen provides:
- Company workspace member roster and each member's company role.
- Owner/admin invitation by email through the existing `invite-company-member` Supabase Edge Function.
- Add/update access for an already registered account using its Supabase Auth UUID.
- Change a non-owner member's role.
- Remove a non-owner member's company access, while preventing self-removal in this screen.
- Pending invitation list for owners/admins.
- Incoming invitation list for the invited account.
- Seven-day expiry, recipient-only acceptance, and owner/admin revocation.
- Explicit separation between a private Personal/local workspace and a shared Company workspace.

## Invitation security lifecycle

1. An owner/admin asks the existing Edge Function to invite an email address.
2. The service role sends the Supabase Auth invitation and creates a `company_invitations` row with company, email, invited user, role, inviter and expiry.
3. **No company membership is granted merely because an email was sent.**
4. The invited user must authenticate and accept the invitation. The security-definer RPC `accept_company_invitation(uuid)` verifies the current user is the invited user, confirms the invitation is still pending and unexpired, changes its state to accepted, and creates the company membership in the same transaction.
5. Only an owner/admin can revoke a pending invitation through `revoke_company_invitation(uuid)`. Direct authenticated INSERT/UPDATE/DELETE access to the invitation table is revoked; authenticated users receive read access only to invitation metadata allowed by RLS.
6. Existing `company_memberships` RLS remains the authority for company membership and role enforcement. The UI is not the security boundary.

New migration:
`supabase/migrations/20261209190000_company_invitations.sql`

The Edge Function source is updated at:
`supabase/functions/invite-company-member/index.ts`

## Sharing boundary — do not overstate current capability

The current AXIVESTRA company workspace is tenant-wide: the existing `company_records` SELECT policy allows every company member to read records in that company. The Sharing Centre therefore manages **company workspace membership and role-based team access**. It does not pretend to implement selective per-record or per-module sharing.

The original document file bytes remain in the separate local/IndexedDB and Windows-PC-linked Document Vault. The new screen does not create external document links or claim that binary documents can be securely shared from Supabase.

Before selective record/document shares can be enabled, a separate security design and migration are required:
- Resource-level grants tied to company, resource type and resource ID.
- Server-enforced RLS or SECURITY DEFINER read/write functions for each protected resource.
- Safe query and sync changes so the client cannot fetch a record it was not granted.
- Private object storage for document bytes, authenticated download URLs and resource-level storage policies.
- Revocation, expiry, audit history, cross-company denial and migration tests.

Do not add front-end-only ACL labels or buttons as a substitute for those controls. Preserve the existing all-company access behaviour until a tested migration deliberately changes it.

## Deployment requirements

This PR does not apply a remote database migration or deploy a Supabase function. Before the new invitation lifecycle can be used:
1. Apply `20261209190000_company_invitations.sql` to the correct Supabase project after the PR is reviewed/merged according to the project's release process.
2. Deploy the updated `invite-company-member` Edge Function.
3. Verify Auth email delivery and the configured redirect URL.
4. Test new invitation, acceptance by the intended user, rejection of a different user, expiry, revocation, role change, removal and cross-company isolation against a non-production project first.

Until the migration exists, the Sharing Centre shows an explicit invitation-tracking warning; email invites are disabled. Existing UUID member management continues to use the pre-existing membership table/RLS.

## Verification included

`scripts/sharing-center.test.mjs` checks the dedicated route, role restrictions, RLS/RPC lifecycle, acceptance-before-membership, client write restrictions and honest scope messaging. It is part of `npm test`.

These are source-contract tests. They do not replace a live Supabase integration test or manual email-link acceptance test. Exact-head GitHub Actions and desktop/mobile browser acceptance are still required before declaring this PR complete.
