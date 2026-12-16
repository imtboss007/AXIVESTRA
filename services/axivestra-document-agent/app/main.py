from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from .pipeline import MODULES, run_document_agents
from .safety import MAX_BATCH_BYTES, MAX_FILE_BYTES, MAX_EXPANDED_BYTES, safe_extract_zip, safe_filename, validate_batch_sizes, validate_document_name

DATA_DIR = Path(os.getenv("AXIVESTRA_AGENT_DATA_DIR", "./data")).resolve()
INBOX_DIR = DATA_DIR / "inbox"
INBOX_DIR.mkdir(parents=True, exist_ok=True)
TOKEN = os.getenv("AXIVESTRA_AGENT_TOKEN", "").strip()
REQUIRE_TOKEN = os.getenv("AXIVESTRA_REQUIRE_AGENT_TOKEN", "").strip().lower() in {"1", "true", "yes"}
if TOKEN and (len(TOKEN) < 32 or TOKEN.lower().startswith(("replace_", "change_me", "your_"))):
    raise RuntimeError("AXIVESTRA_AGENT_TOKEN must be a private random secret of at least 32 characters; replace the example placeholder.")
if REQUIRE_TOKEN and not TOKEN:
    raise RuntimeError("AXIVESTRA_AGENT_TOKEN is required for the integrated WhatsApp/Docker deployment.")
ALLOWED_ORIGINS = [v.strip() for v in os.getenv("AXIVESTRA_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,capacitor://localhost,http://localhost,null").split(",") if v.strip()]

