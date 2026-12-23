# AXIVESTRA Document Vault, Intelligence and WhatsApp Intake

## Multi-file vault intake

The Documents workspace accepts multiple files in one selection. The configured intake ceiling is **250 MB per file, 500 MB per batch and 100 files per selection**. These are upper bounds, not guarantees of available phone/browser storage. IndexedDB quota and free device storage may impose a lower practical limit. A quota failure is reported without replacing existing vault records.

Supported formats: PDF, JPEG, PNG, WebP, BMP, DOC, DOCX, PPTX, XLS, XLSX, TXT, CSV and Markdown. File bytes remain in the local vault and do not automatically sync to another device. Download or separately back up important files before changing or clearing devices.

## Fast professional synopsis

**Create combined synopsis · fast** is the default document action. It does not contact Ollama or wait for AI models. On Android, upload/select the files and run this action without pairing a Windows PC or configuring AI. The optional PC/AI connection note does not block local extraction. AI page-image review starts switched off and applies only to the separate advanced AI review.

- Searchable PDF pages are read from their native text layer one page at a time. Native-text pages are not rasterised and do not invoke OCR. Sequential page processing keeps Android memory use bounded while the same fast text path remains available.
- Pages with fewer than 80 extracted characters **or a poor embedded-text quality score** are rendered and re-read with OCR. This catches PDFs that contain a long but corrupted hidden OCR/text layer.
- Poor or noisy native text is not automatically treated as searchable. OCR rendering uses up to 2.0× PDF page scale (capped at 2,200 pixels on the longest side); image uploads are prepared up to 1.8×/2,400 pixels for small-print recognition. The current page canvas is released before the next PDF page is rendered.
- OCR pages below 60% confidence are withheld from factual date/amount/party extraction and listed by page number for recheck. Embedded text pages below 65/100 are re-OCRed; if the OCR remains below 60%, their extracted fields are withheld.
- The OCR worker is lazy-loaded only when an image/scanned page needs it and reused across all scanned pages in the selected run. Live status reports the current PDF page and whole-document page count separately from Tesseract's percentage for that single page. English (eng) is the default language for faster startup; users can add Kannada (kan), Hindi (hin), Tamil (tam), Telugu (tel), Malayalam (mal), Bengali (ben), Gujarati (guj) and Marathi (mar).
- Extracted source text is cached in memory for the current app session (bounded cache). Running AI deep review after the fast synopsis reuses the extraction where available.
- The fast output is a confidence-gated extraction report. It reports only validated full dates, explicit currency/lakh/crore amounts and labelled parties from reliable pages. It does not treat bare four-digit values as dates or unlabelled numbers as money.
- Identity documents (Aadhaar/PAN) use a separate safeguard: general number strings are not classified as money, and only a date explicitly labelled DOB / Date of Birth / Year of Birth is eligible for local date extraction. Identity fields still require visual confirmation.

A large searchable 500-page PDF is processed as text rather than 500 page images. Actual time depends on the phone/PC, PDF complexity, embedded fonts and file size. A 500-page **scanned** PDF still requires image rendering and OCR page by page; no local OCR pipeline can honestly guarantee that much scanned-page recognition in seconds.

## AI deep review and visual inspection

**AI deep review** is a separate, slower step after the local synopsis. It uses larger source sections of up to **100,000 characters** to reduce repeated model requests.

At least **two distinct configured models** are required for the multi-AI text and consolidation passes. The fast local synopsis does not need any model connection.

- Two core text specialists read each source section: document identity/fact extraction and financial/numerical audit.
- Two further specialists run once on the accumulated findings: legal/obligation review and cross-document contradiction audit.
- AI page-image review is **on by default** for the AI deep-review action; it can be switched off to run text-only. Low-confidence pages are excluded from AI text chunks; their page images remain available for visual inspection when sampled. The PDF extractor retains every page image when the PDF has 12 or fewer pages; larger PDFs are sampled at 12 evenly spaced points from first to last page and sends up to four higher-resolution images per vision request. Image uploads and embedded DOCX/PPTX images are also forwarded to the vision model.
- The vision-language model examines handwriting, stamps, seals, signatures, tables, charts, QR/barcodes, diagrams, shapes and layout and compares its reading with OCR. This is a sample-based visual review for large PDFs, not a claim that every page of a 500-page file was visually interpreted.
- The original vault files remain read-only. API keys are session-only.

