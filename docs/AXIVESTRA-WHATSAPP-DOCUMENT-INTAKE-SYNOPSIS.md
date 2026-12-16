# AXIVESTRA - WhatsApp Document Intake & Intelligence Centre

**Product synopsis and implementation specification**  
**Scope:** Documents workspace, WhatsApp attachment intake, document classification, evidence extraction, module routing and local vault.

## Executive summary

AXIVESTRA's Documents workspace is being extended into a module-aware document intake and evidence vault. The user chooses the destination module first, then supplies multiple PDFs or supported files from the device. For WhatsApp-sourced documents, the user deliberately selects attachments inside any individual or group conversation and forwards only those files to the linked AXIVESTRA account's **Message yourself** chat. Local specialist agents identify the actual document category, extract source-backed details, propose a descriptive filename and prepare data for the selected module. The user reviews the supporting evidence and approves the write.

The system must not require the user to know whether a file is a sale deed, tax receipt or other document before analysis. It must not make legal or financial conclusions, invent missing information, or write extracted records without approval.

## Screenshot observations and immediate issue

The supplied mobile screens show two problems:

1. The document metadata form does not fit the mobile viewport cleanly. The date and notes controls are narrow and overlap/compete with their labels.
2. The Document Intelligence Centre shows **Failed to fetch** while the configured endpoint is `http://127.0.0.1:8765`.

On Android, `127.0.0.1` and `localhost` identify the phone itself, not the Windows PC hosting the local document agent. For phone-to-PC use, the endpoint must be the PC's private LAN address, with the agent explicitly bound to the trusted LAN and protected by a strong token and firewall rules.

## Target user journey

1. Open **Documents** and select the AXIVESTRA destination module first. Examples include Property Sale, Property Loans, Litigation, Financials, Contacts and other configured modules.
2. Enter an optional logical folder/directory path inside that module (for example, `Title Deeds / FY 2026-27`). This is saved as vault/module metadata, not used as a raw filesystem path.
3. Select multiple PDFs or supported files from the device. The module and optional folder path are sent with the batch to the document agent.
3. For WhatsApp intake, open any one-to-one chat or group, select only the PDFs/files required, tap **Forward**, and send them to the linked account's **Message yourself** chat.
4. The linked-device bridge receives the deliberately forwarded attachment(s), not every file in the originating group. Each forwarded WhatsApp attachment may arrive as its own message and therefore may create an individual intake batch.
5. The document agent parses the source, identifies its actual document type, extracts visible values, checks whether evidence excerpts can be matched to the parsed content, and proposes a descriptive filename.
6. The review card presents original filename, suggested filename, document type, suggested destination, confidence, warnings, extracted values and supporting excerpts.
7. The user can change the destination module, inspect the evidence and approve. Only then does AXIVESTRA save the original in the existing local Document Vault and write extracted data into the selected module's existing data structure.
8. The import is recorded in the audit history and duplicate source IDs/SHA-256 hashes are checked before creating records.

## Keep document type separate from module destination

These are two different classifications and must not be conflated.

| Classification | Question | Examples |
|---|---|---|
| Document type | What kind of paper is this? | Sale deed, Tax receipt, Encumbrance Certificate, RTC/Pahani, Khata, Loan/Mortgage document, JV/JDA agreement, Legal opinion, Court order/filing, Identity/KYC, Bank statement, Payment receipt, Other |
| AXIVESTRA module | Where should the extracted information be organized? | Property Sale, Property Loans, Litigation, Financials, Contacts, and other configured workspaces |

The user-selected module controls routing. The independent document classifier labels the file itself. For example, a Tax receipt can be stored against a Property Sale matter if that is the module the user selected.

## Extraction and auto-fill expectations

The system may populate a value only when it appears in the source and can be tied to evidence. Expected fields include:

- Document type, date, expiry/renewal date where explicitly stated, deed/document/registration number and issuing authority.
- Property/asset name, address, survey number, village/taluk/district, area, ownership and related property identifiers.
- Seller, buyer, borrower, lender, beneficiary, other parties and matching existing contacts where exact matches are available.
- Amounts, consideration, payment references, transaction dates, loan/interest details and financial particulars.
- Court, case/petition number, parties, order date and related litigation references.
- Phone number, email and identity/KYC fields where present.

