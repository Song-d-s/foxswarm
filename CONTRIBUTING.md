# Contributing to FoxSwarm

Thank you for contributing to FoxSwarm.

## Local Setup

```bash
git clone https://github.com/YanisYK/foxswarm.git
cd foxswarm
npm install
```

## Development Workflow

1. Edit UI sources under `ui/` (`shell.html`, `styles.css`, `app.js`, `graph.js`) or shared backend code under `shared/backend_core.mjs`.
2. Rebuild the bundled single-file UI after any change under `ui/`:

```bash
node ui/build_ui.mjs
```

3. Run all automated checks before opening a pull request:

```bash
node --test tests/backend_core.test.mjs
python skills/foxswarm/scripts/test_foxswarm.py
```

## Guidelines

- Keep `skills/foxswarm/` zero-dependency and portable across Windows, macOS, and Linux (never hardcode user paths or machine-specific directories).
- Preserve all static UI and bundle invariants verified by `tests/backend_core.test.mjs`.
- Use standard punctuation (`:`, `,`, `.`, `·`, or `-`) with zero em-dashes or en-dashes in UI copy, logs, and documentation.
- Keep pull requests focused and include verification output in the PR description.
