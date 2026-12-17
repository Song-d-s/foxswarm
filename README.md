<div align="center">

<a href="https://github.com/YanisYK/foxswarm/releases/download/v1.0.0/foxswarm-launch-1080p60.mp4">
  <img src="marketing/github/readme-hero-banner.png" alt="FoxSwarm for Antigravity" width="100%" />
</a>

<br />
<br />

# FoxSwarm for Antigravity

**Adaptive multi-agent swarm, live native topology monitor, and independent Jury verification bundled in one self-contained Antigravity plugin.**

<p>
  <a href="https://github.com/YanisYK/foxswarm/releases/download/v1.0.0/foxswarm-launch-1080p60.mp4">
    <img src="https://img.shields.io/badge/Launch%20Film-36s%20%C2%B7%201080p%2060fps-F5A623?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch 36s Launch Film" />
  </a>
  <a href="https://github.com/YanisYK/foxswarm/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/YanisYK/foxswarm/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-5FB878?style=for-the-badge" alt="MIT License" />
  </a>
  <img src="https://img.shields.io/badge/Antigravity-Plugin%20v1.0.0-181A1F?style=for-the-badge" alt="Antigravity Plugin v1.0.0" />
</p>

[Watch 36s Launch Film (1080p 60fps)](https://github.com/YanisYK/foxswarm/releases/download/v1.0.0/foxswarm-launch-1080p60.mp4) · [Quick Start](#quick-start) · [How It Works](#how-it-works) · [Side Panel](#native-four-tab-side-panel) · [Development](#architecture--development)

</div>

---

## From First Draft to Verified Output

Single-pass AI outputs often look clean at first glance while hiding edge-case bugs, broken keyboard navigation, or layout defects. Type `/foxswarm` on any coding, UI/UX, video, 3D, game, or research task: FoxSwarm sharpens your prompt, dispatches **2 to 50+ parallel specialists** across disjoint scopes, verifies real artifacts with **0-token local probes**, grades the result across **Engineering, Design, and Polish** via an independent Jury, and automatically patches blockers before delivery.

<p align="center">
  <img src="marketing/twitter/01-raw-prompt-vs-foxswarm.png" alt="First pass scores 81/100. FoxSwarm ships 96." width="100%" />
</p>

---

## Native Four-Tab Side Panel

Zero black-box spinners. Every swarm run streams live into Antigravity's native side panel (`Overview`, `Members`, `Graph`, `Jury`) and full-screen MCP App:

- **Live Dynamic Island**: Centered floating status pill with a spinning emerald progress halo, active specialist count, animated fox paw steps, and 1-click jump to the active agent chat.
- **Members Directory**: Filterable roster (`All`, `Active`, `Done`, `Inactive`) organized in compact wave accordions (`Prep`, `Group 1`, `Champion`, `Jury`).
- **Interactive Graph (`Steps` and `Network`)**: Switch between 4-lane pipeline flow with dashed amber revision loops and a radial hub-and-spoke network map (with automatic clustering for large swarms), complete with a step-by-step replay scrubber.
- **Independent Jury Verdict**: Real `Engineering`, `Design`, and `Polish` sub-scores, phase duration breakdown (`Prep`, `Builders`, `Integrator`, `Jury`, `Improver`), expandable judge cards, and blocking issue tracking.

<p align="center">
  <img src="marketing/github/four-tabs-overview.png" alt="FoxSwarm Four Native Side Panel Tabs: Overview, Members, Graph, Jury" width="100%" />
</p>

### Watch Every Handoff Live

Follow parallel specialist tracks, handoff counters, revision loops, and 12 animated pixel mascots in real time.

<p align="center">
  <img src="marketing/twitter/02-live-graph-and-mascots.png" alt="Live Steps and Network Graph with Dynamic Island and Animated Mascots" width="100%" />
</p>

### Judged Before You Ship

Before any judge spends tokens, deterministic local probes check syntax, JSON validity, secrets, dash hygiene, visual artifacts, optional headless Playwright browser health, and optional FFmpeg `-14 LUFS` media loudness. Non-destructive Git tree checkpoints (and local backups outside Git repositories) ensure automatic rollback on regressions.

<p align="center">
  <img src="marketing/twitter/03-independent-jury-verdict.png" alt="Independent Jury Verdict: 81 to 96/100 with 0-Token Preflight" width="100%" />
</p>

---

## How It Works

```mermaid
flowchart LR
    P["/foxswarm Raw Prompt"] --> S1["Stage 1: Reframe + Sharpen"]
    S1 --> S2["Stage 2: 2 to 50+ Parallel Specialists"]
    S2 --> G["8-10 Group Synthesis + Lead Integrator"]
    G --> PR["0-Token Local Preflight Probes"]
    PR --> J["Independent Jury (Engineering · Design · Polish)"]
    J -- "Blockers Found (e.g. 81/100)" --> R["Surgical Self-Correction Loop"]
    R --> PR
    J -- "Verified (e.g. 96/100 · 0 Blockers)" --> OUT["Safe Git Checkpoint Kept & Delivered"]
```

### Core Capabilities

1. **Built-In Reframe + Sharpen Stage (inspired by [@poteto](https://github.com/poteto))**: Before dispatching workers, Stage 1 applies the `/reframe` and `/sharpen` prompt-engineering workflow (originally created by Lauren Tan / `@poteto` in `pstack` and `poteto/noodle`), surfacing exact domain vocabulary, raw source materials, and objective external verification criteria so sub-agents execute deeper, not just bigger.
2. **Unbounded Adaptive Parallel Scaling**: Automatically selects 2 to 3 agents for targeted fixes, 4 to 8 for features, or scales to 20 to 50+ parallel specialists with hierarchical 8-10 group synthesis so lead integration never truncates.
3. **Direct Disjoint Parallel Builders**: Detects multi-file workspace tasks and assigns disjoint `owned_scope` modules with explicit `shared_contracts`, minimizing merge conflicts and round-trip latency.
4. **Plain-Text Contractor Memos**: Every sub-agent receives clean structured briefs with explicit ownership boundaries and `DON'T / INSTEAD / BECAUSE` constraints rather than noisy JSON dumps.
5. **Live Mid-Run Steering**: Follow-up messages sent in the chat while a run is active are detected automatically and injected directly into synthesis and revision rounds.
6. **Zero-Config Portability**: Dynamically discovers installed global, plugin, and project-local skills (including community skill suites) and MCP servers with zero hardcoded paths. Runtime history and lessons are stored under `~/.gemini/foxswarm/`.

---

## Quick Start

### Prerequisites

- [Google Antigravity](https://antigravity.google) with plugins enabled
- Node.js `>= 20` (for the sidecar monitor and MCP App server)
- Python `>= 3.10` (for the FoxSwarm workflow orchestrator)

### Installation

1. Clone FoxSwarm into your Antigravity plugins directory:

```bash
git clone https://github.com/YanisYK/foxswarm.git ~/.gemini/config/plugins/foxswarm
cd ~/.gemini/config/plugins/foxswarm
npm install
```

2. Restart Antigravity (or reload plugins in the Plugins Manager) and verify **FoxSwarm** is enabled.
3. Start your first swarm directly from any conversation:

```text
/foxswarm Build a responsive pricing section with live currency toggle and full keyboard navigation
```

Or request an explicit number of parallel specialists:

```text
/foxswarm Use 16 parallel agents to refactor the API layer, frontend store, and test suite
```

Click the **Open FoxSwarm** link emitted at launch (or open **FoxSwarm** from the side panel / sidebar) to follow every agent live.

---

## Optional Ecosystem Accelerators

FoxSwarm works completely out of the box with **zero external dependencies**. Whenever any of the optional skills or MCP servers below are installed in your Antigravity environment, FoxSwarm discovers and leverages them automatically:

| Domain | Optional Skills / MCPs Auto-Detected |
| --- | --- |
| **UI, Design & Motion** | `mobbin`, `60fps` (`library`), `21st-ui`, `figma`, `playwright`, `chrome-devtools`, `better-ui` |
| **Large Codebases & Docs** | `codegraph`, `graphify`, `context7`, `sonarqube` |
| **Video & Audio** | `ffmpeg-skill`, `remotion`, `hyperframes`, `elevenlabs`, `google-flow` |
| **3D, CAD & Games** | `blender`, `cad`, `openscad`, `orcaslicer`, `godot-mcp`, `threejs-*`, `game-feel` |

---

## Architecture & Development

```text
foxswarm/
├── plugin.json                  # Antigravity plugin manifest
├── mcp_config.json              # Full-screen global MCP App server config
├── assets/                      # Brand logo & 12 animated WebP/WebM pixel mascots
├── skills/foxswarm/             # /foxswarm skill, Python orchestrator & studio profiles
├── sidecars/foxswarm/           # Native Antigravity Aux Pane HTTP/SSE server
├── mcp/                         # Full-screen MCP App server
├── shared/                      # Shared read-only run & transcript engine
├── ui/                          # Zero-framework UI sources & single-file bundle builder
├── tests/                       # Automated Node.js unit & invariant test suite
└── marketing/                   # Launch visuals (GitHub & X/Twitter kit)
```

### Build & Test Locally

```bash
# Install MCP dependencies
npm install

# Rebuild the bundled sidecar & MCP App UI (requires Bun or Node)
node ui/build_ui.mjs

# Run Node.js backend & UI invariant tests
node --test tests/backend_core.test.mjs

# Run Python orchestrator, Jury & hygiene test suite (39 tests)
python skills/foxswarm/scripts/test_foxswarm.py
```

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## Credits & Acknowledgements

- **Prompt Reframing & Sharpening (`/reframe`, `/sharpen`)**: Inspired by [Lauren Tan (`@poteto`)](https://github.com/poteto) and her open-source work on [poteto/noodle](https://github.com/poteto/noodle) and the `pstack` skills collection (`cursor/plugins`). FoxSwarm embeds the Reframe + Sharpen discipline directly into Stage 1 and automatically discovers compatible local skills installed in your Antigravity environment.
- **Open-Source Ecosystem**: Works seamlessly alongside community skills and MCP servers (`playwright`, `context7`, `mobbin`, `60fps`, `remotion`, `blender`, `sonarqube`, and more) with zero required dependencies.

---

## License

MIT. See [LICENSE](LICENSE).
