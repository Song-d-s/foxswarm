# Changelog

All notable changes to FoxSwarm will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-17

### Added

- **3-Stage Multi-Agent Orchestration (`/foxswarm`)**:
  - **Stage 1 (Reframe & Sharpen)**: Embedded prompt reframing and sharpening discipline inspired by Lauren Tan ([@poteto](https://github.com/poteto), `pstack` and `poteto/noodle`) to establish domain vocabulary, source references, disjoint module boundaries, and objective acceptance criteria before dispatching workers.
  - **Stage 2 (Parallel Specialists)**: Adaptive parallel scaling from 2 to 50+ specialists with disjoint `owned_scope` modules, explicit `shared_contracts`, plain-text contractor memos (`DON'T / INSTEAD / BECAUSE`), hierarchical 8-10 group synthesis, Lead Integrator handoff, and live mid-run steering from chat follow-ups.
  - **Stage 3 (0-Token Preflight & Independent Jury)**: Deterministic local preflight probes (syntax, JSON validation, secret scanning, typography/dash hygiene, visual artifact verification, optional headless Playwright browser health, and optional FFmpeg `-14 LUFS` loudness checks) paired with an independent Jury scoring **Engineering**, **Design**, and **Polish**, surgical self-correction rounds, and non-destructive Git tree checkpoints (plus local backups outside Git repositories).
- **Native Antigravity Live Monitor (Sidecar Aux Pane & MCP App)**:
  - Native Antigravity Aux Pane Sidecar (`sidecars/foxswarm/main.mjs`) preloading the zero-framework HTML/CSS/JS shell and 12 animated WebP/WebM pixel mascots in memory for sub-30 ms cold open, exposing read-only JSON routes (`/api/health`, `/api/runs`, `/api/run`, `/api/chat`, `/api/artifact`, `/api/prefs`) with ETag change detection and a `--standalone` local preview mode.
  - Full-screen global MCP App server (`mcp/foxswarm_app_server.mjs`) serving the offline `ui://foxswarm/app.html` (`text/html;profile=mcp-app`) resource, `open_foxswarm` entrypoint, and read-only app-only tools (`foxswarm_list_runs`, `foxswarm_get_run`, `foxswarm_get_chat`, `foxswarm_get_artifact`, `foxswarm_prefs`).
  - Four-tab dashboard (`Overview`, `Members`, `Graph`, `Jury`) featuring live run status telemetry, wave-grouped agent rosters with direct transcript links, interactive `Steps` and `Network` topology views with a replay scrubber, and structured Jury scorecards.
- **Zero-Config Portability & Verification**:
  - Dynamic discovery of installed global, plugin, and project-local Antigravity skills and MCP servers with zero hardcoded paths and local runtime history under `~/.gemini/foxswarm/`.
  - Automated Node.js backend and UI invariant test suite (`tests/backend_core.test.mjs`) and Python orchestrator, Jury, and hygiene test suite (`skills/foxswarm/scripts/test_foxswarm.py`).
  - MIT license, launch visual kit, and initial open-source repository documentation.

[Unreleased]: https://github.com/YanisYK/foxswarm/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/YanisYK/foxswarm/releases/tag/v1.0.0
