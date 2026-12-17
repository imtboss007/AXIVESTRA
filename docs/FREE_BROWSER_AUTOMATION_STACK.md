# AXIVESTRA — Free Browser Automation and Agent Stack

**Review date:** 9 December 2026  
**Purpose:** Replace TinyFish-dependent browser automation with self-hostable/open-source tools and GitHub-native workflows. No paid browser service is required for the AXIVESTRA test/build pipeline.

## Executive decision

**For AXIVESTRA CI, use GitHub Actions + the existing Playwright test suite.** This is already integrated in the repository, deterministic, and now triggers on the AXIVESTRA fix branches. It runs the web build, desktop/mobile browser tests, Windows installer and Android APK on GitHub standard runners. The repository is public; GitHub documents standard hosted runner use as free and unlimited for public repositories. The current run is recorded in the PR and Actions links below. No TinyFish, Browserbase, paid proxy, or AI-browser API is needed.

**For future natural-language browser tasks, prefer the user's existing sources first:**
1. **Playwright** — deterministic automation and acceptance tests. Already a dev dependency in AXIVESTRA.
2. **Microsoft Playwright MCP** — Apache-2.0 MCP wrapper around Playwright. It gives agents structured accessibility snapshots and browser operations. It is a tool server, not an autonomous agent; pair it with an agent client only when needed.
3. **Browser Use** — MIT Python browser agent. Current repository README describes a persistent Python REPL + Chrome DevTools Protocol, running with a local or hosted LLM. Use its local-browser path and a local model to avoid cloud charges where a suitable host exists.
4. **OpenHands** — MIT, self-hosted developer agent/control centre. Appropriate for code maintenance, issue-driven engineering and automation orchestration; not a replacement for deterministic Playwright tests.

## Additional open-source alternatives verified for this evaluation

| Project | Canonical repository | Licence | What it adds | Free/self-hosted boundary | AXIVESTRA decision |
|---|---|---|---|---|---|
| agent-browser | https://github.com/vercel-labs/agent-browser | Apache-2.0 | Rust CLI + MCP server, persistent browser session, accessibility-tree snapshots and element references; agent acts through shell commands | Open-source CLI can drive local Chrome for Testing or attach via CDP; no hosted account required for local use. Building from source has current Node/Rust toolchain requirements; prebuilt npm binary is the simpler path. | **Best optional next tool** for coding-agent browser workflows where compact CLI interaction is useful; not needed for release CI. |
| Steel Browser | https://github.com/steel-dev/steel-browser | Apache-2.0 | Self-hosted browser API, sessions, cookies/local storage persistence, Playwright/Puppeteer/Selenium control, debugging UI and optional command API | Docker/local self-host is free code; Steel Cloud is a separate hosted service. README warns local ports 3000 and 9223 have no authentication by default; never expose them publicly without a secure proxy/auth boundary. Commands API is experimental and disabled by default. | **Advanced optional browser infrastructure** when multiple agents/users need managed persistent sessions; more operations than this project currently needs. |
| Stagehand | https://github.com/browserbase/stagehand | MIT | Natural-language act/observe/extract alongside Playwright selectors, schemas and code-level control | Local browser can run without Browserbase hosting, but model inference still needs a configured provider/model. Hosted Browserbase MCP requires an account/API key and is not the free path. | **Promising future agent layer** if natural-language actions plus deterministic Playwright are required. Keep model choice/local-model compatibility as an explicit gate. |
| Skyvern | https://github.com/skyvern-ai/skyvern | AGPL-3.0 | Full browser workflow automation using page structure and vision/LLM approaches; self-hostable with workflow/API surface | Open-source self-host is available, but requires services, browser runtime and model/provider configuration. Hosted managed product is separate. | **Powerful but heavy**. Do not embed in AXIVESTRA's proprietary runtime without AGPL/legal review. Evaluate as an isolated tool only for complex multi-step browser workflows. |

## Feature comparison

