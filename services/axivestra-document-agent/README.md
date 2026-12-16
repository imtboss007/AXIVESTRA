# AXIVESTRA Local Document Agent

Independent, self-hosted document intelligence for AXIVESTRA, called over HTTP.

## Open-source building blocks

- Docling parses PDFs, Office documents and images into structured text/Markdown using local OCR/layout processing.
- LangGraph runs separate parser, classifier, extractor, evidence-verifier and module-routing specialist stages. Classification and extraction operate as separate branches after parsing.
- Ollama is optional and is used only when the owner has already installed a local model. No hosted model endpoint or paid fallback exists.
- FastAPI exposes the local API.

If Ollama is absent, the service uses deterministic local classification and extraction patterns. Fields keep the evidence excerpt and extraction method so reviewers can distinguish pattern matches from local-model output.

## Start

1. Install Docker Desktop (Windows) or Docker Engine + Compose.
2. Copy .env.example to .env.
3. Run:

   docker compose up --build -d

4. Check http://127.0.0.1:8765/health.

First startup builds the Docling stack and may download parser/model weights. This download is free but can be large; first processing can take longer than later runs.

## Optional local AI

Install Ollama on the same machine and pull a model that fits its RAM/VRAM. Set OLLAMA_BASE_URL and the exact installed OLLAMA_MODEL in .env, then restart. The service never pulls a model automatically and makes no hosted AI calls.

## API

- GET /health
- GET /v1/modules
- POST /v1/intake — multipart files (repeatable) plus optional requested_module
- GET /v1/inbox — batches awaiting review
- GET /v1/batches/{batch_id} — extraction result
- GET /v1/inbox/{batch_id}/files/{file_id} — retained original or extracted source file
- POST /v1/inbox/{batch_id}/items/{file_id}/decision — records selected module after AXIVESTRA commits the reviewed record

Supported files: PDF, PNG/JPEG/WebP/TIFF/BMP, DOCX, PPTX, XLSX, CSV, TXT, Markdown, HTML and ZIP. ZIP extraction rejects traversal, symlinks, nested archives and excessive expansion.

## Security

- Compose binds to loopback only (127.0.0.1).
- For another device on a private LAN, set a long random AXIVESTRA_AGENT_TOKEN, deliberately change the bind address and configure allowed origins. Never expose this service directly to the public internet.
- Originals and extracted files remain under ./data/inbox, with the owner's retention responsibility.
- Unverified model evidence is downgraded in confidence.
- Every result requires human approval; the agent never writes property, legal, loan or financial records itself.

## Zero-spend policy

No paid API, SaaS, hosted model, credit-based service or enterprise-only feature is used. Hardware, electricity and local storage/hosting remain the owner's costs.
