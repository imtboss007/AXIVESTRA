from __future__ import annotations

from fastapi.testclient import TestClient

from app import api, store


def test_batch_requires_token_and_rejects_non_allowlisted_repo(tmp_path, monkeypatch):
    token_file = tmp_path / "bridge-token"
    token_file.write_text("test-secret-token-that-is-long-enough", encoding="utf-8")
    monkeypatch.setenv("DEV_BRIDGE_TOKEN_FILE", str(token_file))
    monkeypatch.setenv("ALLOWED_REPOSITORIES", "imtboss007/AXIVESTRA")
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "bridge.sqlite3")

    with TestClient(api.app) as client:
        payload = {
            "tasks": [{
                "repository": "attacker/other-repo",
                "title": "Add a small feature",
                "objective": "Add a small feature with tests and preserve existing behaviour.",
            }]
        }
        assert client.post("/v1/batches", json=payload).status_code == 401
        response = client.post(
            "/v1/batches",
            json=payload,
            headers={"Authorization": "Bearer test-secret-token-that-is-long-enough"},
        )
        assert response.status_code == 403


def test_batch_accepts_multiple_allowlisted_role_tasks(tmp_path, monkeypatch):
    token_file = tmp_path / "bridge-token"
    token_file.write_text("test-secret-token-that-is-long-enough", encoding="utf-8")
    monkeypatch.setenv("DEV_BRIDGE_TOKEN_FILE", str(token_file))
    monkeypatch.setenv("ALLOWED_REPOSITORIES", "imtboss007/AXIVESTRA")
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "bridge.sqlite3")

    payload = {
        "tasks": [
            {
                "repository": "imtboss007/AXIVESTRA",
                "role": "frontend",
                "title": "Improve document screen",
                "objective": "Improve the document screen while preserving existing routes and add regression tests.",
                "scope": ["src/DocumentAgentPanel.tsx"],
            },
            {
                "repository": "imtboss007/AXIVESTRA",
                "role": "qa",
                "title": "Add synopsis tests",
                "objective": "Add tests for the synopsis workflow and preserve all existing document records.",
                "scope": ["tests"],
            },
        ]
    }
    with TestClient(api.app) as client:
        response = client.post(
            "/v1/batches",
            json=payload,
            headers={"Authorization": "Bearer test-secret-token-that-is-long-enough"},
        )
    assert response.status_code == 202
    body = response.json()
    assert body["accepted"] == 2
    assert len({task["batch_id"] for task in body["tasks"]}) == 1
    assert {task["role"] for task in body["tasks"]} == {"frontend", "qa"}
