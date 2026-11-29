# AXIVESTRA E22 — Vercel AI SDK provider adapter

**Upstream:** [vercel/ai](https://github.com/vercel/ai)  
**Packages:** `ai@7.0.183`, `@ai-sdk/openai@4.0.125` (Apache-2.0); `zod@4.6.7` (MIT)  
**Integration:** `services/discovery-worker/ai-matching-vercel-adapter.mjs`

## Why this adapter

AXIVESTRA already has E22's model-agnostic advisory request/response contract, data minimisation, provenance binding, strict response validation, human-review ledger and disabled-by-default provider boundary. The Vercel AI SDK is added as one concrete TypeScript provider bridge rather than introducing another agent runtime or changing the AG-UI protocol.

## What it does

- Creates an OpenAI model through the official Vercel AI SDK provider.
- Requires a server-side API key and explicit model ID from the trusted caller; it never reads environment variables or stores credentials.
- Defaults to disabled. Only an adapter created with `enabled: true` can make a model call.
- Sends only E22's already-minimised seven-criterion business facts, approved workspace criteria, E11 baseline and metadata-only provenance.
- Uses schema-constrained structured output with a fixed system instruction, zero temperature, no retries and a bounded timeout.
- Rejects unapproved input fields and oversized requests before provider execution.
- Suppresses provider error details so keys, headers and provider response bodies are not exposed in logs or the review workspace.
- Returns to the existing E22 validator; evidence citations, score bounds, human-review requirement and no-mutation permissions remain enforced by E22.

## Deliberately not included

- No default API key, model ID, provider activation, environment toggle, queue registration or worker startup.
- No model call in CI; tests inject a local fake generator and use synthetic company facts.
- No raw evidence text, URLs, contact information or personal attributes are sent.
- No AI approval, rejection, canonical entity update, lead promotion, credit decision or outreach.
- No AG-UI gateway or production agent is claimed by this adapter.

## Activation gate

A platform operator must review the provider contract, data-processing terms, jurisdiction, retention and cost; a company owner/admin must separately approve the source and purpose. Only then may a trusted server construct the adapter with a server-managed credential and explicit `enabled: true`. The current E20 adapter registry/dispatch controls remain independent and are not enabled by adding this package.

Before activation, run the synthetic contract suite and a company-authorised, adjudicated E22 evaluation set. A passing evaluation remains advisory and does not bypass owner/admin review.


## AI quality gate

The E22 worker suite now includes [Promptfoo offline evaluation](./AXIVESTRA-E22-PROMPTFOO-EVALUATION.md). It validates synthetic structured outputs only; it does not invoke this provider adapter or claim live-model accuracy.
