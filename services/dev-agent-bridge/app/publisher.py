from __future__ import annotations

import asyncio
import base64
import json
import os
import shutil
import subprocess
from pathlib import Path, PurePosixPath
from typing import Any

import httpx

from app import store

WORKSPACES = Path(os.getenv("WORKSPACES_PATH", "/workspaces"))
ARTIFACTS = WORKSPACES / "_artifacts"
PUBLISH_ROOT = WORKSPACES / "_publish"
GITHUB_API = "https://api.github.com"


def _run(command: list[str], cwd: Path | None = None, timeout: int = 600, env: dict | None = None) -> str:
    result = subprocess.run(
        command,
        cwd=str(cwd) if cwd else None,
        env=env,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        timeout=timeout,
        check=False,
    )
    if result.returncode:
        raise RuntimeError(f"Git publication command failed ({result.returncode}): {' '.join(command)}\n{result.stdout[-8000:]}")
    return result.stdout[-8000:]


def _token() -> str:
    path = Path(os.getenv("GITHUB_TOKEN_FILE", "/run/secrets/github_token"))
    token = path.read_text(encoding="utf-8").strip()
    if len(token) < 20:
        raise RuntimeError("GitHub publisher token is missing or invalid.")
    return token


def _read_manifest(task: dict[str, Any]) -> tuple[dict[str, Any], Path]:
    artifact = (ARTIFACTS / task["task_id"]).resolve()
    if not artifact.is_relative_to(ARTIFACTS.resolve()):
        raise RuntimeError("Artifact path escaped its configured root.")
    manifest_path = artifact / "manifest.json"
    if not manifest_path.is_file() or manifest_path.is_symlink():
        raise RuntimeError("Agent artifact manifest is missing or unsafe.")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("task_id") != task["task_id"] or manifest.get("repository") != task["repository"]:
        raise RuntimeError("Artifact identity does not match the queued task.")
    if manifest.get("base_sha") != task.get("base_sha"):
        raise RuntimeError("Artifact base commit does not match the queued task.")
    if not manifest.get("changed") and not manifest.get("deleted"):
        raise RuntimeError("Artifact contains no changes.")
    return manifest, artifact / "files"


def _path(value: str) -> PurePosixPath:
    path = PurePosixPath(value)
    if path.is_absolute() or not value or any(part in {"", ".", ".."} for part in path.parts):
        raise RuntimeError(f"Unsafe artifact path: {value!r}")
    if path.parts[0] == ".git":
        raise RuntimeError("Git metadata may not be transferred from an agent workspace.")
    return path


def _copy_artifact(manifest: dict[str, Any], files_dir: Path, target: Path) -> None:
    for raw in manifest["deleted"]:
        relative = _path(raw)
        destination = target.joinpath(*relative.parts)
        if destination.is_symlink():
            raise RuntimeError(f"Refusing to delete a symlink in the publisher checkout: {raw}")
        if destination.exists():
            if not destination.is_file():
                raise RuntimeError(f"Refusing to delete a non-file path: {raw}")
            destination.unlink()

    for raw in manifest["changed"]:
        relative = _path(raw)
        source = files_dir.joinpath(*relative.parts)
        if not source.is_file() or source.is_symlink():
            raise RuntimeError(f"Artifact file is missing or unsafe: {raw}")
        destination = target.joinpath(*relative.parts)
        cursor = target
        for part in relative.parts[:-1]:
            cursor = cursor / part
            if cursor.is_symlink():
                raise RuntimeError(f"Publisher target contains a symlink: {raw}")
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)


def _pull_request(task: dict[str, Any], branch: str, validation: str, token: str) -> str:
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    body = (
        "## Automated developer-agent change\n\n"
        f"**Role:** {task['role']}\n"
        f"**Task ID:** {task['task_id']}\n\n"
        f"### Objective\n{task['objective']}\n\n"
        "### Validation executed before publication\n"
        f"{validation}\n\n"
        "### Review boundary\n"
        "- Agent output was copied into a fresh Git checkout; agent Git metadata and hooks were not transferred.\n"
        "- No automatic merge, deployment or release. Human review is required.\n"
    )
    response = httpx.post(
        f"{GITHUB_API}/repos/{task['repository']}/pulls",
        headers=headers,
        json={
            "title": f"[Agent] {task['title']}"[:250],
            "head": branch,
            "base": task["base_branch"],
            "body": body,
            "draft": True,
        },
        timeout=30,
    )
    if response.status_code == 422:
        raise RuntimeError("GitHub refused pull-request creation: " + response.text[:1500])
    response.raise_for_status()
    return response.json()["html_url"]


def publish_task(task: dict[str, Any]) -> None:
    task_id = task["task_id"]
    checkout = PUBLISH_ROOT / task_id
    try:
        manifest, files_dir = _read_manifest(task)
        PUBLISH_ROOT.mkdir(parents=True, exist_ok=True)
        if checkout.exists():
            shutil.rmtree(checkout)
        _run(
            ["git", "clone", "--no-checkout", f"https://github.com/{task['repository']}.git", str(checkout)]
        )
        _run(["git", "checkout", "--detach", task["base_sha"]], cwd=checkout)
        branch = f"agent/{task_id}"
        _run(["git", "checkout", "-b", branch], cwd=checkout)
        _copy_artifact(manifest, files_dir, checkout)

        _run(["git", "add", "-A"], cwd=checkout)
        _run(["git", "diff", "--cached", "--check"], cwd=checkout)
        changed = _run(["git", "diff", "--cached", "--name-only"], cwd=checkout).strip()
        if not changed:
            raise RuntimeError("No publishable changes remained after applying the artifact.")
        _run(
            ["git", "-c", "core.hooksPath=/dev/null", "commit", "-m", f"Agent task: {task['title'][:100]}"],
            cwd=checkout,
        )

        token = _token()
        push_env = os.environ.copy()
        push_env["GIT_CONFIG_COUNT"] = "1"
        push_env["GIT_CONFIG_KEY_0"] = "http.extraheader"
        push_env["GIT_CONFIG_VALUE_0"] = "AUTHORIZATION: basic " + base64.b64encode(
            f"x-access-token:{token}".encode()
        ).decode()
        _run(["git", "push", "origin", branch], cwd=checkout, env=push_env)
        pull_request = _pull_request(task, branch, task.get("validation_summary") or "Agent validation completed.", token)
        store.update_task(
            task_id,
            status="pr_open",
            branch_name=branch,
            pull_request_url=pull_request,
            error=None,
        )
    except Exception as exc:
        store.update_task(task_id, status="failed", error=str(exc)[:6000])


async def _consume(worker_number: int) -> None:
    worker_id = f"{os.getenv('HOSTNAME', 'publisher')}-{worker_number}"
    while True:
        task = store.claim_publish_task(worker_id)
        if task is None:
            await asyncio.sleep(float(os.getenv("QUEUE_POLL_SECONDS", "3")))
            continue
        await asyncio.to_thread(publish_task, task)


async def main() -> None:
    store.init_store()
    concurrency = max(1, min(int(os.getenv("PUBLISHER_CONCURRENCY", "1")), 5))
    await asyncio.gather(*(_consume(index + 1) for index in range(concurrency)))


if __name__ == "__main__":
    asyncio.run(main())
