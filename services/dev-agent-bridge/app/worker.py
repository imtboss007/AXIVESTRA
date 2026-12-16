from __future__ import annotations

import asyncio
import json
import os
import re
import shutil
import subprocess
import uuid
from pathlib import Path, PurePosixPath
from typing import Any

from pydantic import SecretStr

from app import store

WORKSPACES = Path(os.getenv("WORKSPACES_PATH", "/workspaces"))
ARTIFACTS = WORKSPACES / "_artifacts"

ROLE_GUIDANCE = {
    "architect": "Act as the solution architect. Inspect the repository, identify the smallest safe implementation plan, then implement it and document key decisions.",
    "frontend": "Act as a senior frontend engineer. Prioritise interaction clarity, responsive layouts, accessibility, visual hierarchy and the existing design system.",
    "backend": "Act as a senior backend engineer. Prioritise API contracts, data integrity, isolation, error handling, observability and backwards compatibility.",
    "implementation": "Act as a senior full-stack engineer. Implement the requested outcome end to end, following established repository conventions.",
    "qa": "Act as a QA automation engineer. Reproduce the requested behaviour, add focused regression tests and fix defects within the stated scope.",
    "security_review": "Act as an application security engineer. Inspect authorization, tenant isolation, secret handling, injection, unsafe file access and failure-open paths. Fix confirmed defects and add regression tests.",
}

