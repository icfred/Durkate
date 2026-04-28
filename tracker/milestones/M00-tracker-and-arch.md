---
id: M00
name: Tracker, architecture doc, dependency-cruiser
status: active
foundation: yes
---

# M00 — Tracker, architecture doc, dependency-cruiser

## Goal

Stand up the tracker, the architecture doc, and the lint that enforces module boundaries — before any rewrite begins. Without this milestone, the rest of the foundation cannot be parallelized safely.

## Acceptance

- [x] `tracker/` exists with `README.md`, `INDEX.md`, `check.ts`, `milestones/`, `tickets/`.
- [x] `pnpm tracker:check` runs and validates ticket frontmatter + flags conflicts.
- [x] `CLAUDE.md` and `AGENTS.md` describe the ticket-based workflow + CONTINUE protocol.
- [ ] `ARCHITECTURE.md` exists at repo root with the PRD §3 module map (machine-readable).
- [ ] `dependency-cruiser` configured and integrated into CI; rules match ARCHITECTURE.md import graph.
- [ ] Old `packages/client/src/{pixi,screens,game}/` content deleted per PRD §18.2 (preserves hosting/auth/audio infra).

## Tickets

- [T0001 — bootstrap tracker](../tickets/T0001-bootstrap-tracker.md)
- [T0002 — claude-md and agents-md](../tickets/T0002-claude-md-and-agents-md.md)
- [T0003 — architecture md](../tickets/T0003-architecture-md.md)
- [T0004 — dependency-cruiser config](../tickets/T0004-dependency-cruiser-config.md)
- [T0005 — cleanup old codebase](../tickets/T0005-cleanup-old-codebase.md)

## Notes

T0001 and T0002 land first (sequential — both touch repo-root convention files). T0003/T0004/T0005 can run in parallel once T0001+T0002 are merged: T0003 writes `ARCHITECTURE.md`, T0004 sets up dep-cruiser config, T0005 deletes old code. They have no `files.edit` overlap.
