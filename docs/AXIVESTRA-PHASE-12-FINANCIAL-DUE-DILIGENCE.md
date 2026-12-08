# AXIVESTRA Phase 12 — Financial & Due Diligence Intelligence

## Scope
Phase 12 adds financial snapshot capture and a manual due-diligence register inside the existing Capital Intelligence workspace and collection. It does not create a separate financial database, migrate records, contact third parties, fetch external financial data, submit diligence requests, or distribute documents.

## Financial snapshots
- Link each snapshot to an existing canonical startup or company.
- Keep actual and forecast periods explicitly distinct.
- Require a real calendar period, ISO three-letter currency, and at least one amount.
- Capture revenue, cost of goods sold, operating expenses, EBITDA, net income, cash balance, monthly net burn, debt, assets, liabilities, receivables and payables when known.
- Keep amounts in the snapshot currency. No FX conversion, currency blending, inferred balances, or auto-filled missing facts.
- Derive gross profit and margins only when the required inputs are present. Runway is shown only when positive monthly net burn and cash balance are present. Debt/assets is shown only when total assets are positive.
- Preserve user-entered evidence locators and notes. A saved record is not independently audited or verified.

## Due-diligence register
- Track requests across corporate/legal, financial, tax, cap table, IP, commercial, product/technology, people, regulatory/compliance, contracts and other categories.
- Track requested, received, under review, verified, issue and waived states; priority, owner, due date, evidence locator and notes.
- Verification requires an evidence locator and an authorised workspace reviewer. Waiving requires a recorded reason.
- Overdue and due-today counts are based on the user-entered due dates and local date supplied by the app, not external calendars.

## Preservation and safety
- Record types are additive members of the existing Capital Intelligence collection and are included in the existing JSON backup/import allowlist.
- Existing features, records, identities, data structures, app navigation, and workflows are retained.
- Read-only workspaces cannot create or alter records.
- This is recordkeeping and calculation support, not audit assurance, legal/tax advice, investment advice, valuation advice, or a recommendation to invest.
- No scraping, paid APIs, automatic outreach, external uploads, or document sharing is added.
