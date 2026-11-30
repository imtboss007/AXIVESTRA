# AXIVESTRA AXI-03 — LENDER / Property Loans pilot source approval pack

**Prepared:** 30 November 2026  
**Repository base:** `17e003e1cd862143a4b9bebc5a99b449d014bffd` (AXI-03 work is a child of the current E10/E22 draft work)  
**Pilot:** `LENDER` mode → `property_loans` workspace  
**Status:** PREPARATION ONLY — every source is a candidate; none is registered, approved, attached, enabled, fetched or activated by this change.

## 1. Pilot objective and boundary

Prepare a narrow Indian lender-discovery pilot that can identify organisations worth reviewing for property-backed lending. The pilot must distinguish three different facts:

1. **Institution identity:** the organisation exists and its official name / website is evidenced.
2. **Regulatory status:** the relevant regulator's register shows the institution's status as of a stated date.
3. **Property-loan product evidence:** the institution's own official product material explicitly describes the relevant property-loan product and its eligibility / geography.

A directory or regulatory register proves neither that an institution offers a property loan nor that it currently accepts applications, has available capital, will approve a borrower, or will lend against a particular property. AXIVESTRA must not infer those facts from an institution category or name.

**Out of scope:** borrower/person discovery, personal contact harvesting, credit scoring, lender approval recommendations, loan applications, outreach, scraping behind login/CAPTCHA/paywall, bypassing access controls, paid feeds, API credentials, production data writes, and automatic activation.

## 2. Candidate source register — all pending

The following are candidates for owner/legal review. URLs are discovery references, not permission to crawl or reuse data. The exact approved terms URL, permitted method, paths, fields and refresh policy must be entered before approval.

