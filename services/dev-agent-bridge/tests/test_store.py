from __future__ import annotations

import uuid

from app import store


def _task(batch_id: str) -> dict:
    return {
        "task_id": uuid.uuid4().hex[:12],
        "batch_id": batch_id,
        "repository": "imtboss007/AXIVESTRA",
        "base_branch": "main",
        "role": "implementation",
        "title": "Test bridge queue",
        "objective": "Verify that task queue persistence and claiming work correctly.",
        "scope": ["services/dev-agent-bridge"],
    }


def test_task_persists_and_claim_is_exclusive(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "bridge.sqlite3")
    store.init_store()
    batch = uuid.uuid4().hex
    first = store.create_task(_task(batch))
    second = store.create_task(_task(batch))

    claimed_one = store.claim_task("worker-1")
    claimed_two = store.claim_task("worker-2")
    claimed_three = store.claim_task("worker-3")

    assert {claimed_one["task_id"], claimed_two["task_id"]} == {first["task_id"], second["task_id"]}
    assert claimed_three is None
    assert {claimed_one["status"], claimed_two["status"]} == {"running"}


def test_task_state_updates_are_allow_listed(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "bridge.sqlite3")
    store.init_store()
    task = store.create_task(_task(uuid.uuid4().hex))

    store.update_task(
        task["task_id"],
        status="pr_open",
        pull_request_url="https://github.com/imtboss007/AXIVESTRA/pull/999",
        arbitrary_secret="must-not-be-stored",
    )
    saved = store.get_task(task["task_id"])

    assert saved["status"] == "pr_open"
    assert saved["pull_request_url"].endswith("/pull/999")
    assert "arbitrary_secret" not in saved