app = FastAPI(title="AXIVESTRA Local Document Agent", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=False,
                   allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Content-Type", "X-AXIVESTRA-Agent-Token"])


async def authorize(request: Request, token: Annotated[str | None, Header(alias="X-AXIVESTRA-Agent-Token")] = None):
    if TOKEN:
        if not token or not hmac.compare_digest(token, TOKEN):
            raise HTTPException(status_code=401, detail="Invalid local document-agent token.")
        return
    host = request.client.host if request.client else ""
    if host not in {"127.0.0.1", "::1", "localhost", "testclient"}:
        raise HTTPException(status_code=403, detail="Set AXIVESTRA_AGENT_TOKEN before allowing another device.")
    origin = request.headers.get("origin", "")
    if origin and origin not in ALLOWED_ORIGINS:
        raise HTTPException(status_code=403, detail="Origin is not allowed.")


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def manifest_path(batch_id: str) -> Path:
    if not re.fullmatch(r"[a-f0-9-]{36}", batch_id):
        raise HTTPException(status_code=404, detail="Batch not found.")
    return INBOX_DIR / batch_id / "manifest.json"


def read_manifest(batch_id: str) -> dict:
    try:
        return json.loads(manifest_path(batch_id).read_text("utf-8"))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Batch not found.")


class DecisionBody(BaseModel):
    module: str
    saved_filename: str = ""
    directory_path: str = ""


def normalize_folder_path(value: str) -> str:
    raw = str(value or "").strip().replace(chr(92), "/")
    if len(raw) > 500 or any(ord(char) < 32 for char in raw):
        raise ValueError("Folder path is too long or contains control characters.")
    parts = [part.strip() for part in raw.split("/") if part.strip()]
    if any(part in {".", ".."} for part in parts):
        raise ValueError("Folder paths cannot contain . or .. segments.")
    clean = [re.sub(r"[^A-Za-z0-9._() -]+", "_", part).strip(" .")[:64] for part in parts]
    return "/".join(part for part in clean if part)[:240]


@app.get("/health")
async def health():
    return {"ok": True, "service": "axivestra-document-agent", "orchestrator": "LangGraph",
            "parser": "Docling", "local_model_enabled": bool(os.getenv("OLLAMA_BASE_URL") and os.getenv("OLLAMA_MODEL")),
            "model": os.getenv("OLLAMA_MODEL", ""), "paid_provider_fallbacks": False}


@app.get("/v1/modules")
async def modules():
    return {"modules": MODULES}


@app.get("/v1/inbox", dependencies=[Depends(authorize)])
async def list_inbox():
    rows = []
    for path in INBOX_DIR.glob("*/manifest.json"):
        try:
            row = json.loads(path.read_text("utf-8"))
            if row.get("status") == "pending_review":
                rows.append(row)
        except Exception:
            continue
    rows.sort(key=lambda item: item.get("created_at", ""), reverse=True)
    return {"batches": rows[:100]}


@app.post("/v1/intake", dependencies=[Depends(authorize)])
async def intake(files: Annotated[list[UploadFile], File(...)], requested_module: Annotated[str, Form()] = "", requested_directory: Annotated[str, Form()] = ""):
    batch_id = str(uuid.uuid4())
    batch_dir = INBOX_DIR / batch_id
    sources_dir, work_dir = batch_dir / "sources", batch_dir / "work"
    sources_dir.mkdir(parents=True, mode=0o700)
    work_dir.mkdir(parents=True, mode=0o700)
    try:
        requested_directory = normalize_folder_path(requested_directory)
        payloads, sizes, total = [], [], 0
        for upload in files:
            payload = await upload.read(MAX_FILE_BYTES + 1)
            filename = safe_filename(upload.filename or "document")
            if len(payload) > MAX_FILE_BYTES:
                raise ValueError(f"{filename} exceeds the 50 MB per-file limit.")
            sizes.append(len(payload)); total += len(payload); payloads.append((filename, payload))
        validate_batch_sizes(sizes)
        if total > MAX_BATCH_BYTES:
            raise ValueError("Combined upload exceeds 120 MB.")

        sources = []
        expanded_total = 0
        for filename, payload in payloads:
            validate_document_name(filename)
            if filename.lower().endswith(".zip"):
                archive_id = str(uuid.uuid4())
                (sources_dir / f"{archive_id}_{filename}").write_bytes(payload)
                for extracted in safe_extract_zip(payload, work_dir / archive_id):
                    expanded_total += extracted.stat().st_size
                    if expanded_total > MAX_EXPANDED_BYTES:
                        raise ValueError("Combined ZIP contents exceed the 180 MB batch expansion limit.")
                    file_id, name = str(uuid.uuid4()), safe_filename(extracted.name)
                    persisted = sources_dir / f"{file_id}_{name}"
                    shutil.copyfile(extracted, persisted)
                    sources.append({"file_id": file_id, "filename": name, "path": str(extracted),
                                    "sha256": hashlib.sha256(extracted.read_bytes()).hexdigest(), "stored_path": str(persisted),
                                    "source_archive": filename})
            else:
                file_id, name = str(uuid.uuid4()), filename
                persisted, work_path = sources_dir / f"{file_id}_{name}", work_dir / f"{file_id}_{name}"
                persisted.write_bytes(payload); work_path.write_bytes(payload)
                sources.append({"file_id": file_id, "filename": name, "path": str(work_path),
                                "sha256": hashlib.sha256(payload).hexdigest(), "stored_path": str(persisted)})

        if not sources:
            raise ValueError("The upload did not contain any supported documents.")

        results = await run_document_agents(sources, requested_module)
        # The parser's internal temp paths must never be returned to the browser.
        for row in results:
            row.pop("stored_path", None)
        manifest = {"batch_id": batch_id, "created_at": now(), "status": "pending_review",
                    "requested_module": requested_module, "requested_directory": requested_directory, "documents": results,
                    "original_files_retained": True, "approval_required": True}
        (batch_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), "utf-8")
        shutil.rmtree(work_dir, ignore_errors=True)
        return manifest
    except ValueError as exc:
        shutil.rmtree(batch_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        shutil.rmtree(batch_dir, ignore_errors=True)
        raise HTTPException(status_code=500, detail="Document processing failed: " + str(exc)[:400])


@app.get("/v1/inbox/{batch_id}/files/{file_id}", dependencies=[Depends(authorize)])
async def get_source_file(batch_id: str, file_id: str):
    read_manifest(batch_id)
    if not re.fullmatch(r"[a-f0-9-]{36}", file_id):
        raise HTTPException(status_code=404, detail="File not found.")
    matches = list((INBOX_DIR / batch_id / "sources").glob(file_id + "_*"))
    if not matches or not matches[0].is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(matches[0], filename=matches[0].name.split("_", 1)[-1], content_disposition_type="attachment")


@app.post("/v1/inbox/{batch_id}/items/{file_id}/decision", dependencies=[Depends(authorize)])
async def decide_item(batch_id: str, file_id: str, body: DecisionBody):
    selected_module = str(body.module or "").strip()
    if not selected_module or len(selected_module) > 128 or any(ord(char) < 32 for char in selected_module):
        raise HTTPException(status_code=400, detail="Choose a valid AXIVESTRA workspace name.")
    try:
        directory_path = normalize_folder_path(body.directory_path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    saved_filename = safe_filename(body.saved_filename) if str(body.saved_filename or "").strip() else ""
    manifest = read_manifest(batch_id)
    item = next((row for row in manifest.get("documents", []) if row.get("file_id") == file_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Document not found.")
    item["approved_module"], item["status"], item["approved_at"] = selected_module, "approved", now()
    item["directory_path"] = directory_path
    if saved_filename:
        item["saved_filename"] = saved_filename
    if all(row.get("status") == "approved" for row in manifest.get("documents", [])):
        manifest["status"] = "reviewed"
    manifest_path(batch_id).write_text(json.dumps(manifest, ensure_ascii=False, indent=2), "utf-8")
    return {"ok": True, "status": item["status"], "module": item["approved_module"]}


@app.get("/v1/batches/{batch_id}", dependencies=[Depends(authorize)])
async def get_batch(batch_id: str):
    return read_manifest(batch_id)
