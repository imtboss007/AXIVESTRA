# AXIVESTRA Document Vault, Intelligence and WhatsApp Intake

## Multi-file vault intake

The Documents workspace accepts a multi-file selection from the device. Each file is validated before the batch is stored in the local IndexedDB vault. The current limits are 25 MB per file, 100 MB per batch and 100 files per selection. A batch containing an invalid file is rejected as a whole; existing vault documents are not modified.

Supported intake formats: PDF, JPEG, PNG, WebP, DOC, DOCX, PPTX, TXT, CSV and Markdown. The AI text extractor currently supports text-based PDF, DOCX, PPTX, TXT, CSV and Markdown. Legacy DOC and image OCR are not yet supported by the analyzer. Scanned PDFs without a text layer are reported as unreadable rather than falsely summarized.

## Standalone Synopsis Creator and source-selected AI analysis

AXIVESTRA also exposes Synopsis Creator as its own workspace entry in the primary navigation. It uses the same source-selected Document Vault agent as the Documents workspace, so the operator can reach the synopsis workflow without first navigating through the vault. The two entry points use the same local vault and AI connection settings.

## Source-selected AI analysis and synopsis

The Document Vault includes a source-selection panel. The operator selects individual files or explicitly selects all files in the vault, then chooses either **Analyze selected files** or **Create combined synopsis**. The analyzer reads only those selected local-vault file blobs.

PDF pages are extracted with PDF.js; DOCX/PPTX content is extracted from Office Open XML packages; text formats are read directly. Source text is capped at 90,000 characters per run. The AI prompt requires filename/page attribution, separation of conflicting sources and explicit uncertainty labels.

The model endpoint is configurable in the panel and defaults to `http://127.0.0.1:11434`; the default model tag is `qwen2.5:7b`. This is a local-first Ollama connection, not an embedded model. Install Ollama on the device or on a trusted network host, pull the model, and configure the endpoint reachable from AXIVESTRA. For example:

```bash
ollama pull qwen2.5:7b
ollama serve
```

Ollama must allow the AXIVESTRA origin through its CORS/origin configuration. Do not expose Ollama directly to the public internet. A hosted/PC-free inference option requires a separately secured backend and is not activated by this local endpoint.

The generated result can be downloaded as Markdown or printed/saved as PDF. A successful run means the configured model returned a response; it does not certify legal conclusions, authenticate documents or replace human review.

## WhatsApp personal chat and group intake

The Windows linked-device companion now caches a bounded set of message metadata and document attachment references received from its linked WhatsApp session. It exposes authenticated companion routes for listing available contacts/groups/chats, listing cached messages for a chosen conversation, and downloading an attachment only after the operator selects it. The Android companion can use the existing paired Windows host over the trusted local network.

WhatsApp may provide only partial history to a linked device. AXIVESTRA does not force a full-history download. A cached older message may be visible without its media bytes being available to the current process; the app reports that case instead of fabricating a download. Imported attachments are saved as new AXIVESTRA Document Vault files, with their source chat/group recorded in the notes.

This linked-device path uses an unofficial WhatsApp Web-compatible library, not Meta's official Business Platform. WhatsApp may disconnect or restrict unofficial clients. Use only with accounts and messages you are authorized to access. The optional official Meta business sender does not expose personal WhatsApp chat history or groups.

A separate PC-free personal-chat connection is not included in this implementation. The existing Windows linked-device route remains available; the PC-free route is a future optional mode.

## GPS per module record

The shared module record form includes an explicit **Capture GPS location** control. It asks the device for location permission only when clicked, then stores latitude, longitude, accuracy and capture timestamp in the record's existing module metadata. Users can review the coordinates, open the point on OpenStreetMap, or remove the captured point before saving. Location permission may be unavailable in insecure browser contexts or when denied by the operating system.
