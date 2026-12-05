# AXIVESTRA Phase 9 — Investor Matching

Status: additive implementation proposal stacked on Phase 8. It preserves the Phase 4 deterministic investor fit signals and adds a separate advanced matching workspace.

## What is added
- A deterministic, explainable ranking for one selected startup against saved canonical investors/funds.
- A fixed 100-point dimension model: sector 25, stage 20, geography 15, ticket 20, technology 10 and evidence coverage 10.
- Each dimension shows its weight, points, match state and explanation.
- Missing dimensions are omitted from the score denominator, explicitly listed and reflected in a separate data coverage percentage / low-medium-high confidence indicator.
- No foreign-exchange conversion: ticket currency mismatch is a mismatch.
- One-stage-neighbour matches receive partial stage points; no fuzzy company or investor identity resolution is performed.
- Investor-specific add-on matching profiles record technology focus and explicit excluded sectors / restricted geographies without changing canonical investor records.
- Explicit exclusion intersections are hard gates; excluded matches are not shortlistable in the UI.
- Human match decisions (shortlisted, not a fit, revisit, meeting scheduled, passed) save the score, coverage, confidence and factor snapshot at decision time.

## Compatibility
- Reuses canonical entity, startup dossier, technology catalogue and technology-assessment records.
- Adds record kinds investor_match_profile and match_decision to the existing Capital Intelligence collection and JSON import/export format.
- Existing Phase 4 match scoring remains intact and visible as its original overview/discovery feature.
- No new Supabase table, migration, RLS change, sync adapter or external API is needed.

## Safeguards
- read_only company users cannot edit criteria or save/delete decisions.
- All rankings use saved data only. Missing values are never inferred.
- No investor contact, pitch sending, profile enrichment, web scraping, funding prediction or return forecast is triggered.
- Match decisions store an algorithm version and point-in-time factor snapshot; later profile changes do not rewrite the decision record.

## Validation
- Unit tests cover the 100-point weights, normalized score, coverage/confidence, stage handling, ticket currency mismatch, hard exclusions, ranking and record validation.
- Browser test covers canonical investor/startup setup, initial matching, explicit exclusion and decision history.
- Full npm test, TypeScript/Vite build and applicable repository checks are required on the final PR head. Browser and native packaging must be separately confirmed if their branch filters do not trigger.

## Release boundary
Draft stacked PR only. No merge, hosted migration, production data change or deployment is performed.
