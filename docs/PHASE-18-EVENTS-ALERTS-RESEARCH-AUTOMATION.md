# Phase 18 — Events, Alerts & Research Automation

## Task 1: Alert engine foundation
Additive-only, no modifications to existing AXIVESTRA screens or application state. The pure alert engine supports monitoring categories, rule validation, entity filters, keywords, source-origin allowlists, evidence URL and locator requirements, future-date suppression, deterministic deduplication and review-state alert candidates.

## Safety and provenance
All alert candidates are pending human review. No scheduled scans, push/email delivery, external data ingestion or autonomous portfolio actions are implemented by this foundation. HTTPS evidence and source name/locator are required. Persisted history is an input provided by the caller; no database migrations or cross-user state are introduced.

## Remaining Phase 18 work
Implement user-facing rule management, persistence with tenant-scoped access control, scheduler with explicit consent, rate-limited permitted-source change detection, retry/backoff, notification preferences and delivery, acknowledgement and audit history, opt-out and retention controls. Integration with Phase 17 and Phase 16 requires regression and security verification.

## Test
`node scripts/events-alerts-intelligence.test.mjs`