The system proposes a safe filename from available source-backed details, such as document type + property/party + deed or survey number + date. Unknown values remain blank. The original attachment is retained even when the suggested display filename differs.

Every extracted field should preserve an evidence excerpt and confidence. Unmatched, ambiguous or low-confidence fields require manual verification. A file that cannot be parsed must not be approved as though extraction succeeded.

## WhatsApp intake boundary

- User-selected forwarding from any one-to-one or group chat to the linked account's **Message yourself** chat is the intended path.
- The current linked-device integration processes real-time forwarded attachments. It is not a historical WhatsApp archive browser and does not promise to fetch arbitrary old chat attachments directly.
- Group attachment auto-ingestion remains disabled by default. This prevents unrelated documents from being collected from a group without deliberate user selection.
- The source group/chat may not be recoverable from the forwarded message metadata. AXIVESTRA must not claim provenance it cannot verify.
- Direct sender allowlisting remains a separate optional path for an approved number. It should not replace deliberate self-chat forwarding as the default.

## Mobile and desktop connectivity

- On the computer running the local agent, `http://127.0.0.1:8765` is a valid loopback endpoint.
- On Android, use the Windows PC's private Wi-Fi/LAN address, for example `http://192.168.x.x:8765`.
- Bind the agent only to the intended private LAN interface, use a unique random token of at least 32 characters, allow the required Capacitor origin, and restrict inbound TCP 8765 in Windows Firewall to the trusted Private network.
- Keep Android and PC on the same trusted network unless a separately secured HTTPS access path is deliberately configured.
- Never expose the local agent or companion WhatsApp Hub directly to the public internet.

## Security, privacy and evidence controls

- Local-first processing with Docling, LangGraph and optional Ollama; no paid OCR or hosted AI provider is required.
- Preserve originals, SHA-256 identifiers, parsed source excerpts and extraction evidence.
- Retain ZIP/file-count/size/expansion protections, path traversal and symlink rejection, and per-file type validation.
- Enforce company roles; read-only users cannot submit or approve.
- Human approval is mandatory before records are created in Property, Financials, Contacts or any other workspace.
- Perform duplicate checks before import and record the approved module and source in the audit trail.
- Be explicit that the existing browser/app Document Vault is local storage and does not automatically become cross-device/cloud storage. Export/backup and secure sync are separate capabilities requiring their own implementation and validation.

## Implementation context and release gates

The current codebase already contains a FastAPI local document service, Docling parsing, LangGraph specialist stages, optional local Ollama, multi-file device upload, a local Document Vault and a Baileys WhatsApp attachment bridge. The existing implementation previously conflated document category with module suggestion, did not send the UI's selected module to the intake endpoint, and rejected group attachment messages. This work separates document type from module routing, makes module selection a prerequisite for upload, carries the chosen module through intake, adds source-based filename/metadata suggestions, improves mobile form layout, and explains selective WhatsApp forwarding.

This work is being added to the existing draft document-agent pull request. A successful source-control commit or CI run is not proof that the complete system has been deployed to the owner's Windows PC or tested with a real WhatsApp account.

Release acceptance requires:

- [ ] Module must be selected before local multi-file intake.
- [ ] A multi-select device upload accepts several PDFs in one batch.
- [ ] Deliberately forwarded attachments from an individual chat and from a group, sent to Message yourself, arrive in the inbox.
- [ ] No silent whole-group attachment ingestion occurs by default.
- [ ] Sale deed, Tax receipt and other document types are classified independently of module routing.
- [ ] Proposed filenames are safe and only use extracted source-backed values.
- [ ] Dates, document numbers, parties, property details and financial fields are populated only when supported by source evidence.
- [ ] Supporting evidence, confidence and warnings are visible for each file and field.
- [ ] Human approval is required before a module write.
- [ ] Duplicate source files are detected safely.
- [ ] Android warns about loopback addresses and can reach a secured PC-LAN endpoint.
- [ ] Mobile document form fields stack without clipping or overlap.
- [ ] Local storage and sync limitations remain clearly disclosed.
- [ ] Windows/Android packaging and real-device WhatsApp + OCR tests pass.

**Product principle:** classify and extract automatically; let the user choose where the information belongs; preserve the source; show evidence; and never silently make the final record decision.
