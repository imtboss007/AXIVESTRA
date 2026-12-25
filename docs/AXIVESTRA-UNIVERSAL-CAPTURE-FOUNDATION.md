# AXIVESTRA Universal Capture — Foundation

## What this change adds
- A Capture Inbox opened from AXIVESTRA's existing universal header, not a separate application.
- Local-first capture of typed or pasted messages, notes and synopsis text.
- Dexie schema v5 with a dedicated `captureItems` table. Existing document and sync tables are retained.
- A shared deterministic classifier that can suggest multiple AXIVESTRA workspace destinations and common synopsis/document types.
- Basic extraction of amounts, land/area expressions, phone numbers and email addresses.
- A visible confidence/review indication. Classification does not verify facts and does not silently create or overwrite business records.

## Current boundary
This is the first working vertical slice only. The current UI accepts typed or pasted text. It does not yet parse PDF/DOCX binaries, perform OCR or speech-to-text, receive Android share intents, read notification previews, connect the Windows WhatsApp companion, match existing entities, or sync capture records between devices. Those integrations must use the same classifier and capture data contract.

## Next implementation steps
1. Integrate the existing document synopsis/OCR engine with `classifyCaptureText`, retaining page references and source provenance.
2. Add Android share-intent handling for shared text, links and files; persist attachments in the existing Document Vault.
3. Add a user-approved Android notification listener with per-app allowlisting. Notifications expose previews only; they are not a full WhatsApp history/media API.
4. Connect the Windows linked-device companion for user-selected message/attachment imports, keeping the unofficial-client limitations explicit.
5. Add entity matching and deduplication against AXIVESTRA's existing property, contact, deal and project collections. Keep ambiguous matches for review.
6. Add company-scoped sync and attachment transfer only after RLS, consent and offline-conflict tests pass.
7. Add automated tests and run Android, Windows, web, browser-acceptance and regression suites before release.

## Data handling
The new inbox is device-local in this foundation. No capture text is uploaded to Supabase or sent to a third-party model by this code. Company association, cross-device sync and raw attachment transfer are intentionally not inferred or enabled.

## Release lineage and test gate

This integration is stacked on the preserved Final 1 publishing line:
- Published source commit: `fa628258c4506a4bd3c754179e2630ee70cb2851`.
- Release publishing branch: `release/axivestra-final1-publish`.
- Capture work is isolated in `feat/axivestra-final1-next-capture`; the published release branch, tag, APK and EXE are not modified.

A browser acceptance test verifies in-app text capture, suggested routing, local Inbox persistence and mobile horizontal-overflow behavior. This does not claim WhatsApp, OCR, voice, entity matching or cloud sync are already connected.
## Connected Capture Inbox integrations

The next-release branch now connects the Inbox to existing Final 1 systems rather than duplicating them:
- Successful WhatsApp ZIP imports create a chat-level capture entry linked to the original ZIP, transcript, structured index and extracted files.
- Extracted text/OCR from WhatsApp attachments is indexed as separate capture entries linked to their vault copies.
- Local document synopses and multi-specialist document reviews are added to the Inbox with the selected source document IDs.
- A user-selected Android Share import is copied into the app's local Document Vault and indexed in the same Inbox. The Android bridge accepts text and shared files up to 250 MB each; it does not read WhatsApp private history or silently monitor notifications.
- Voice note input uses the speech-recognition service available to the browser/device when supported; it may require network access. Typed/pasted capture remains available as fallback.

Capture items are scoped to the active local/company workspace. Captured summaries and OCR previews are limited in size; the original source files remain in the local vault. The Inbox currently retains pointers to local document IDs and does not claim cross-device/cloud synchronization of those new capture records.
