# Tracker — INDEX

Hand-maintained dashboard. Update at the start and end of each work session.

## Current state

- **Active milestone:** M00 complete. Next up: [M01 — Shared types and engine skeletons](milestones/M01-shared-and-engine.md) (planning pass needed).
- **Branch:** main (solo workflow)
- **Last updated:** 2026-04-28

## Active tickets

(none — M01 needs a planning pass before tickets are drafted)

## Backlog

(M00 complete; M01 tickets to be drafted by next planning pass)

## Recently done

- [T0005 — cleanup old codebase](tickets/T0005-cleanup-old-codebase.md) — 2026-04-28 (parallel with T0004)
- [T0004 — dependency-cruiser config](tickets/T0004-dependency-cruiser-config.md) — 2026-04-28 (parallel with T0005)
- [T0003 — architecture md](tickets/T0003-architecture-md.md) — 2026-04-28
- [T0002 — claude-md and agents-md](tickets/T0002-claude-md-and-agents-md.md) — 2026-04-28
- [T0001 — bootstrap tracker](tickets/T0001-bootstrap-tracker.md) — 2026-04-28

## Foundation progress

| Milestone | Status |
|---|---|
| M00 — Tracker, architecture, dep-cruiser | **done** |
| M01 — Shared types and engine skeletons | next |
| M02 — Events bus, store, asset manifest | |
| M03 — Pixi canvases (background + game) | |
| M04 — React UI (menus, lobby, game frame) | |
| M05 — App shell (routing, bridge, asset boot) | |
| M06 — Worker + DO + WSS protocol | |
| M07 — Auth + Firestore + persistence | |
| M08 — Bots (Easy + Medium) | |
| M09 — Reconnect + leaver penalties | |
| M10 — Rewards + cosmetics + lootboxes | |
| M11 — Match history (last 10) | |
| M12 — Polish (art + audio + motion) | |

## Open follow-up tickets to draft (from T0004 agent's report)

- Static enforcement for `pixi → store` "getState/subscribe only" discipline (custom rule).
- `.nvmrc` missing — CI workflows reference it.
- `ci.yml` and new `lint.yml` overlap; consider consolidating.
- Pre-rewrite code violates target rules → not relevant after M01 lands.

## Running the tracker

```sh
pnpm tracker:check
```

## Stashes

The pre-rewrite WIP for `useLocalGame.ts`, `Card.tsx`, `Table.tsx`, `GameTable.tsx` is in `git stash list` as `stash@{0}: pre-rewrite WIP — ...`. Those files were deleted by T0005; the stash is recoverable but no longer applicable to the current tree. Drop with `git stash drop stash@{0}` when no longer needed.
