# AXIVESTRA Document Vault, Intelligence and WhatsApp Intake

## Multi-file vault intake

The Documents workspace accepts a multi-file selection from the device. Each file is validated before the batch is saved in the local IndexedDB vault. The configured intake ceiling is **250 MB per file, 500 MB per selection and 100 files per selection**. These are product limits, not a guarantee of available device storage: browser/Android IndexedDB quotas, free disk space and memory can still impose a lower practical limit. A storage-quota failure is reported without replacing existing vault records.

Supported intake formats: PDF, JPEG, PNG, WebP, BMP, DOC, DOCX, PPTX, XLS, XLSX, TXT, CSV and Markdown. File bytes remain in the local vault and do not automatically sync to another device. Download or separately back up important files before changing or clearing devices.

## OCR, page rendering and image understanding

- **Text PDFs:** read the selectable text layer and retain page references.
- **Scanned/image-only PDFs:** render every page, run local Tesseract.js OCR, and retain a compressed page image for the vision specialist. Pages without legible OCR remain visibly marked rather than being described as successfully read.
- **Image files:** JPEG, PNG, WebP and BMP are OCR-processed and passed to visual review.
- **DOCX/PPTX:** extract document/slide text and inspect supported embedded raster images.
- **XLS/XLSX:** read worksheet names, rows and displayed cell values so bank statements, ledgers, P&L and balance-sheet workbooks can be analyzed.
- **Language profile:** default OCR languages are English, Kannada and Hindi (eng+kan+hin). The user can add Tesseract language codes such as tam, tel, mal, ben, guj and mar in the OCR language field. Language models are downloaded/cached by the OCR runtime as required. OCR runs on the device; page-image data is sent to an AI endpoint only when that visual-AI request is made.

A document category classifier looks for source and filename cues such as Aadhaar/UIDAI, PAN, GST registration/returns, sale deed, gift deed, encumbrance certificate, bank statement, ITR, profit-and-loss statement, balance sheet, loan sanction, loan agreement, rent/lease agreement, cheque and invoice. The result is a **likely category for navigation**, not proof of authenticity or legal status.

## AI specialists and visual review

The source-selected workflow uses five specialist roles:

1. **Document identity and fact extraction** — parties, names, identifiers, dates, references and source locations.
2. **Financial and numerical audit** — amounts, currency, taxes, interest, payments, balances, worksheet totals and calculation inputs.
3. **Legal and obligation review** — instrument type, parties, clauses, rights, warranties, conditions, deadlines, signatures and legal references.
4. **Cross-document contradiction audit** — inconsistent names, dates, amounts, account/property identifiers, versions, duplicates and missing evidence.
5. **Visual document and layout analysis** — page images, handwriting, tables, columns, stamps, seals, signatures, checkboxes, logos, QR/barcodes, diagrams, charts, maps, photographs, orientation and regional scripts.

Text analysis runs in bounded 18,000-character source chunks. The vision specialist receives at most two compressed page images per request with matching OCR text and page numbers. Local model execution is limited to two agents at a time and Ollama is asked to unload each model after its response to limit memory pressure. At least two distinct model configurations must respond before a result is labelled multi-AI.

For local visual analysis, the default vision model is qwen2.5vl:3b through Ollama. The current Ollama model catalogue specifies Ollama 0.7.0 or later for Qwen2.5-VL. The four text agents retain their separate model settings. Install only the model weights you intend to use; missing models produce the exact ollama pull command.

On Windows desktop, AXIVESTRA checks for local Ollama, attempts to start it when available on PATH, and checks installed model tags. On Android, OCR runs on the device. To use the local PC vision model from Android, pair the authenticated Windows companion; the app must not assume that Android's 127.0.0.1 is the PC. Secure HTTPS OpenAI-compatible vision endpoints are also supported. Such an endpoint receives the page images and extracted document content; use a local/private endpoint for sensitive identity, banking and legal files unless you explicitly authorize remote processing. API keys are session-only and are not written to browser storage.

## Offline evidence mode and safeguards

When AI is unavailable, AXIVESTRA still produces a deterministic evidence index from extracted text and OCR. It reports source inventory, likely document category, pages and OCR coverage, dates, monetary strings, labelled parties, important terms and repeated source strings. It does not claim that text or signatures are genuine or that an amount is paid/due. Repeated strings do not prove that two records concern the same transaction.

The generated report can be downloaded as Markdown or printed/saved as PDF. Findings retain filename, PDF page, slide or worksheet references where available. OCR may misread low-resolution scans, handwriting, stamps, regional scripts and numeric characters; low-confidence readings must be checked against the original page image. The visual model can describe appearance and visible marks, but does not authenticate identity documents, signatures, seals or legal instruments.

Legacy binary .doc is still unsupported; save it as DOCX or PDF before analysis.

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

PDF text-layer extraction, multilingual OCR for scanned PDFs and images, DOCX/PPTX text plus embedded raster-image extraction, XLS/XLSX worksheets, TXT, CSV and Markdown are supported. Legacy binary `.doc` extraction remains unsupported. The vision specialist receives compressed page images for supported PDF/image and embedded Office raster-image sources; it can describe visual content but cannot authenticate signatures or documents. Low-confidence OCR remains marked for checking against the original.
## WhatsApp personal chat and group intake

The Windows linked-device companion now caches a bounded set of message metadata and document attachment references received from its linked WhatsApp session. It exposes authenticated companion routes for listing available contacts/groups/chats, listing cached messages for a chosen conversation, and downloading an attachment only after the operator selects it. The Android companion can use the existing paired Windows host over the trusted local network.

WhatsApp may provide only partial history to a linked device. AXIVESTRA does not force a full-history download. A cached older message may be visible without its media bytes being available to the current process; the app reports that case instead of fabricating a download. Imported attachments are saved as new AXIVESTRA Document Vault files, with their source chat/group recorded in the notes.

This linked-device path uses an unofficial WhatsApp Web-compatible library, not Meta's official Business Platform. WhatsApp may disconnect or restrict unofficial clients. Use only with accounts and messages you are authorized to access. The optional official Meta business sender does not expose personal WhatsApp chat history or groups.

A separate PC-free personal-chat connection is not included in this implementation. The existing Windows linked-device route remains available; the PC-free route is a future optional mode.

## GPS per module record

The shared module record form includes an explicit **Capture GPS location** control. It asks the device for location permission only when clicked, then stores latitude, longitude, accuracy and capture timestamp in the record's existing module metadata. Users can review the coordinates, open the point on OpenStreetMap, or remove the captured point before saving. Location permission may be unavailable in insecure browser contexts or when denied by the operating system.
