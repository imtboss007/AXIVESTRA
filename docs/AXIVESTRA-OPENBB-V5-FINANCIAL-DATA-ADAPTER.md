# AXIVESTRA — OpenBB ODP V5 financial-data adapter

**Upstream:** [openbq-org/OpenBB](https://github.com/openbq-org/OpenBB)  
**Integration:** `services/discovery-worker/openbb-v5-financial-data-adapter.mjs`, exported through `services/discovery-worker/enrichment-worker.mjs`  
**Licence scope:** OpenBB ODP V5 code/packages — Apache-2.0; V4 and earlier releases — AGPL-3.0-only  
**Status:** Optional transport adapter; disabled by default; no provider or data source activated

## Why V5 only

The supplied AXIVESTRA technology audit contained two different OpenBB licence descriptions. They refer to different release lines. The current OpenBB ODP V5 project repository's root `LICENSE` and `openbb-core` package metadata state Apache-2.0. OpenBB's V5 licensing documentation confirms the V5 package family is Apache-2.0. The older V4 documentation describes the AGPL-3.0-only licensing path. This adapter therefore explicitly accepts only a source record declaring ODP major version 5 and the reviewed `Apache-2.0` software licence reference.

This software licence applies to the OpenBB code, not to the financial datasets or provider APIs connected through it. OpenBB documents those integrations as third-party provider connections. Each provider's data rights, commercial-use permissions, fees, geographic coverage, credential requirements, rate limits, attribution and retention conditions must be reviewed independently.

## Integration decision

AXIVESTRA does not install the full OpenBB Python stack as an application dependency. The existing TypeScript discovery worker uses its native `fetch` boundary and existing `zod` dependency to call a separately operated OpenBB ODP V5 REST service.

The adapter supports only exact, pre-approved V5 route paths and query parameter names. It is a transport bridge, not a universal OpenBB route proxy. The backend operator must configure a dedicated service origin and allow-list it. Remote services must use HTTPS; HTTP is allowed only for loopback development/testing. OpenBB REST is unauthenticated by default; enable its native Basic authentication for direct network access, or put it behind an authenticated reverse proxy. The adapter supports both native Basic authentication and an explicitly injected gateway bearer token, but never both at once. Never expose an unauthenticated ODP API to the network.

## Controls implemented

- Explicit opt-in: `enabled` must be true. The default adapter refuses to make a request.
- No implicit activation: no environment variable lookup, credential persistence, provider registration, worker startup or live request.
- Company scope: the financial source must belong to the same company as the requested operation and have `approved` status.
- Purpose gate: the source must explicitly allow `financial_research`.
- Provider data-rights gate: separate provider terms URL, reviewed flag and non-pending data-rights reference are required.
- Version/licence gate: only OpenBB ODP V5 with an Apache-2.0 software licence reference is accepted; V4 is rejected.
- Service isolation: exact HTTPS (or loopback HTTP) origin must be in the trusted server allow-list; redirects are rejected.
- Route/parameter gate: route must belong to the approved provider namespace and be listed verbatim in the source record; query parameter names must be allow-listed.
- Field minimisation: only explicitly allow-listed scalar response fields are returned. Sensitive contact/identity/credential fields and unexpected keys are dropped.
- Resource limits: bounded request timeout, query parameter count/value size, response bytes and result row count.
- Error hygiene: upstream transport details are suppressed to avoid leaking credentials or provider response data.
- No canonical mutation: the result is labelled `unverified_provider_observation`. The adapter does not write to Supabase, change company profiles, create an investment/loan match, or produce a valuation/NAV.

## Adapter contract

The trusted caller supplies:
- `companyId`;
- a previously approved financial source descriptor containing the provider, exact route/parameter/field allow-lists, OpenBB version/licence reference and separately reviewed provider terms/data rights;
- one exact route and allowed scalar query parameters.

The adapter returns a bounded observation with `companyId`, `sourceId`, `providerId`, `route`, `fetchedAt`, row count and field-filtered rows. The caller remains responsible for binding each observation to the original source evidence, review workflow and retention policy. This module does not itself verify the economics or truth of any market-data value.

## Test coverage

`openbb-v5-financial-data-adapter.test.mjs` covers:
- exposure through the existing E10 enrichment-worker boundary without starting or enabling it;
- disabled-by-default no-call behaviour;
- allow-listed V5 route and query use;
- response field filtering;
- company/source approval checks;
- rejection of unapproved routes and parameters;
- rejection of V4/AGPL and unreviewed data-rights records;
- origin allow-list and HTTPS enforcement;
- native ODP Basic authentication and authenticated gateway bearer mode;
- malformed/oversized response handling;
- upstream error suppression.

The test uses a mocked fetch implementation and synthetic response rows. It does not connect to OpenBB, any financial provider, or a paid data feed. It is included in the discovery worker's `npm test` command.

## Activation gate

Before any real source is enabled, an owner/admin and platform operator must record and approve:
1. the exact OpenBB ODP V5 service deployment, version and trusted origin;
2. the exact downstream provider and endpoint/route;
3. provider terms, data licence and commercial use rights;
4. credentials, fees/credits, quotas, permitted purposes, jurisdictions and retention;
5. exact fields and query parameters, with sensitive fields excluded;
6. provenance, source freshness, human review, and failure/stale-data behaviour.

No provider feed is approved by this code change. No actual OpenBB service URL, API key, provider credential, company data or live source registry record is configured.

## Upstream references

- [OpenBQ ODP V5 repository](https://github.com/openbq-org/OpenBB)
- [OpenBQ ODP V5 licence](https://github.com/openbq-org/OpenBB/blob/develop/LICENSE)
- [OpenBB V5 licensing FAQ](https://docs.openbb.co/odp/python/faqs/license)
- [OpenBB V5 REST API quickstart](https://docs.openbb.co/odp/python/quickstart/rest_api)
- [OpenBB provider documentation](https://docs.openbb.co/odp/python/reference)
- [OpenBB V4 licensing FAQ](https://docs.openbb.co/odp/v4/python/faqs/license)
