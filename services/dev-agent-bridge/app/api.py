from __future__ import annotations

import hmac
import os
import re
import uuid
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, field_validator

from app import store

app = FastAPI(
    title="AXIVESTRA Developer Agent Bridge",
    version="0.1.0",
    description="Owner-authenticated task queue for isolated OpenHands coding agents.",
)

Role = Literal["architect", "frontend", "backend", "implementation", "qa", "security_review"]


class TaskInput(BaseModel):
    repository: str = Field(min_length=3, max_length=120)
    base_branch: str = Field(default="main", min_length=1, max_length=80)
    role: Role = "implementation"
    title: str = Field(min_length=4, max_length=140)
    objective: str = Field(min_length=20, max_length=12000)
    scope: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("repository", "base_branch", "title", "objective")
    @classmethod
    def strip_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Value must not be blank.")
        return value

    @field_validator("repository")
    @classmethod
    def safe_repository(cls, value: str) -> str:
        if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", value):
            raise ValueError("Repository must be a safe owner/name identifier.")
        return value

    @field_validator("base_branch")
    @classmethod
    def safe_branch(cls, value: str) -> str:
        if (
            not re.fullmatch(r"[A-Za-z0-9._/-]+", value)
            or value.startswith(("-", ".", "/"))
            or value.endswith(("/", "."))
            or ".." in value
            or "//" in value
            or "@{" in value
            or value.endswith(".lock")
        ):
            raise ValueError("Invalid Git branch name.")
        return value

    @field_validator("scope")
    @classmethod
    def clean_scope(cls, values: list[str]) -> list[str]:
        clean = [item.strip() for item in values if item.strip()]
        if any(
            len(item) > 180
            or item.startswith(("/", "\\"))
            or ".." in item.replace("\\", "/").split("/")
            for item in clean
        ):
            raise ValueError("Scope entries must be relative repository paths.")
        return clean


class BatchInput(BaseModel):
    tasks: list[TaskInput] = Field(min_length=1, max_length=5)


def _read_secret(path_value: str) -> str:
    if not path_value:
        return ""
    try:
        return Path(path_value).read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def require_bridge_token(authorization: str | None = Header(default=None)) -> None:
    expected = _read_secret(os.getenv("DEV_BRIDGE_TOKEN_FILE", "/run/secrets/dev_bridge_token"))
    if not expected:
        raise HTTPException(status_code=503, detail="Developer bridge token is not configured.")
    scheme, _, supplied = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not supplied or not hmac.compare_digest(expected, supplied):
        raise HTTPException(status_code=401, detail="Invalid bridge token.")


@app.on_event("startup")
def startup() -> None:
    store.init_store()


@app.get("/healthz")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "axivestra-dev-agent-bridge"}


@app.post("/v1/batches", dependencies=[Depends(require_bridge_token)], status_code=202)
def submit_batch(payload: BatchInput) -> dict:
    allowed = {
        item.strip()
        for item in os.getenv("ALLOWED_REPOSITORIES", "imtboss007/AXIVESTRA").split(",")
        if item.strip()
    }
    for request in payload.tasks:
        if request.repository not in allowed:
            raise HTTPException(status_code=403, detail=f"Repository is not allow-listed: {request.repository}")

    batch_id = uuid.uuid4().hex
    created = []
    for request in payload.tasks:
        task_id = uuid.uuid4().hex[:12]
        created.append(
            store.create_task(
                {
                    "task_id": task_id,
                    "batch_id": batch_id,
                    **request.model_dump(),
                }
            )
        )
    return {"batch_id": batch_id, "accepted": len(created), "tasks": created}


@app.get("/v1/tasks", dependencies=[Depends(require_bridge_token)])
def tasks(limit: int = 50) -> dict:
    return {"tasks": store.list_tasks(limit)}


@app.get("/v1/tasks/{task_id}", dependencies=[Depends(require_bridge_token)])
def task(task_id: str) -> dict:
    item = store.get_task(task_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Task not found.")
    return item
