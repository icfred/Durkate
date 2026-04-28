# Tracker — INDEX

Hand-maintained dashboard. Update at the start and end of each work session.

## Current state

- **Active milestone:** [M00 — Tracker, architecture, dependency-cruiser](milestones/M00-tracker-and-arch.md)
- **Branch:** main (solo workflow)
- **Last updated:** 2026-04-28

## Active tickets

(none)

## Backlog (M00)

- [T0004 — dependency-cruiser config](tickets/T0004-dependency-cruiser-config.md) — encode `ARCHITECTURE.md` rules into dep-cruiser; wire into CI.
- [T0005 — cleanup old codebase](tickets/T0005-cleanup-old-codebase.md) — destructive; confirm before running.

## Recently done

- [T0003 — architecture md](tickets/T0003-architecture-md.md) — 2026-04-28
- [T0002 — claude-md and agents-md](tickets/T0002-claude-md-and-agents-md.md) — 2026-04-28
- [T0001 — bootstrap tracker](tickets/T0001-bootstrap-tracker.md) — 2026-04-28

## Next milestones

- M01 — shared + engine skeletons
- M02 — events + store + assets manifest
- M03 — pixi background + game canvases
- (full list in `milestones/`)

## Running the tracker

```sh
pnpm tracker:check
```
