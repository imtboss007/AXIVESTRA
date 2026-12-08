# AXIVESTRA Phase 14 — Document Intelligence & Data Room Register

## Included
- A linked document register for an existing canonical startup or company.
- Document category, sensitivity label, status, version label/number, document date, expiry, owner, notes and evidence locator.
- Append-only version lineage: each new version is a separate record linked to its predecessor; earlier versions are retained.
- Manual diligence request checklist with category, priority, requested/due dates, owner, linked document and status.
- Evidence-gated review and verification; owner/admin review actions append a separate review record.
- Completeness, missing-evidence and overdue-request summaries.
- Unit and desktop/mobile browser acceptance coverage.
- Document and request records are included in the existing Capital Intelligence collection and JSON backup/import allowlist.

## Security boundary (important)
This phase adds document intelligence metadata and workflow. It does **not** implement a secure file data room:
- No file bytes are uploaded, copied, moved, encrypted or shared by this module.
- The existing Windows-PC document vault is a separate legacy Documents workspace. It uses a paired-device token and local PC storage; this Phase 14 module does not read or modify that vault.
- Capital Intelligence records use the existing company-scoped record sync and membership/RLS boundary. No per-document ACL, investor-specific access grant, expiring share link, document watermark, download restriction or document-level audit enforcement is introduced.
- Sensitivity is a classification label for humans, not a technical access control.
- Evidence locators are references only. A URL is not treated as safe, private, owned or permission-checked.
- A "verified" status records an in-app owner/admin workflow decision against a supplied locator; it is not legal, accounting, authenticity or security assurance.
- No automated OCR, document parsing, AI extraction, malware scanning or signature verification is claimed.

## Explicitly deferred
A production secure data room requires server-side storage, a private bucket/container, authenticated and scoped file delivery, per-document permissions, encrypted transport and storage, server-enforced access logging, retention/deletion controls, malware scanning, signed short-lived access links and security testing. The repository's current architecture does not establish all of these controls, so this phase does not pretend they exist.

## Preservation
- Existing records and screens remain intact.
- Uses the existing Capital Intelligence collection and import/export path; no parallel table or migration.
- No broad scraping, paid APIs, automatic external requests, invitations, investor outreach, file uploads or external sharing.
- Existing read-only role cannot write. Only owner/admin can mark documents verified/issue or waive document requests.
