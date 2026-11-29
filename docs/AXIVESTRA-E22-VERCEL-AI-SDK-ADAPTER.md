# AXIVESTRA E22 — Local Ollama provider via Vercel AI SDK

**Upstream runtime:** [ollama/ollama](https://github.com/ollama/ollama) — MIT  \
**SDK bridge:** [vercel/ai](https://github.com/vercel/ai) — existing TypeScript AI SDK packages  \
**Integration:** `services/discovery-worker/ai-matching-vercel-adapter.mjs`

## Why this adapter

AXIVESTRA already has E22's model-agnostic advisory request/response contract, data minimisation, provenance binding, strict response validation, human-review ledger and disabled-by-default provider boundary. The existing Vercel AI SDK bridge is retained, but inference is routed to a local Ollama process rather than a paid OpenAI API endpoint.

## What it does

- Uses the OpenAI-compatible chat endpoint exposed by local Ollama at `http://127.0.0.1:11434/v1`.
- Pins the endpoint to loopback in code; there is no caller-supplied remote base URL and no cloud-provider fallback.
- Uses the fixed `ollama` placeholder expected by the OpenAI-compatible client; Ollama ignores it. No OpenAI API key is accepted, read, stored or required.
- Requires an explicit local model ID and `enabled: true`; the adapter remains disabled by default.
- Sends only E22's already-minimised seven-criterion business facts, approved workspace criteria, E11 baseline and metadata-only provenance.
- Uses schema-constrained structured output with fixed system instructions, zero temperature, no retries and a bounded timeout.
- Rejects unapproved input fields and oversized requests before model execution.
- Suppresses provider error details so prompt fragments or upstream error text are not exposed in logs or the review workspace.
- Returns to the existing E22 validator; evidence citations, score bounds, human-review requirement and no-mutation permissions remain enforced by E22.

## Local setup required before activation

1. Install Ollama on the same machine/container host as the discovery worker.
2. Download a model that has passed a separate model-weight licence and commercial-use review.
3. Start Ollama locally and keep its listener bound to loopback; do not expose an unauthenticated Ollama port to the public network.
4. Have the trusted server-side worker construct `createOllamaE22Adapter({ modelId, enabled: true })` only after the existing platform and company approval gates are complete.

The adapter does not start Ollama, download model weights, select a model, or activate itself. A hosted worker without a local Ollama service will fail closed when invoked. Running a local model avoids per-token OpenAI API billing, but still consumes hardware, electricity, storage and operations capacity; some optional models or model distributions may have separate terms.

## Deliberately not included

- No OpenAI cloud endpoint, OpenAI API key, model subscription or cloud fallback.
- No Ollama service process, model weights, network port exposure or runtime activation in CI.
- No live model call in CI; tests inject a fake generator and use synthetic company facts.
- No raw evidence text, URLs, contact information or personal attributes are sent.
- No AI approval, rejection, canonical entity update, lead promotion, credit decision or outreach.
- No AG-UI gateway or production agent is claimed by this adapter.

## Data and licensing boundary

Ollama's MIT software licence applies to the Ollama software, not automatically to every model weight distributed through model libraries. Review the exact model's licence, usage restrictions, attribution and redistribution terms before commercial use.

This replacement changes **AI inference only**. It does not make the SEBI, RBI, MCA, OpenBB or third-party financial datasets free, unrestricted or commercially reusable. Each data source still needs its own terms, licence, field, purpose, retention and cost approval. No financial data provider is connected by enabling local E22.

## Approval and evaluation gate

A platform operator must review local host security, model licence, model quality, data handling and machine capacity; a company owner/admin must separately approve the source and purpose. Only then may a trusted server construct this adapter with an explicit local model ID and `enabled: true`. The current E20 adapter registry/dispatch controls remain independent and are not enabled by adding this package.

Before activation, run the synthetic contract suite and a company-authorised, adjudicated E22 evaluation set. A passing evaluation remains advisory and does not bypass owner/admin review.

## AI quality gate

The E22 worker suite includes [Promptfoo offline evaluation](./AXIVESTRA-E22-PROMPTFOO-EVALUATION.md). It validates synthetic structured outputs only; it does not invoke Ollama or claim live-model accuracy.