SECRET_PATTERNS = [
    re.compile(r"gh[pousr]_[A-Za-z0-9_]{20,}"),
    re.compile(r"github_pat_[A-Za-z0-9_]{20,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"-----BEGIN (?:RSA|OPENSSH|EC) PRIVATE KEY-----"),
]


def _run(command: list[str], cwd: Path | None = None, timeout: int = 1800, env: dict | None = None) -> str:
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
        raise RuntimeError(f"Command failed ({result.returncode}): {' '.join(command)}\n{result.stdout[-12000:]}")
    return result.stdout[-12000:]


def _prompt(task: dict[str, Any]) -> str:
    scope = "\n".join(f"- {item}" for item in task["scope"]) or "- Use the smallest coherent set of files."
    return f"""
You are the {task['role']} specialist in AXIVESTRA's isolated developer-agent team.

ROLE GUIDANCE
{ROLE_GUIDANCE[task['role']]}

TASK
Title: {task['title']}
Objective:
{task['objective']}

SCOPE
{scope}

ENGINEERING RULES
- Inspect existing code, architecture and tests before editing. Preserve established behaviour and backwards compatibility.
- Work only inside the checked-out repository. Do not inspect parent folders, sibling workspaces, home directories or operating-system files.
- Add or update regression tests. Run relevant tests and build commands.
- Never read, print, copy or search for credentials, environment secrets, SSH keys, browser profiles or files outside this repository.
- Never modify production infrastructure, hosted databases, repository secrets, release settings, branch protections or deployment credentials.
- Never merge a pull request, deploy, publish a release or activate AXIVESTRA E20 discovery-agent dispatch.
- Do not add paid services, paid APIs or dependencies requiring a paid plan. Prefer permissively licensed open-source software.
- Do not claim a test passed unless you ran it and saw it pass. Do not invent data, screenshots, counts or validation results.
- Do not create or commit .env files, credentials, access tokens, private keys or generated build artefacts.
- Do not alter Git remotes, Git hooks, Git configuration, or commit/push changes yourself. The bridge handles publication separately.
- Finish with a concise summary of changes, files touched and tests actually executed.
"""


def _create_agent_conversation(workspace: Path, task: dict[str, Any]) -> None:
    # The worker container has no GitHub token or bridge API secret mounted.
    from openhands.sdk import Agent, Conversation, LLM, Tool
    from openhands.tools.file_editor import FileEditorTool
    from openhands.tools.task_tracker import TaskTrackerTool
    from openhands.tools.terminal import TerminalTool

    llm = LLM(
        usage_id=f"axivestra-{task['task_id']}",
        model=os.getenv("LLM_MODEL", "ollama_chat/qwen2.5-coder:7b"),
        base_url=os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434"),
        api_key=SecretStr(os.getenv("LLM_API_KEY", "ollama")),
    )
    agent = Agent(
        llm=llm,
        tools=[
            Tool(name=TerminalTool.name),
            Tool(name=FileEditorTool.name),
            Tool(name=TaskTrackerTool.name),
        ],
    )
    conversation = Conversation(
        agent=agent,
        workspace=str(workspace),
        max_iteration_per_run=int(os.getenv("MAX_AGENT_ITERATIONS", "60")),
        stuck_detection=True,
    )
    conversation.send_message(_prompt(task))
    conversation.run()


def _run_repository_checks(workspace: Path) -> str:
    package = workspace / "package.json"
    if not package.exists():
        return "No package.json detected; no default Node.js validation was run."
    env = os.environ.copy()
    env.pop("GITHUB_TOKEN", None)
    env["ELECTRON_SKIP_BINARY_DOWNLOAD"] = "1"
    output = []
    if (workspace / "package-lock.json").exists():
        output.append(_run(["npm", "ci", "--no-audit", "--no-fund"], cwd=workspace, timeout=1800, env=env))
    output.append(_run(["npm", "test"], cwd=workspace, timeout=1800, env=env))
    output.append(_run(["npm", "run", "build"], cwd=workspace, timeout=1800, env=env))
    return "\n".join(output)[-10000:]


def _safe_relative_path(raw: str) -> PurePosixPath:
    path = PurePosixPath(raw)
    if path.is_absolute() or not raw or any(part in {"", ".", ".."} for part in path.parts):
        raise RuntimeError(f"Unsafe changed path rejected: {raw!r}")
    if path.parts[0] == ".git":
        raise RuntimeError("Agent changes to Git metadata are not publishable.")
    lowered = raw.lower()
    if (
        lowered == ".env"
        or lowered.endswith("/.env")
        or lowered.startswith("secrets/")
        or lowered.endswith((".pem", ".key", ".p12", ".pfx"))
        or "id_rsa" in lowered
    ):
        raise RuntimeError(f"Sensitive path rejected: {raw}")
    return path


def _snapshot_changes(task: dict[str, Any], workspace: Path, base_sha: str) -> str:
    diff = _run(["git", "diff", "--name-only", "-z", base_sha], cwd=workspace, timeout=120)
    untracked = _run(["git", "ls-files", "--others", "--exclude-standard", "-z"], cwd=workspace, timeout=120)
    paths = sorted({item for item in (diff + "\0" + untracked).split("\0") if item})
    if not paths:
        raise RuntimeError("Agent completed without producing repository changes.")

    artifact = ARTIFACTS / task["task_id"]
    files_dir = artifact / "files"
    if artifact.exists():
        shutil.rmtree(artifact)
    files_dir.mkdir(parents=True, exist_ok=True)

    root = workspace.resolve()
    changed: list[str] = []
    deleted: list[str] = []
    for raw in paths:
        relative = _safe_relative_path(raw)
        source = workspace.joinpath(*relative.parts)
        cursor = workspace
        for part in relative.parts:
            cursor = cursor / part
            if cursor.is_symlink():
                raise RuntimeError(f"Symbolic links are not accepted in agent output: {raw}")
        resolved = source.resolve(strict=False)
        if not resolved.is_relative_to(root):
            raise RuntimeError(f"Changed path escaped the repository: {raw}")
        if not source.exists():
            deleted.append(relative.as_posix())
            continue
        if not source.is_file():
            raise RuntimeError(f"Only regular files can be transferred to the publisher: {raw}")
        data = source.read_bytes()
        if len(data) > 20 * 1024 * 1024:
            raise RuntimeError(f"Refusing to publish a file larger than 20 MiB: {raw}")
        sample = data[:2_000_000].decode("utf-8", errors="ignore")
        if any(pattern.search(sample) for pattern in SECRET_PATTERNS):
            raise RuntimeError(f"Potential credential material detected in: {raw}")
        destination = files_dir.joinpath(*relative.parts)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
        changed.append(relative.as_posix())

    manifest = {
        "task_id": task["task_id"],
        "repository": task["repository"],
        "base_branch": task["base_branch"],
        "base_sha": base_sha,
        "changed": changed,
        "deleted": deleted,
    }
    (artifact / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return f"Captured {len(changed)} changed files and {len(deleted)} deletions into a clean publication artifact."


def run_task(task: dict[str, Any]) -> None:
    task_id = task["task_id"]
    WORKSPACES.mkdir(parents=True, exist_ok=True)
    workspace = WORKSPACES / task_id
    try:
        if workspace.exists():
            shutil.rmtree(workspace)
        _run(
            [
                "git", "clone", "--depth", "1", "--branch", task["base_branch"],
                f"https://github.com/{task['repository']}.git", str(workspace),
            ],
            timeout=600,
        )
        base_sha = _run(["git", "rev-parse", "HEAD"], cwd=workspace).strip()
        _create_agent_conversation(workspace, task)
        validation = _run_repository_checks(workspace)
        summary = _snapshot_changes(task, workspace, base_sha)
        store.update_task(
            task_id,
            status="agent_done",
            base_sha=base_sha,
            branch_name=f"agent/{task_id}",
            validation_summary=(summary + "\n" + validation)[-8000:],
            error=None,
        )
    except Exception as exc:
        store.update_task(task_id, status="failed", error=str(exc)[:6000])


async def _consume(worker_number: int) -> None:
    worker_id = f"{os.getenv('HOSTNAME', 'agent-worker')}-{worker_number}"
    while True:
        task = store.claim_task(worker_id)
        if task is None:
            await asyncio.sleep(float(os.getenv("QUEUE_POLL_SECONDS", "3")))
            continue
        await asyncio.to_thread(run_task, task)


async def main() -> None:
    store.init_store()
    concurrency = max(1, min(int(os.getenv("WORKER_CONCURRENCY", "1")), 5))
    await asyncio.gather(*(_consume(index + 1) for index in range(concurrency)))


if __name__ == "__main__":
    asyncio.run(main())
