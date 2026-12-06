# AXIVESTRA Phase 15 — LP/GP & VC Operations

## Fund and GP register
Each fund operations profile links an existing canonical fund entity to a distinct canonical GP/manager entity. It records target size, currency, vintage year, lifecycle status, first close, investment-period end, fund term end, evidence locator and notes. One operations profile is allowed per fund entity. Saving the profile adds a GP-to-fund `general_partner_of` edge to the existing Relationship Graph as unverified unless that edge already exists.

## LP commitments
Commitments link an existing fund profile to an existing canonical LP identity (investor, person, company or fund), with amount, same-currency code, commitment date, status and subscription/evidence locator. A committed allocation requires evidence. Only one active commitment is allowed per LP/fund pair in this initial register. Saving an already-committed allocation, or promoting a draft after evidence is supplied, adds an LP-to-fund `limited_partner_of` edge to the existing Relationship Graph as unverified.

## Capital calls and receipts
A call is associated with one committed LP allocation and has a unique user-entered reference, call amount, issue date, due date, status and notice locator. An issued call cannot exceed that LP's remaining uncalled commitment. Draft calls can be promoted to issued only after the same validation and evidence requirements pass; cancelled calls remain excluded from issued-call metrics. Receipts are separate append-only payment records with amount/date and mandatory bank/remittance evidence; aggregate receipts cannot exceed the issued call amount. Multiple partial receipts can be recorded.

## LP distributions
Distribution entries link to an LP commitment and record type, amount, date, status and evidence. Draft/approved entries can be marked paid only after the same evidence validation passes. Only records marked paid contribute to the reported distribution total; paid entries require a payment/bank evidence locator. The status is a workflow statement backed by user-supplied evidence, not bank confirmation by the app.

## Fund NAV and return ratios
NAV snapshots require a valuation date, amount, same-currency code, valuation basis and evidence locator. The most recent dated NAV in the fund currency is used. DPI is paid distributions divided by recorded paid-in capital. RVPI is latest NAV divided by paid-in capital. TVPI is (paid distributions + latest NAV) divided by paid-in capital. Ratios are unavailable when paid-in capital or required NAV inputs are absent. These are simple fund-level indicative ratios; no fees, carry, equalisation, recycling, FX, waterfall, realised/unrealised split or LP-specific net returns are calculated.

## Controls and limitations
- Uses the existing Capital Intelligence collection and existing backup/import; no new table, migration or parallel workspace.
- All amounts remain in the fund's declared currency; no FX conversion or cross-currency aggregation.
- Draft, issued, paid and lifecycle statuses are manually entered workflow data, not bank integrations or legal/accounting confirmation.
- No capital-call notices, investor communications, bank transfers, tax forms, financial statements, subscription agreements, signatures, LP portal, fund accounting, administrator integrations or regulatory filings are generated or sent.
- No automatic deployment to portfolio companies; portfolio construction, valuation intelligence and exit analytics remain distinct.
- Existing company membership/RLS remains the authorization boundary; read-only users cannot write. No separate LP-only or investor-specific data-room access model is added.
- Existing records and workflows remain preserved. Evidence locators are references and are not permission-checked.
