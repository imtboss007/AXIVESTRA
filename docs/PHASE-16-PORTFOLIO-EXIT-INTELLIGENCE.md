# Phase 16 — Portfolio & Exit Intelligence

## Scope delivered
- Canonical investment positions linked to existing fund and portfolio-company entities.
- Instrument classification, tranche references, investment date, amount, currency, ownership percentage and lifecycle validation.
- Follow-on, bridge, conversion, additional purchase and capital-return event records with evidence references.
- Company milestones and dated financial/operating/commercial/product/regulatory metrics.
- Valuation history with explicit valuation basis, review state, currency matching and supporting evidence.
- IPO, M&A, secondary, buyback, redemption and write-off exit records.
- Position and portfolio summaries separated by currency.
- Explainable signals for overdue milestones, stale approved valuations and runway below a fund-supplied threshold.
- Follow-on readiness screening that returns review reasons and never approves or recommends an investment.
- Company-level report output with metric, milestone, valuation, exit and signal histories.

## Data and safety rules
- Existing canonical fund/company entities are referenced by stable IDs; this phase does not create duplicate identities.
- No FX conversion, external valuation, fabricated sample record, forecast, or ungrounded benchmark is generated.
- Only approved valuation records feed marked value.
- Cash proceeds are distinguished from share/non-cash proceeds.
- MOIC is derived only when an approved valuation, recorded ownership and cost inputs are available; missing inputs remain null.
- Monitoring thresholds are supplied explicitly by the user/fund; no universal runway threshold is assumed.
- Follow-on readiness is a screening output only and always requires human investment review.

## Files
- `src/lib/portfolio-intelligence.mjs`
- `src/lib/portfolio-intelligence.d.ts`
- `src/PortfolioExitIntelligence.tsx` (integrated into Capital Intelligence navigation)
- `scripts/portfolio-intelligence.test.mjs`
- `.github/workflows/portfolio-intelligence-p16.yml`

## Verification
Run: `node scripts/portfolio-intelligence.test.mjs`
GitHub Actions runs this focused suite on relevant pull-request and branch changes.
