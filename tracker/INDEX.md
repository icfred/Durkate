# Tracker — INDEX

Hand-maintained dashboard. Update at the start and end of each work session.

## Current state

- **Active milestone:** [M01 — Shared types and engine skeletons](milestones/M01-shared-and-engine.md) (5 tickets drafted, sequential chain).
- **Branch:** main (solo workflow)
- **Last updated:** 2026-04-28

## Active tickets

(none)

## Backlog

- [T0007 — engine state + deal](tickets/T0007-engine-state-and-deal.md) — depends T0006 (next up)
- [T0008 — engine validate + reduce](tickets/T0008-engine-validate-and-reduce.md) — depends T0007
- [T0009 — engine end + refill + 6-FFA caps](tickets/T0009-engine-end-and-refill.md) — depends T0008
- [T0010 — engine property tests (fast-check)](tickets/T0010-engine-property-tests.md) — depends T0009

## Recently done

- [T0006 — shared types (cards + actions + wire)](tickets/T0006-shared-types.md) — 2026-04-28
- [T0005 — cleanup old codebase](tickets/T0005-cleanup-old-codebase.md) — 2026-04-28 (parallel with T0004)
- [T0004 — dependency-cruiser config](tickets/T0004-dependency-cruiser-config.md) — 2026-04-28 (parallel with T0005)
- [T0003 — architecture md](tickets/T0003-architecture-md.md) — 2026-04-28
- [T0002 — claude-md and agents-md](tickets/T0002-claude-md-and-agents-md.md) — 2026-04-28

## Foundation progress

| Milestone | Status |
|---|---|
| M00 — Tracker, architecture, dep-cruiser | **done** |
| M01 — Shared types and engine skeletons | **active** (5 tickets backlog) |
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

## Open follow-up tickets to draft (from T0006)

- Vitest scans `.claude/worktrees/**` and picks up stale tests from prior sessions. Add an `exclude` entry in `vitest.config.ts` covering `.claude/worktrees/**` and `**/.claude/**`.
- Stale git worktree at `.claude/worktrees/experimental-mode-rules` (branch `worktree-experimental-mode-rules`). Confirm with user it's safe to remove (`git worktree remove .claude/worktrees/experimental-mode-rules`) before deleting.
- Global `pnpm depcheck` reports leftover `packages/client/src/{theme.ts,vite-env.d.ts}` violations. T0005 left these intentionally; they'll vanish when M03/M04/M05 rewrite the client.

## Running the tracker

```sh
pnpm tracker:check
```

## Stashes

The pre-rewrite WIP for `useLocalGame.ts`, `Card.tsx`, `Table.tsx`, `GameTable.tsx` is in `git stash list` as `stash@{0}: pre-rewrite WIP — ...`. Those files were deleted by T0005; the stash is recoverable but no longer applicable to the current tree. Drop with `git stash drop stash@{0}` when no longer needed.
