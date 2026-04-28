---
id: T0001
milestone: M00
status: done
created: 2026-04-28
files:
  edit:
    - tracker/README.md
    - tracker/INDEX.md
    - tracker/check.ts
    - tracker/milestones/M00-tracker-and-arch.md
    - tracker/milestones/M01-shared-and-engine.md
    - tracker/milestones/M02-events-store-assets.md
    - tracker/milestones/M03-pixi-canvases.md
    - tracker/milestones/M04-ui-menus.md
    - tracker/milestones/M05-app-shell.md
    - tracker/milestones/M06-worker-and-net.md
    - tracker/milestones/M07-auth-and-firestore.md
    - tracker/milestones/M08-bots.md
    - tracker/milestones/M09-reconnect-and-leavers.md
    - tracker/milestones/M10-rewards-and-cosmetics.md
    - tracker/milestones/M11-match-history.md
    - tracker/milestones/M12-polish.md
    - tracker/tickets/T0001-bootstrap-tracker.md
    - tracker/tickets/T0002-claude-md-and-agents-md.md
    - tracker/tickets/T0003-architecture-md.md
    - tracker/tickets/T0004-dependency-cruiser-config.md
    - tracker/tickets/T0005-cleanup-old-codebase.md
    - package.json
  read:
    - PRD.md
---

# T0001 — bootstrap tracker

## Goal

Stand up the local tracker directory, validator script, and milestone/ticket scaffolding for the entire foundation.

## Files I will edit

- `tracker/README.md` — convention reference.
- `tracker/INDEX.md` — dashboard.
- `tracker/check.ts` — Node validator (run via `tsx`).
- `tracker/milestones/M00-…M12-*.md` — one per foundation milestone.
- `tracker/tickets/T0001-…T0005-*.md` — M00 tickets.
- `package.json` — add `tracker:check` script.

## Files I read (do not edit)

- `PRD.md` — section §5 (agent workflow), §18.4 (order of construction) drive milestone shape.

## Contract changes

None. New top-level directory `tracker/`. New script `tracker:check` in `package.json`. No code changes elsewhere.

## Acceptance

- `tracker/` exists with `README.md`, `INDEX.md`, `check.ts`, `milestones/`, `tickets/`.
- `pnpm tracker:check` runs and reports `clean — safe to parallelize active tickets.`
- Frontmatter parser handles `status`, `id`, `milestone`, `created`, nested `files.edit` / `files.read` lists.
- Validator catches: invalid status, invalid id format, duplicate ids, unknown milestone references.
- Conflict detector flags any path claimed by 2+ active tickets.
- 13 milestone docs (M00 through M12) exist.
- 5 M00 tickets (T0001 through T0005) exist.
- INDEX.md shows current state.
