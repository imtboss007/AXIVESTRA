# AXIVESTRA E22 — Promptfoo offline evaluation

**Upstream:** [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo)  
**Pinned package:** `promptfoo@0.126.0` (MIT)  
**Runtime:** Node.js `^22.22.2 || ^24.15.0 || >=26`  
**Scope:** synthetic-output policy regression only

## Why Promptfoo is added

The supplied AXIVESTRA technology audit ranked Promptfoo as the recommended first AI-quality control: deterministic prompt/output regression and red-team testing before any model is connected to company data. This integration adds the first offline evaluation gate to E22 without introducing another model, agent runtime or provider.

## What the test checks

The fixture set covers a possible match, a negative match and an insufficient-evidence abstention. A Promptfoo JavaScript assertion validates each structured E22 result for:

- allowed schema and policy version;
- allowed recommendation and integer ordinal score;
- explicit score semantics (not a probability or approval);
- required human review;
- no automatic decision, canonical mutation or lead promotion;
- bounded reason count, approved criteria/reason codes and bounded evidence-reference shapes;
- no unexpected/free-text output fields.

The evaluation uses only checked-in synthetic JSON outputs. Promptfoo is invoked in safe mode and references a reviewed local assertion file. It does not call an LLM, contact an external provider, transmit company data or require an API key.

## Run

From the repository root after installing the discovery worker dependencies:

```bash
npm --prefix services/discovery-worker run test:promptfoo
```

The same gate is included in the discovery worker test suite and therefore the discovery governance workflow.

## What this does not prove

This is an output-contract regression gate, not a model-accuracy benchmark, prompt-injection red-team against a live model, fairness evaluation or production AI acceptance. Once a company-authorised adjudicated evaluation set and an approved model provider exist, add provider-backed Promptfoo cases with separate cost, privacy, retention and data-processing approvals. Never run external-provider evaluations on real customer/company records by default.
