# AXIVESTRA Phase 11 — Fundraising CRM

## Scope

Phase 11 adds a manual fundraising pipeline and relationship-history workspace as a separate tab within the existing Capital Intelligence screen. It links existing canonical startup/company and investor/fund entities; it does not create duplicate identities.

## Pipeline

One pipeline record is allowed per startup/investor pair. Stages are:

- Identified
- Qualified
- Intro requested
- Contacted
- Meeting scheduled
- Due diligence
- Term sheet
- Committed
- Passed
- On hold

Each record supports a priority, optional target ask and ISO currency code, expected close date, manually entered contact name/role, owner, notes and source/evidence locator. Stage changes append an internal activity entry so the history remains visible.

## Activity history and follow-ups

The Activity Log records human-entered email, call, meeting, referral, event, data-room and other interactions. Entries capture direction, date, subject, summary, outcome, next action, follow-up date and optional evidence locator.

The Follow-ups view lists dated next actions, distinguishing overdue, due today and upcoming items. It is a workspace register only; this phase does not send notifications or create calendar events.

## Controls and interpretation

- All CRM records remain in the existing Capital Intelligence collection as fundraising_pipeline and fundraising_activity records.
- Records are linked to existing canonical entities. Duplicate startup/investor pipeline pairs are blocked.
- Currency codes and calendar dates are validated.
- Read-only workspace roles cannot create records or change pipeline stages.
- No email, WhatsApp, SMS, calendar invite, data-room invitation or investor contact is sent automatically.
- A pipeline stage marked Committed is a CRM status only; it is not evidence of cash received. Actual capital movements should be recorded separately in the Capital Ledger.
- No valuation, investment probability or funding outcome is inferred.

## Preservation

No new database table, schema migration, backend service, paid provider or external scraping adapter is introduced. Existing Phase 4–10 record types and screens remain intact. Phase 11 adds only two record kinds to the Capital Intelligence backup/import allowlist.

## Validation

The root regression suite includes scripts/fundraising-crm.test.mjs, covering entity linkage, stage validation, currency/date validation, activity/follow-up validation, duplicate-pair lookup and summary calculations. The desktop/mobile Playwright scenario creates canonical test entities, saves a pipeline, records a manual meeting and follow-up, changes stage and verifies the activity history.