| Need | Preferred tool | Why |
|---|---|---|
| Repeatable UI regression | Playwright Test | Deterministic selectors, assertions, Chromium and mobile viewport projects; already in package.json. |
| Run browser tests/build installers without a developer PC | GitHub Actions | Hosted Ubuntu/Windows runners; public-repository standard runners are free and unlimited under GitHub's documented policy. |
| Let an agent inspect and operate a web UI | Playwright MCP or agent-browser | Accessibility-tree driven interaction; less screenshot-heavy than vision-only browser services. |
| Natural-language browser task automation | Browser Use or Stagehand | Agent reasoning over local browser control; model/provider remains a separate cost/security choice. |
| Persistent multi-agent browser sessions | Steel Browser | Self-hosted browser session server with state persistence and Playwright connections. |
| Complex multi-step enterprise browser workflows | Skyvern | Full workflow agent surface, but infrastructure and AGPL obligations make it a separate evaluation. |
| Coding and repository maintenance | OpenHands | Self-hosted developer agent; keep sandbox, secrets and write permissions restricted. |

## Implementation applied in AXIVESTRA

- Kept existing `@playwright/test` and existing Playwright browser specs. No additional browser automation package was installed.
- Updated `.github/workflows/axivestra-stacked-validation.yml` so pushes to `fix/axivestra-*` trigger the same full stacked validation as the existing feature branches.
- Added `docs/axivestra-*` as valid PR base targets for this workflow.
- The workflow already runs npm regression, production build, Playwright desktop/mobile acceptance, Windows NSIS EXE packaging and Android debug APK packaging. No duplicate CI workflow was created.
- The automatic run for commit `878a55f8279b4a8870ba773fb92f227d425da377` is:
  https://github.com/imtboss007/AXIVESTRA/actions/runs/48313587911
- The first checks passed: full root regression suite and production web build. Browser acceptance and installer jobs were still executing when this document was written; their final status must be taken from the live run, not inferred.

## Free operation, device and security boundaries

- GitHub standard hosted runners for a public repository are documented as free and unlimited. Artifact retention/storage and use of larger runners can have different limits/charges; this workflow uses standard Ubuntu and Windows labels.
- An open-source repository does not make LLM inference, proxy networks, browser hosting, model downloads, or cloud execution free. Local Browser Use/Stagehand/Skyvern still needs suitable compute and a model runtime/provider.
- The user's Android-only environment is not a practical host for a full desktop Chromium + Docker + large local LLM stack. Use GitHub Actions for AXIVESTRA builds/tests rather than requiring the user to provision a PC or cloud VM.
- Browser automation must use only authorised sites and accounts. Never use it to evade access controls, CAPTCHAs, bot defenses or provider terms. Use allow-lists, least-privilege tokens, per-task confirmation for writes, secret redaction and audit logs.
- Do not automate payments, deployments, repository merges, external messages or destructive actions without explicit authorisation.

## Sources checked

- Playwright: https://github.com/microsoft/playwright
- Playwright MCP: https://github.com/microsoft/playwright-mcp
- Browser Use: https://github.com/browser-use/browser-use
- OpenHands: https://github.com/OpenHands/OpenHands
- agent-browser: https://github.com/vercel-labs/agent-browser
- Steel Browser: https://github.com/steel-dev/steel-browser
- Stagehand: https://github.com/browserbase/stagehand
- Skyvern: https://github.com/skyvern-ai/skyvern
- GitHub Actions billing: https://docs.github.com/en/actions/concepts/billing-and-usage
- GitHub standard runner selection: https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job

## Final recommendation

Do not pay TinyFish for AXIVESTRA CI. Use the existing GitHub Actions + Playwright path now. Keep Browser Use and OpenHands as user-supplied agent tools; add agent-browser as the lean optional CLI/MCP candidate. Evaluate Steel only if multi-session browser infrastructure becomes necessary. Stagehand and Skyvern remain optional, not mandatory dependencies.
