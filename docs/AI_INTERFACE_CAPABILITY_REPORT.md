# AXIVESTRA — AI Interface Capability Report

**Baseline:** main commit 4de95e6b5c992734ba3cb8aac95118eae59fb5b5.

## Verified current capability

- The product architecture identifies Intent Canvas as rule/keyword command handling and saved layout/navigation.
- Its maturity is basic rule-based navigation/summary, not a general reasoning engine.
- Current main package manifest does not declare AG-UI, A2UI, CopilotKit, Vercel AI SDK, LangGraph or another LLM orchestration runtime.
- No deployed model gateway, agent orchestration service or production prompt trace system was verified in this recovery.
- Auth, company/role separation, local-first persistence and audit foundations are useful prerequisites, but do not by themselves secure an AI tool call.

## Capability status

| Capability | Status | Required evidence before promotion |
|---|---|---|
| Rule-based intent/navigation | EXISTING FOUNDATION | Keep deterministic and transparent |
| Structured AI-generated UI | NOT IMPLEMENTED | Select one protocol; strict allow-listed schema; no arbitrary HTML/JS |
| Streaming assistant responses | NOT IMPLEMENTED | Authenticated server gateway, cancellation, timeout, usage and error contracts |
| Agent activity/tool visibility | NOT IMPLEMENTED | Run state, tool name, redacted inputs/outputs, audit and failure states |
| Human approval | PRODUCT REQUIREMENT / PARTIAL FOUNDATION | Preview/diff, explicit approval, server re-authorization and immutable audit |
| Multi-agent workflows | NOT IMPLEMENTED | A justified stateful workflow and bounded server-side tools |
| Prompt evaluation/red-team | NOT IMPLEMENTED | Promptfoo using synthetic non-sensitive data |
| Agent observability | NOT IMPLEMENTED | Langfuse only after production model traffic and retention approval |

## Protocol/runtime selection

- AG-UI: protocol, not a complete backend; not present in current main package.
- A2UI: alternative declarative UI model; do not add beside another protocol without interoperability need.
- CopilotKit: higher-level agent UI; overlaps with a structured renderer and AG-UI.
- Vercel AI SDK: model/provider adapter and streaming utility, not an agent/security architecture.
- LangGraph: stateful graph orchestration in a separate server process when justified.
- Temporal: durable long-running workflows only when timers/retries/compensation justify a new operational service.
- OpenHands, gstack and Ruflo: development harnesses, not customer-facing app runtime.

## Minimum safe architecture before AI writes

1. Client sends a typed request to authenticated server gateway.
2. Server derives user/company context from verified auth; client-supplied tenant/role is not trusted.
3. Tool catalogue is allow-listed with schemas, size/time budgets and read/write labels.
4. Start with read-only source-linked tools.
5. Writes return a preview/diff and require explicit human approval.
6. Server repeats company/RBAC/row-scope authorization immediately before execution.
7. Idempotency keys and immutable audit events prevent duplicate effects and support traceability.
8. Model output is untrusted; ordinary validation and permissions remain authoritative.
9. Evaluate with Promptfoo on synthetic records.
10. Redact credentials and minimise any stored conversation/tool traces.

No AI provider, model, key or paid service was enabled in this increment.
