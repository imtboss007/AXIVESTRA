# Phase 18 — Events, Alerts & Research Automation

## Implemented in this phase branch
- Deterministic rule validation for alert category, frequency metadata, severity, entity, keyword and HTTPS source-origin allowlists.
- Evidence validation for event date, HTTPS source URL, source name and evidence locator.
- Matching of stored patent, research, funding and portfolio records into alert candidates.
- Future-dated event suppression and stable fingerprint-based duplicate suppression.
- Human-review states: pending review, acknowledged and dismissed.
- Review history retained as ordinary AXIVESTRA workspace records; no schema migration.

## Open-source design references
- [json-logic-js](https://github.com/jwadhams/json-logic-js) — deterministic, serializable rule evaluation concepts; AXIVESTRA retains its own small domain-specific evaluator and does not execute user-supplied code.
- [Temporal](https://github.com/temporalio/temporal) — durable workflow concepts informed the separation of event candidates, persisted history and human review. Temporal is not added as a runtime dependency.
- [Vitest](https://github.com/vitest-dev/vitest) and [Playwright](https://github.com/microsoft/playwright) — test automation references; this phase uses the repository's existing Node test conventions and CI workflow.

## Boundaries
- Evaluation is currently manual/on-demand. Daily/weekly scheduler execution is not active.
- No outbound email, SMS, WhatsApp, push notification or external webhook delivery.
- No scraping, paid API, or automated external patent-provider integration.
- No autonomous investment, legal or portfolio decisions.
- A candidate is only as complete as the stored evidence. Records without source name, HTTPS URL, evidence locator or valid observed date are excluded.
- All candidates are pending human review; the reviewer may acknowledge or dismiss them.

## Verification
Run node scripts/events-alerts-intelligence.test.mjs, full npm test, and npm run build in the Phase 18 GitHub Actions workflow.