| Candidate ID | Official source | Proposed use in this pilot | Current status |
|---|---|---|---|
| `rbi-bank-links` | [RBI — Websites of Banks in India](https://rbi.org.in/scripts/banklinks.aspx) | Institution discovery and official website pointer only. The page includes multiple bank classes; do not treat every listed entity as a property-loan lender. Payment banks are excluded from lender candidates; other categories require eligibility and product verification. | PENDING — rights / automated-access review |
| `rbi-nbfc-register` | [RBI — Registered NBFCs and ARCs](https://www.rbi.org.in/Scripts/BS_NBFCList.aspx) | Verify NBFC registration status and dated source observation. Exclude ARCs from the property-loan lender candidate set. Check the separate cancelled-CoR material before treating a record as currently registered; linked files are not in scope until separately reviewed and allow-listed. | PENDING — rights / linked-file review |
| `nhb-hfc-register` | [NHB — List of HFCs in India](https://www.nhb.org.in/supervision/list-of-hfcs-in-india/) | Supplementary housing-finance institution evidence only. Not proof of general loan-against-property products. The page identifies an HFC list as of 31 March 2026; freshness must be checked before any use. | PENDING — freshness / terms review |
| `mca-company-master` (optional identity cross-check) | [MCA — Company Master Details](https://www.mcacdm.nic.in/company-master-details) | Legal-entity identity cross-check only, not lender registration or lending-product evidence. Manual-only until access method, terms and reuse rights are reviewed. | PENDING — separate access / terms review |

### Important source interpretation

- RBI's NBFC register search result showed a register dated **30 September 2026** and links to current and cancelled-CoR lists. Record the exact file URL, date and rights separately if those files are ever proposed for use. Do not follow a linked file merely because it appears on the landing page.
- RBI's bank directory is a directory, not a product catalogue. It includes institution classes that should not automatically be treated as property-loan providers.
- NHB's HFC page lists HFC information as of **31 March 2026**. Treat this as dated supplementary evidence and re-check current status with current regulator material before use.
- A product page on a bank/NBFC/HFC website is a **separate source record for that institution**. Do not automatically crawl all paths on the institution's domain. Add only the exact product URL/path, terms and fields after a separate review.

## 3. Terms and rights review findings

These are preliminary observations, not legal approval.

| Source family | Terms / policy reference | Preliminary reading | Required decision before approval |
|---|---|---|---|
| RBI | [RBI Disclaimer and Website Policies](https://rbi.org.in/scripts/Disclaimer.aspx) | RBI's website policy describes accurate reproduction with acknowledgement, reserves access restrictions, and distinguishes third-party material. The page does not by itself establish blanket permission for automated crawling, bulk extraction, commercial database use or redistribution. | Obtain legal/admin sign-off on the exact proposed automated access and storage/use; request written permission if required. Review third-party linked content separately. |
| NHB | [NHB Terms & Conditions](https://www.nhb.org.in/en/terms-conditions/) | The terms describe a limited, non-exclusive, non-transferable and revocable licence to access/use the website and content. They do not, by themselves, establish a blanket right to automated bulk extraction or commercial redistribution. | Legal/admin must confirm whether the proposed narrow access and internal use are permitted; otherwise use manual review only or do not register. |
| MCA | [MCA Company Master Details](https://www.mcacdm.nic.in/company-master-details) | Portal entry point only; dataset classification, access method, fees and reuse terms have not been established in this pack. | Keep pending until the exact access method and all four rights decisions are reviewed. If only manual use is permitted, register it as a `manual_research` source rather than approving the public-page starter; it will remain ineligible for automated fetching. |

**Default:** If the terms / data-rights position is unclear, keep the source pending and do not fetch. Public availability is not the same as permission for automated collection or redistribution.

## 4. Proposed field allow-lists

These are deliberately narrow proposed fields. They are not approved extraction permissions.

### RBI bank directory — institution discovery

- `institution_name`
- `institution_type`
- `official_website_url`

Do not add phone numbers, email addresses, named staff, personal contact details, or inferred loan products.

### RBI NBFC / ARC register — regulatory observation

- `institution_name`
- `registration_status`
- `source_as_of_date`
- Optional after review: `regulatory_category` only if the exact source file/page exposes it and the field is approved.

Keep ARC records distinguishable and exclude them from property-loan provider candidates. A cancelled-CoR record must not be represented as currently registered.

### NHB HFC register — supplementary housing-finance observation

- `institution_name`
- `registered_office_address` (business registered-office address only)
- `certificate_status`
- `source_as_of_date`

Do not infer current product availability or permission to accept public deposits from a generic HFC list. Preserve the exact source wording and date.

### Institution-specific official product pages — future, separate approval

Only after a specific institution and exact page are identified and reviewed, consider fields such as:

- `product_name`
- `product_category`
- `loan_purpose`
- `property_collateral_type`
- `geography_eligibility`
- `published_loan_amount_range`
- `published_ltv`
- `published_tenure`
- `published_interest_rate`
- `published_fees`
- `product_url`
- `source_as_of_date`

Only store terms actually published by the institution, with provenance and an observation date. Do not calculate or infer a rate, LTV, eligibility, sanction likelihood or current availability from missing information. Treat product pages as informational evidence, not an offer or recommendation.

## 5. Approval workflow and fail-closed state machine

Use the existing `discovery-control` source registration/review path and existing source registry / profile / profile-source concepts. Do not introduce a parallel source database.

| Gate | Required action | Allowed state / effect |
|---|---|---|
| G0 — Candidate | Add candidate to this review pack with canonical URL and proposed purpose. | Documentation only; no network fetch. |
| G1 — Rights review | Record four separate decisions from current terms and evidence: automated access (`allowed`, `manual_only`, `not_allowed`, `not_established`); internal use; commercial use; and redistribution (each `allowed`, `restricted`, `not_allowed`, `not_established`). Also record terms URL, licence reference, exact path scope, linked-content restrictions, attribution, retention, legal rationale, reviewer and time. | Unknown, restricted or prohibited rights do not pass approval. Do not infer permission from public availability. |
| G2 — Draft registration | Admin registers the exact source through the authenticated control-plane API with exact hostname/path, source type, purpose, fields, schema, jurisdiction, limits and retention. | Source status remains `pending`; terms/license fields cannot be placeholders at approval time. |
| G3 — Owner/admin approval | Reviewer verifies the evidence from G1/G2, narrows paths/fields if needed, enters legal-use rationale and attribution, explicitly confirms all four rights decisions, and records reviewer identity/time. | An automated source can be approved only when automated access, internal use, commercial use and redistribution are all explicitly `allowed`. A `manual_research` source must be `manual_only` for automation and still have the required internal/commercial/redistribution rights. Unknown, restricted or prohibited rights remain unapproved. Approval does not activate the provider. |
| G4 — Profile attachment | Attach only an approved, rights-eligible source to the exact `LENDER / property_loans` profile and only for its approved purpose. The default profile purpose is exactly `lender institution discovery`; any override must be explicitly included in each source's approved purpose allow-list. | Prepare the profile disabled. The application requires a matching approved non-manual source to be attached before the owner/admin can separately enable the Property Loans profile. Quick search must not create or enable it automatically. |
| G5 — Disposable acceptance | Use synthetic company fixtures to verify exact path/purpose/field enforcement, source-as-of/freshness, provenance, duplicates/conflicts, quotas, pause/revoke and failure labels. | Test environment only; no real external source call unless a separate test permission is recorded. |
| G6 — Pilot activation | Obtain separate explicit owner approval for a bounded live pilot: named company, source IDs, purpose, exact paths, field allow-list, request/page limits, date window, retention, spend ceiling (if any), rollback and monitoring owner. | Only then may an authorised operator enable the profile/source and dispatch a bounded fetch. |

### Hard invariants

- New source records start as `pending`; all four rights fields start `not_established`. Do not fill terms/licence or rights with invented values.
- Automated-source approval requires `automation_access=allowed`, `internal_use=allowed`, `commercial_use=allowed` and `redistribution=allowed`. A manual-research source must use `automation_access=manual_only`; it can never be used for automated fetch or execution.
- Pending, paused, rejected, legacy-approved-without-rights, or otherwise unreviewed sources must not be fetchable or attachable to an enabled profile.
- An `approved` source is not automatically active. Source approval, profile attachment and pilot activation are separate decisions.
- No wildcard domains, wildcard paths, arbitrary redirects, linked-file expansion or unreviewed subdomains.
- No source-wide crawl of a lender website. Each institution product page is a separate review.
- No automatic retry loop that evades source rate limits; enforce configured request/page quotas.
- Every observation must retain source ID, exact URL, captured time, source-as-of date where available, content hash, field-level provenance and review state.
- Conflicting or stale observations remain visible for human review; never silently overwrite canonical organisation facts.
- Pause/revocation must stop future fetch eligibility and queued dispatch for that source/profile.
- No personal contact enrichment, outreach, credit decisioning or approval/rejection action.

## 6. Owner/admin source approval record — fill only after review

Create one record per source. Blank means **not reviewed**; do not interpret blank as consent.

| Field | Required value |
|---|---|
| Source ID | One exact candidate ID above |
| Source owner / responsible department | To be supplied |
| Canonical URL | Exact official URL |
| Terms URL | Exact current terms/policy URL |
| Source type | `permitted_public_page` only if reviewed as such; otherwise correct supported type |
| Automated access | `allowed` / `manual_only` / `not_allowed` / `not_established`, with terms evidence |
| Internal use | `allowed` / `restricted` / `not_allowed` / `not_established`, with conditions |
| Commercial use | `allowed` / `restricted` / `not_allowed` / `not_established`, with conditions |
| Redistribution | `allowed` / `restricted` / `not_allowed` / `not_established`, with conditions |
| Exact allowed paths / linked files | Enumerated; no wildcard |
| Approved purpose | LENDER institution discovery / verification, or a narrower approved purpose |
| Approved fields and field schema | Exact allow-list only |
| Jurisdiction | IN |
| Freshness / source-as-of | Source's stated date and review interval |
| Rate and page limits | Reviewer-approved numeric bounds |
| Retention | Approved number of days and deletion rationale |
| Attribution | Exact display instruction |
| Legal-use rationale | Written by reviewer; no generic placeholder |
| Reviewer | Authenticated owner/admin identity |
| Decision / reviewed at | Pending / Approved / Paused / Rejected + timestamp |
| Evidence attachments | Copy/reference to terms and approval evidence |
| Profile | `LENDER / property_loans`, disabled until activation approval |
| Activation approval | Separate named approver and bounded activation receipt |

## 7. Test and acceptance checklist

Before any real pilot:

- [ ] Each source has an individual terms and data-rights decision.
- [ ] Exact canonical URL, hostname and paths match the registered source.
- [ ] All linked PDFs/downloads are excluded unless individually reviewed and registered.
- [ ] RBI bank categories are filtered; payment banks are not presented as property-loan lenders.
- [ ] RBI NBFC and ARC records remain distinct; cancelled-CoR records are excluded from active lender candidates.
- [ ] NHB HFC records carry their source-as-of date and a freshness warning; no unsupported current-status inference.
- [ ] Product claims require institution-specific official product-page evidence.
- [ ] Pending / paused / rejected and legacy-approved-without-rights source fetch and attachment attempts fail closed.
- [ ] Automated source approval is blocked unless all four rights decisions are explicitly allowed; manual research is manual-only and cannot start automated execution.
- [ ] Out-of-scope path, purpose, field, company and profile requests fail closed.
- [ ] The Property Loans profile defaults to the exact purpose `lender institution discovery`; each attached source must explicitly allow that exact purpose.
- [ ] The Property Loans profile is created disabled; it cannot be enabled until a matching approved non-manual source is attached, and quick search cannot auto-enable it.
- [ ] Profile enablement is a separate owner/admin action after the bounded pilot activation receipt is approved.
- [ ] No personal-contact fields can pass the source allow-list.
- [ ] Provenance, source date, capture time, content hash, conflicts and stale/failure status are retained.
- [ ] Pause/revoke blocks new dispatch and queued work.
- [ ] Company isolation and reviewer authorization are tested with disposable fixtures.
- [ ] Owner approves the exact bounded live pilot separately from source approval.

## 8. Current execution decision

For this AXI-03 preparation change:

- Do **not** insert rows into live `discovery_source_registry`.
- Do **not** create or enable a live `discovery_profiles` row.
- Do **not** create `discovery_profile_sources` attachments.
- Do **not** alter `DISCOVERY_SEARXNG_ENABLED`, provider credentials, Vault, Render, worker queues or quotas.
- Do **not** fetch any of the candidate sources from AXIVESTRA.
- Do **not** apply a migration or change hosted Supabase.
- Keep the three pilot candidates and optional MCA cross-check in the documentation review state only.

The prior AXIVESTRA checkpoint reported zero live source/profile/link/candidate rows; that prior report is not a fresh live database check. This change does not re-query or mutate the hosted control plane.

## 9. Research references checked on 30 November 2026

- [RBI — Bank Links](https://rbi.org.in/scripts/banklinks.aspx)
- [RBI — Registered NBFCs and ARCs](https://www.rbi.org.in/Scripts/BS_NBFCList.aspx) — search result showed the register dated 30 September 2026.
- [RBI — Disclaimer and Website Policies](https://rbi.org.in/scripts/Disclaimer.aspx)
- [RBI — NBFC FAQs, updated 11 November 2026](https://www.rbi.org.in/Commonman/English/Scripts/FAQs.aspx?Id=1167)
- [RBI — HFC Directions, updated 1 October 2026](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12939)
- [NHB — HFC List](https://www.nhb.org.in/supervision/list-of-hfcs-in-india/) — page lists HFCs as of 31 March 2026.
- [NHB — Terms & Conditions](https://www.nhb.org.in/en/terms-conditions/)

**No source is approved by this research.** The references establish candidate relevance and identify review documents; they do not substitute for the owner's legal/data-rights decision.
