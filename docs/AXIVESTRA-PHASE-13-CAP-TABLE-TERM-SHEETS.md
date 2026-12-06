# AXIVESTRA Phase 13 — Cap Table & Term-Sheet Tools

## Cap-table snapshots
Each snapshot is linked to an existing canonical startup/company, an as-of date and one ISO currency. Shareholding records capture holder name and optional canonical entity identity, holder type, security class, share count, issue date, optional per-share issue price, active/cancelled state and evidence locator. Share counts must be positive whole numbers. Active common, preferred, option grants, option-pool reserves and warrants are included in the fully diluted denominator. Cancelled holdings are excluded. Holder ownership is calculated from the recorded snapshot only, grouping by canonical holder ID where supplied and otherwise by the entered holder name.

## Priced-equity scenario
A simple, persisted scenario computes price per share, new shares, post-money valuation and post-financing ownership from an existing cap table. The scenario currency must match the snapshot currency. There is no FX conversion, automatic pool refresh, SAFE/note conversion, fee model, preference waterfall, or bespoke adjustment. The scenario does not issue shares or alter an existing cap-table snapshot.

## Term-sheet register
Structured, manually entered records cover instrument type, round stage, investment, pre-money valuation, valuation cap, discount, interest, maturity, liquidation preference, participation, anti-dilution, ESOP pool, founder vesting, cliff, expiry, status, evidence and notes. SAFE and convertible-note drafts require a valuation cap or discount; priced-equity drafts require a pre-money valuation. Revisions are append-only records: a new revision points to its predecessor, while earlier drafts remain preserved. The status field is a workflow label only; even an "accepted" label is not evidence of execution or legal enforceability.

## Preservation, security and limitations
- Additive record kinds in the existing Capital Intelligence collection and existing JSON backup/import.
- No new database/table, migration, scraping, paid API, automatic outreach, external upload, document sharing, security issuance, register filing, shareholder notification, signature, or legal agreement generation.
- No term or shareholding is treated as independently verified merely because it is entered or reviewed in the app.
- Cap tables and scenarios depend on accurate user-entered data and may omit instruments or contractual adjustments. Obtain appropriate legal, tax and financial review before relying on them.
- Existing features and records remain intact; read-only workspace mode cannot write.
