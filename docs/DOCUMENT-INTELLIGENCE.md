# AXIVESTRA Document Vault, Intelligence and WhatsApp Intake

## Multi-file vault intake

The Documents workspace accepts a multi-file selection from the device. Each file is validated before the batch is stored in the local IndexedDB vault. The current limits are 25 MB per file, 100 MB per batch and 100 files per selection. A batch containing an invalid file is rejected as a whole; existing vault documents are not modified.

Supported intake formats: PDF, JPEG, PNG, WebP, DOC, DOCX, PPTX, TXT, CSV and Markdown. The AI text extractor currently supports text-based PDF, DOCX, PPTX, TXT, CSV and Markdown. Legacy DOC and image OCR are not yet supported by the analyzer. Scanned PDFs without a text layer are reported as unreadable rather than falsely summarized.

## Standalone Synopsis Creator and source-selected AI analysis

AXIVESTRA also exposes Synopsis Creator as its own workspace entry in the primary navigation. It uses the same source-selected Document Vault agent as the Documents workspace, so the operator can reach the synopsis workflow without first navigating through the vault. The two entry points use the same local vault and AI connection settings.

## Multi-agent source analysis and synopsis

The standalone Synopsis Creator and Documents workspace share the same source-selected workflow. The operator selects only the vault files to analyze. Original vault files are read-only during analysis and are never rewritten by an AI agent.

### Four independent specialist agents

The previous single-model Ollama request has been replaced by four separately configured specialist agents:

1. **Document identity and fact extraction** — document identity, parties, identifiers, exact dates, references and source locations.
2. **Financial and numerical audit** — amounts, units, currency, taxes, interest, payments, balances and arithmetic inputs.
3. **Legal and obligation review** — clauses, representations, obligations, rights, conditions, deadlines, signatures and legal references.
4. **Cross-document contradiction audit** — inconsistent names, dates, amounts, account/property identifiers, document versions, duplicates and missing evidence.

A multi-AI result is accepted only when at least two distinct provider/endpoint/model configurations respond. Repeating one model with different prompts is not counted as multi-AI. Each specialist output remains labelled with its role, provider and model. Failed specialists are shown as unavailable rather than silently omitted.

### Supported inference connections

- **Ollama** — local/private-network open-source models. The default suggestions are `qwen2.5:7b`, `deepseek-r1:8b`, `llama3.1:8b` and `mistral-nemo:12b`. The Ollama runtime and the selected model tags must be installed and running on the Windows PC or configured private-network host.
- **OpenAI-compatible endpoint** — configurable local runtimes and HTTPS model gateways that implement `/v1/chat/completions`. Hosted endpoints may require their own API key; the app does not provide or promise a free hosted model. API keys are used in memory for the current session and are not saved in browser storage.
- Remote plain-HTTP endpoints are rejected. Plain HTTP is permitted only for loopback/private-network services. Ollama is restricted to local/private-network endpoints. Do not expose local model servers directly to the public internet.

For desktop, the Electron companion performs model requests outside the renderer. Android can use the authenticated paired Windows companion. A browser-only deployment calls its configured model endpoints directly, so browser CORS rules and endpoint reachability still apply. The desktop orchestrator runs at most two specialist agents concurrently and sends `keep_alive: 0` for Ollama chat requests, asking the local server to unload each model after its response to limit memory pressure.

### Large-file handling and offline evidence mode

The old fixed 90,000-character combined-text truncation has been removed. Extracted sources are split into source-labelled chunks of up to 18,000 characters. Every chunk is submitted separately to the configured agents; filenames and page markers are retained. If some AI calls fail, the report identifies the affected chunks and retains the complete locally extracted evidence index.

When fewer than two distinct AI agents respond, AXIVESTRA still generates a **deterministic offline evidence index**. It inventories selected files and indexes detectable date strings, monetary strings, labelled party/entity strings, key-term frequency and repeated date/amount strings across the selected sources. This is pattern extraction, not AI reasoning. A repeated value does not prove that two documents relate to the same transaction. The interface must never label this fallback as AI analysis.

The generated report can be downloaded as Markdown or printed/saved as PDF. Results cite filenames and PDF pages where extracted page markers exist. A successful AI run is not proof of document authenticity, legal correctness, payment, or completeness; a human must review the original sources.

### Extraction limits

Text-based PDF, DOCX, PPTX, TXT, CSV and Markdown extraction is supported. Legacy `.doc` and scanned-image OCR are not enabled in this build. Scanned/image-only pages must be reported as unreadable rather than represented as analyzed. Images are retained in the vault, but are not passed to text-only models by this workflow.
## WhatsApp personal chat and group intake

The Windows linked-device companion now caches a bounded set of message metadata and document attachment references received from its linked WhatsApp session. It exposes authenticated companion routes for listing available contacts/groups/chats, listing cached messages for a chosen conversation, and downloading an attachment only after the operator selects it. The Android companion can use the existing paired Windows host over the trusted local network.

WhatsApp may provide only partial history to a linked device. AXIVESTRA does not force a full-history download. A cached older message may be visible without its media bytes being available to the current process; the app reports that case instead of fabricating a download. Imported attachments are saved as new AXIVESTRA Document Vault files, with their source chat/group recorded in the notes.

This linked-device path uses an unofficial WhatsApp Web-compatible library, not Meta's official Business Platform. WhatsApp may disconnect or restrict unofficial clients. Use only with accounts and messages you are authorized to access. The optional official Meta business sender does not expose personal WhatsApp chat history or groups.

A separate PC-free personal-chat connection is not included in this implementation. The existing Windows linked-device route remains available; the PC-free route is a future optional mode.

## GPS per module record

The shared module record form includes an explicit **Capture GPS location** control. It asks the device for location permission only when clicked, then stores latitude, longitude, accuracy and capture timestamp in the record's existing module metadata. Users can review the coordinates, open the point on OpenStreetMap, or remove the captured point before saving. Location permission may be unavailable in insecure browser contexts or when denied by the operating system.
