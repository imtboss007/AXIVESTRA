# AXIVESTRA Phase 13 — Cap Table & Term-Sheet Tools

## Cap table
Each snapshot is linked to an existing canonical startup/company, an as-of date and one ISO currency. Shareholding records capture holder, holder type, security class, issued or reserved share count, issue date, optional price per share, active/cancelled state and evidence locator. Active common, preferred, option grants, option pool reserves and warrants are included in the fully diluted denominator. Cancelled holdings are excluded. Holder ownership is calculated from the recorded snapshot only.

## Priced-equity scenario
A simple scenario computes price per share, new shares, post-money valuation and post-financing ownership from an existing cap table. The scenario currency must match the snapshot currency. There is no FX conversion, automatic pool refresh, SAFE/note conversion, fee model, preference waterfall, or bespoke adjustment. Scenario results are calculations, not an investment recommendation or legally operative offer.

## Term-sheet register
Structured, manually entered records cover instrument type, round stage, investment, pre-money valuation, valuation cap, discount, interest, maturity, liquidation preference, participation, anti-dilution, ESOP pool, founder vesting, cliff, expiry, status, evidence and notes. Terms are recorded for side-by-side review; the system does not recommend acceptance or infer missing clauses.

## Preservation, security and limitations
- Additive record kinds in the existing Capital Intelligence collection and existing JSON backup/import.
- No new database/table, migration, scraping, paid API, automatic outreach, external upload, or document sharing.
- No security issuance, register filing, shareholder notification, signature, or legal agreement generation.
- Cap tables and scenarios depend on accurate user-entered data and may omit instruments or contractual adjustments. Obtain appropriate legal, tax and financial review before relying on them.
- Existing features and records remain intact; read-only workspace mode cannot write.
