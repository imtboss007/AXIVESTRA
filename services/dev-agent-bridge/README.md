# AXIVESTRA Developer Agent Bridge

A separate, local-first coding-agent service for AXIVESTRA. It is not part of the E20 discovery-agent execution path and does not change or enable E20 dispatch.

## What it does

1. Accepts an owner-authenticated batch of up to five independent coding tasks.
2. Queues tasks durably in SQLite.
3. Runs parallel OpenHands Software Agent SDK workers. Each task receives its own fresh repository clone and branch workspace.
4. Uses a locally hosted Ollama model by default; no hosted LLM API or paid inference service is configured.
5. Runs the repository's npm tests and production build.
6. Transfers only a validated file-change manifest into a fresh publisher checkout. The publisher does not execute agent-generated code.
7. Pushes a task branch and opens a draft pull request. It never merges, deploys or publishes a release.

The bridge provides separate role profiles: architect, frontend, backend, implementation, QA and security review. Parallel tasks use independent branches and independent pull requests; split overlapping work into non-overlapping scopes.

## Security boundaries

- The API binds to 127.0.0.1:8899 on the host by default.
- API access requires a random bearer token kept in a local Docker secret file.
- The initial repository allow-list is only imtboss007/AXIVESTRA.
- The OpenHands worker container has no GitHub token and no bridge API token.
- A separate publisher container has the GitHub token. It receives plain file artifacts, creates a new clean Git clone, and does not execute repository scripts.
- Git metadata, hooks and remotes from the agent workspace are never copied to the publisher checkout.
- Agent output is checked for unsafe paths, symlinks, oversized files and common credential formats before publication.
- Agent-created changes become draft PRs for human review. Nothing is merged or deployed automatically.
- The bridge is not intended to be exposed to the public internet.

This is a practical isolation boundary, not a substitute for independent security review. Review every generated PR and its CI results.

## Prerequisites

- Docker Desktop with Compose.
- Ollama running on the host.
- A model that supports tool calls. The example uses qwen2.5-coder:7b; available RAM/VRAM determines how many workers can run comfortably.
- A fine-grained GitHub token restricted to this repository, with Contents read/write and Pull requests read/write permissions. It is used only by the publisher container.

## Windows setup

From PowerShell:

    Copy-Item .env.example .env
    .\bootstrap.ps1
    ollama pull qwen2.5-coder:7b

Open secrets/github_token and replace the placeholder with the fine-grained token. Keep .env and secrets/ out of Git.

Start the bridge:

    docker compose up --build -d
    docker compose ps

The API health check is available at http://127.0.0.1:8899/healthz. The OpenHands workers reach Ollama through host.docker.internal; Ollama must be running and listening on the host interface accessible from Docker Desktop.

To increase or reduce parallel workers, change WORKER_CONCURRENCY in .env and recreate the worker service. Each worker loads the model, so do not set concurrency higher than local hardware can support.

## Submit independent agents in parallel

Read the generated local API token:

    $token = (Get-Content .\secrets\dev_bridge_token -Raw).Trim()
    $headers = @{ Authorization = "Bearer $token" }

Submit a batch of independent tasks:

    $body = @{
      tasks = @(
        @{
          repository = "imtboss007/AXIVESTRA"
          base_branch = "main"
          role = "frontend"
          title = "Improve mobile document intake"
          objective = "Implement the agreed mobile document intake improvements. Inspect the current component and styles first, preserve existing document routing, and add focused regression coverage."
          scope = @("src/DocumentAgentPanel.tsx", "src/styles.css", "tests")
        },
        @{
          repository = "imtboss007/AXIVESTRA"
          base_branch = "main"
          role = "backend"
          title = "Implement selected WhatsApp PDF retrieval"
          objective = "Implement secure, user-selected WhatsApp chat attachment retrieval using the existing Baileys provider. Preserve existing allow-list and user approval boundaries; do not enable background group ingestion."
          scope = @("services/estateflow-whatsapp-hub", "tests")
        },
        @{
          repository = "imtboss007/AXIVESTRA"
          base_branch = "main"
          role = "qa"
          title = "Add document synopsis regression tests"
          objective = "Inspect the existing document vault and document agent APIs, then add regression coverage for selecting multiple source documents and generating exportable synopsis content without changing the production UI."
          scope = @("services/axivestra-document-agent", "tests")
        }
      )
    } | ConvertTo-Json -Depth 8

    Invoke-RestMethod -Uri "http://127.0.0.1:8899/v1/batches" -Method Post -Headers $headers -ContentType "application/json" -Body $body

Each accepted task is handled independently. Check status:

    Invoke-RestMethod -Uri "http://127.0.0.1:8899/v1/tasks" -Headers $headers

Interactive OpenAPI docs are available at http://127.0.0.1:8899/docs.

## Statuses

- queued — waiting for a worker.
- running — OpenHands agent is working in an isolated checkout.
- agent_done — validation and artifact capture completed; waiting for publisher.
- publishing — clean checkout, GitHub branch and draft PR creation.
- pr_open — draft PR is available for review.
- failed — the task stopped; inspect its error and retained workspace.

## Operational notes

- Workers do not start until Docker Compose is running, Ollama is reachable and the selected model is pulled.
- The GitHub token is not needed for agent execution; it is required only for branch publication and draft PR creation.
- The repository must be public for the current anonymous clone stage. Private-repository checkout needs a separate read-only credential boundary.
- No existing AXIVESTRA PR is merged or modified by this service.
- This initial bridge intentionally has no E20 integration, no automatic issue-triggered dispatch, no arbitrary remote command endpoint and no automatic PR merge.


## Ready-made AXIVESTRA document-work batch

After the bridge is running, submit the five independent coding tasks prepared for the missing WhatsApp document browser and in-app Synopsis Creator:

    .\submit-axivestra-document-work.ps1

The batch contains separate WhatsApp backend, WhatsApp UI, synopsis backend, synopsis UI and security-review tasks. It creates independent branches and draft PRs. The UI/backend tasks use a documented shared API contract and may need human reconciliation if an agent finds an existing contract that differs. Review the actual source and CI results before merging any PR.
