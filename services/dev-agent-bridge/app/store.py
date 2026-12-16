from __future__ import annotations

import json
import os
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(os.getenv("BRIDGE_DB_PATH", "/state/dev-agent-bridge.sqlite3"))


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=30, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_store() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS agent_tasks (
                task_id TEXT PRIMARY KEY,
                batch_id TEXT NOT NULL,
                repository TEXT NOT NULL,
                base_branch TEXT NOT NULL,
                role TEXT NOT NULL,
                title TEXT NOT NULL,
                objective TEXT NOT NULL,
                scope_json TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'queued',
                worker_id TEXT,
                base_sha TEXT,
                branch_name TEXT,
                pull_request_url TEXT,
                validation_summary TEXT,
                error TEXT,
                created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
                updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
            )
            """
        )
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(agent_tasks)")}
        if "base_sha" not in columns:
            conn.execute("ALTER TABLE agent_tasks ADD COLUMN base_sha TEXT")
        conn.execute("CREATE INDEX IF NOT EXISTS agent_tasks_status_created ON agent_tasks(status, created_at)")


def create_task(task: dict[str, Any]) -> dict[str, Any]:
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO agent_tasks
              (task_id,batch_id,repository,base_branch,role,title,objective,scope_json)
            VALUES (?,?,?,?,?,?,?,?)
            """,
            (
                task["task_id"], task["batch_id"], task["repository"], task["base_branch"],
                task["role"], task["title"], task["objective"],
                json.dumps(task.get("scope", []), ensure_ascii=False),
            ),
        )
    return get_task(task["task_id"]) or {}


def _decode(row: sqlite3.Row | None) -> dict[str, Any] | None:
    if row is None:
        return None
    item = dict(row)
    item["scope"] = json.loads(item.pop("scope_json"))
    return item


def get_task(task_id: str) -> dict[str, Any] | None:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM agent_tasks WHERE task_id=?", (task_id,)).fetchone()
    return _decode(row)


def list_tasks(limit: int = 50) -> list[dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM agent_tasks ORDER BY created_at DESC LIMIT ?",
            (max(1, min(limit, 100)),),
        ).fetchall()
    return [_decode(row) for row in rows if row is not None]


def _claim(status: str, next_status: str, worker_id: str) -> dict[str, Any] | None:
    conn = _connect()
    try:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT task_id FROM agent_tasks WHERE status=? ORDER BY created_at LIMIT 1",
            (status,),
        ).fetchone()
        if row is None:
            conn.execute("COMMIT")
            return None
        task_id = row["task_id"]
        changed = conn.execute(
            """
            UPDATE agent_tasks
               SET status=?, worker_id=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
             WHERE task_id=? AND status=?
            """,
            (next_status, worker_id, task_id, status),
        ).rowcount
        conn.execute("COMMIT")
        return get_task(task_id) if changed == 1 else None
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


def claim_task(worker_id: str) -> dict[str, Any] | None:
    """Atomically claim one queued coding task; safe across worker replicas."""
    return _claim("queued", "running", worker_id)


def claim_publish_task(worker_id: str) -> dict[str, Any] | None:
    """Atomically claim an agent artifact for isolated GitHub publication."""
    return _claim("agent_done", "publishing", worker_id)


def update_task(task_id: str, **fields: Any) -> None:
    allowed = {
        "status", "base_sha", "branch_name", "pull_request_url",
        "validation_summary", "error",
    }
    updates = {key: value for key, value in fields.items() if key in allowed}
    if not updates:
        return
    assignments = [f"{key}=?" for key in updates]
    values = list(updates.values())
    assignments.append("updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')")
    values.append(task_id)
    with _connect() as conn:
        conn.execute(
            f"UPDATE agent_tasks SET {', '.join(assignments)} WHERE task_id=?",
            values,
        )