For optional local visual analysis, the suggested model is qwen2.5vl:3b through Ollama. On Android, 127.0.0.1 means the phone, not the Windows PC. Pairing a Windows companion or configuring a reachable private-network/HTTPS endpoint is only needed when the user chooses AI deep review with a local model. The fast local synopsis and on-device OCR do not require a PC, pairing or AI model.

## Document classification

The local classifier uses file-name and extracted-text cues to suggest categories including Aadhaar/UIDAI, PAN, GST registration/returns, sale deed/conveyance deed, gift/settlement deed, encumbrance certificate, bank statement, income-tax return, profit-and-loss statement, balance sheet, loan sanction/facility letter, loan agreement, rent/lease agreement, cheque/payment instrument and invoice/tax invoice.

A category is a navigation hint, not proof of authenticity, legal effect, ownership, identity or payment. The user-entered vault category may remain unchanged; the generated synopsis reports the likely detected category separately.

## Evidence quality and safeguards

The fast report is deterministic local extraction, not an AI legal opinion. It reports only detected strings and patterns from pages that pass the quality gate. Low-confidence OCR pages are withheld rather than promoted into factual fields. A missing match does not prove that a value or party is absent from the source. OCR may confuse similar letters and digits in PANs, Aadhaar identifiers, survey numbers, cheque numbers, dates and financial tables.

The AI report distinguishes source findings, calculations, inference and unknowns, and retains filename/page/worksheet references where available. Neither OCR nor a vision model authenticates signatures, seals or documents. Review the original page before relying on exact amounts, identifiers or legal terms.

Legacy binary .doc extraction remains unsupported; save it as DOCX or PDF before analysis.

## WhatsApp personal chat and group intake

The Windows linked-device companion now caches a bounded set of message metadata and document attachment references received from its linked WhatsApp session. It exposes authenticated companion routes for listing available contacts/groups/chats, listing cached messages for a chosen conversation, and downloading an attachment only after the operator selects it. The Android companion can use the existing paired Windows host over the trusted local network.

WhatsApp may provide only partial history to a linked device. AXIVESTRA does not force a full-history download. A cached older message may be visible without its media bytes being available to the current process; the app reports that case instead of fabricating a download. Imported attachments are saved as new AXIVESTRA Document Vault files, with their source chat/group recorded in the notes.

This linked-device path uses an unofficial WhatsApp Web-compatible library, not Meta's official Business Platform. WhatsApp may disconnect or restrict unofficial clients. Use only with accounts and messages you are authorized to access. The optional official Meta business sender does not expose personal WhatsApp chat history or groups.

### Optional PC connection and phone-only use

The fast local document synopsis and device OCR are independent of the Windows companion, Ollama and vision models. Keep AI page-image review switched off for ordinary source extraction. Pair a Windows companion only when you choose its local AI specialist endpoint or the Windows linked-device WhatsApp workflow. This document path does not require WhatsApp pairing or PC sync.

The Android app can also connect to the separate self-hosted WhatsApp Hub over HTTPS. That service is for WhatsApp sessions and scheduling, not document processing or AXIVESTRA company-record sync. It requires a persistent Hub server and bridge token.

## GPS per module record

The shared module record form includes an explicit **Capture GPS location** control. It asks the device for location permission only when clicked, then stores latitude, longitude, accuracy and capture timestamp in the record's existing module metadata. Users can review the coordinates, open the point on OpenStreetMap, or remove the captured point before saving. Location permission may be unavailable in insecure browser contexts or when denied by the operating system.
