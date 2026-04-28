---
id: T0004
milestone: M00
status: backlog
created: 2026-04-28
files:
  edit:
    - .dependency-cruiser.cjs
    - package.json
    - .github/workflows/lint.yml
  read:
    - ARCHITECTURE.md
    - PRD.md
---

# T0004 — dependency-cruiser config

## Goal

Install `dependency-cruiser` and configure it to enforce the import-direction rules from `ARCHITECTURE.md`. Wire it into CI so any commit violating the import graph fails build.

## Files I will edit

- `.dependency-cruiser.cjs` — config, encoding the rules from ARCHITECTURE.md.
- `package.json` — add `dependency-cruiser` to devDeps; add `pnpm depcheck` script.
- `.github/workflows/lint.yml` — add a step running `pnpm depcheck`.

## Files I read (do not edit)

- `ARCHITECTURE.md` — source of truth for the rules being encoded.
- `PRD.md` — §3.2 for context.

## Contract changes

- New required CI check: depcheck. Failing builds block merge to main.
- Sequential-only file: `package.json` is touched here. Any concurrent ticket also editing `package.json` must serialize.

## Acceptance

- `pnpm depcheck` runs locally, exit 0 on a clean tree.
- Forbidden-import rules implemented: `ui ✗ pixi`, `pixi ✗ ui`, `audio ✗ {ui, pixi}`, `worker ✗ client/*`.
- Allowed rules verified by writing one file per direction in scratch and confirming it passes.
- A deliberately-illegal import (e.g., `ui` → `pixi`) is caught and exits non-zero.
- CI workflow runs depcheck on every push.
- README or ARCHITECTURE.md updated with one line on how to run/skip the check.

## Depends on

- T0003 (architecture-md must exist first; this ticket implements it).
