# AXIVESTRA Open-Source Intelligence Tooling

## Scope

This workstream retains communication, documents, commerce, scheduling, discovery, research, analysis, qualification, internal automation and marketing.

Communication, document workflows and commerce are all explicitly in scope. The existing AXIVESTRA WhatsApp Hub and communication workflows remain in scope. Chatwoot is a self-hosted, MIT-licensed candidate for a unified communication inbox. Documenso is an optional document/e-signature candidate. Medusa is an optional commerce engine. Invoice Ninja is an optional invoicing service, subject to its Elastic License 2.0 restrictions. Cal.diy is an optional scheduling candidate.

These are roadmap inclusions, not approval to deploy or activate the projects.

This scope decision does not delete existing AXIVESTRA workspaces or existing records.

## Selected repositories

| Repository | Licence screening | Intended boundary | Default state |
|---|---|---|---|
| documenso/documenso | AGPL-3.0 | Optional document and e-signature service; AGPL review required | Disabled |
| medusajs/medusa | MIT core; separately licensed enterprise components | Optional separate commerce service | Disabled |
| invoiceninja/invoiceninja | Elastic License 2.0 | Optional invoicing service; hosted-service restrictions require review | Disabled |
| calcom/cal.diy | MIT | Optional scheduling candidate; production readiness to be verified | Disabled |
| chatwoot/chatwoot | MIT | Self-hosted communication inbox adapter; consent, opt-out and audit controls required | Disabled |
| eracle/OpenOutreach | Apache-2.0 | Isolated lead discovery/qualification adapter only | Disabled |
| Lissy93/web-check | MIT | User-authorised domain technical inspection | Disabled |
| karust/openserp | MIT | Self-hosted public-search adapter; results remain unverified candidates | Disabled |
| apify/crawlee | Apache-2.0 | Existing bounded fetch-worker implementation only | Disabled by source policy |
| n8n-io/n8n | Sustainable Use License | Optional internal operations only; not bundled as a customer feature | Excluded from core |
| harry0703/MoneyPrinterTurbo | MIT | Separate optional marketing studio, not part of AXIVESTRA core runtime | Disabled |

Licence screening is not a substitute for legal review of dependencies, trademarks, data rights, service terms or the intended deployment model. Re-check repository licences and notices at the exact commit before distribution.

## Integration constraints

### Documents / Documenso
- Document workflows are retained as an optional AXIVESTRA capability.
- Evaluate Documenso for document preparation, approval and e-signature workflows.
- Review AGPL-3.0 obligations, storage/security boundaries, audit trails, identity binding and signing-provider costs before deployment.
- Do not treat a generated or signed document as legally valid without the required jurisdiction-specific process and verification.

### Commerce / Medusa
- Commerce and marketplace workflows are retained as optional AXIVESTRA capabilities.
- Evaluate Medusa's MIT-licensed core as a separate service; do not assume enterprise components are MIT-licensed.
- Keep customer, order, inventory, payment and refund records behind explicit access controls and audit.
- Payment gateways and other paid providers require separate cost/security approval.

### Invoicing / Invoice Ninja
- Optional invoicing and billing workflow candidate.
- Elastic License 2.0 restrictions require legal review before any hosted or embedded use.
- Do not make it a second financial system of record without an approved reconciliation design.

### Scheduling / Cal.diy
- Optional scheduling capability for appointments and customer bookings.
- Verify maintenance, production-readiness, authentication and calendar-provider dependencies before adoption.

### Communication / Chatwoot
- Communication remains a first-class AXIVESTRA capability; do not remove the existing WhatsApp Hub or communication records/workflows.
- Evaluate Chatwoot as a self-hosted communication inbox, not as a replacement for the AXIVESTRA system of record.
- Preserve channel permissions, recipient identity, consent, opt-out/suppression, delivery status, message audit and user-level send approval.
- Do not send messages merely because an automation or lead-discovery event occurred. Require an explicit recipient, an opt-out check and user confirmation for outbound sends.
- Keep WhatsApp provider credentials server-side and preserve the existing WhatsApp Hub's feature flags and approval gates.

### OpenOutreach
- Use the discovery and qualification capability only.
- Do not call its paid/credit-based provider functions without a separately approved provider and cost review.
- Outbound email, mailbox access, address purchase and automatic sending are disabled.
- Do not treat a discovered person or organisation as verified without AXIVESTRA evidence and verification stages.
- Do not import OpenOutreach's application database as a second AXIVESTRA system of record.

### Web-Check
- Accept only a domain explicitly submitted by an authenticated, authorised user.
- Restrict to non-intrusive public technical inspection.
- No broad scanning, exploit checks, credential testing, stealth, bypass, or crawling beyond the approved domain and exact inspection scope.
- Keep results as technical observations, not financial, legal, title or credit conclusions.

### OpenSERP
- Run self-hosted, with no paid search API dependency in the selected configuration.
- Results are candidate URLs/snippets only, not verified facts.
- Search never grants permission to fetch a result. Fetch remains subject to AXIVESTRA source registration, exact host/path, purpose, rights, quota, audit and approval controls.

### Crawlee
- Use only inside the existing AXIVESTRA discovery worker.
- Preserve HTTPS, DNS/IP protections, exact source path allow-lists, robots policy where applicable, quotas, request budgets, evidence capture, audit and stop controls.
- Do not enable browser automation, proxy rotation, stealth or challenge bypass.

### n8n and MoneyPrinterTurbo
- n8n is not embedded as a customer-facing AXIVESTRA workflow engine; its Sustainable Use License requires a separate deployment/use review.
- MoneyPrinterTurbo remains a separate optional marketing tool. Paid model, media and voice providers must remain disabled unless separately selected and cost-approved.

## Approval sequence

1. Repository and dependency licence review at pinned commit.
2. Architecture/security review and isolated adapter design.
3. Owner approval for the integration.
4. Separate source rights and data-use approval for each external source.
5. Separate provider/cost approval for any provider that can incur charges.
6. Disabled-by-default configuration and negative tests.
7. Disposable test environment and security acceptance.
8. Bounded pilot with explicit expiry, request limits, audit and rollback.
9. Production enablement only after explicit owner approval.

## Implemented in this branch

- Added a central shortlist/permission registry covering communication, documents, commerce, scheduling, discovery, inspection, search, crawling, internal automation and marketing candidates.
- Added strict disabled-by-default checks.
- Added guard contracts for owner approval, source rights, provider cost and authorised-domain scope.
- Added tests to the normal and discovery test commands.
- No third-party application has been cloned into the AXIVESTRA runtime.
- No source has been registered, approved, fetched or activated by this change.
- No production configuration, hosted database or deployment has been changed.

## Next engineering steps

1. Run the registry contract tests and full discovery governance workflow.
2. Evaluate Chatwoot compatibility with the existing AXIVESTRA WhatsApp Hub and communication records before any integration.
3. Evaluate Documenso and Medusa separately, including licence and data-boundary review.
4. Build an isolated OpenOutreach adapter that can call discovery/qualification only, with sending and paid provider actions unreachable.
5. Build a read-only Web-Check adapter limited to explicitly authorised domains.
6. Add OpenSERP behind the existing search gateway after compatibility and deployment review.
7. Re-run Windows, Android, browser and security acceptance.
