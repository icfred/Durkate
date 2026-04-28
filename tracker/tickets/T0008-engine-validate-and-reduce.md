---
id: T0008
milestone: M01
status: backlog
created: 2026-04-28
files:
  edit:
    - packages/engine/src/validate.ts
    - packages/engine/src/reduce.ts
    - packages/engine/src/index.ts
    - packages/engine/src/__tests__/validate.test.ts
    - packages/engine/src/__tests__/reduce.test.ts
  read:
    - PRD.md
    - ARCHITECTURE.md
    - packages/shared/src/actions.ts
    - packages/shared/src/cards.ts
    - packages/engine/src/state.ts
    - packages/engine/src/deal.ts
---

# T0008 — engine validate + reduce

## Goal

Implement `validateAction(state, playerId, action) → { ok: true } | { ok: false, reason }` and `reduce(state, action) → state` for all Action kinds (PRD §6.3). Pure, deterministic, fully unit-tested per Action kind.

## Files I will edit

- `packages/engine/src/validate.ts` — `validateAction`. Per-kind legality:
  - `play`: only attacker(s) can play; rank rules for opening attack vs throw-in (rank already on table).
  - `take`: only defender during defense phase.
  - `pass`: only attacker(s); only when defender has not yet been forced to take/beat.
  - `throwIn`: only non-defender players; rank must already exist on table; cap at min(defender hand size, 6).
- `packages/engine/src/reduce.ts` — `reduce(state, action)`. Applies a validated action; routes by `action.kind`:
  - `play` → moves card from hand to attack slot, rotates phase if appropriate.
  - `take` → marks defender as taking; flips phase to round-end (T0009 finishes the cleanup).
  - `pass` → marks attacker(s) as having passed; flips phase to round-end if all passed and defender beat all.
  - `throwIn` → adds card to next attack slot.
- `packages/engine/src/index.ts` — re-export `validateAction`, `reduce`.
- `packages/engine/src/__tests__/validate.test.ts` — legal + illegal cases per Action kind, including 6-FFA throw-in cap edge cases.
- `packages/engine/src/__tests__/reduce.test.ts` — state transitions per Action kind.

## Files I read (do not edit)

- `PRD.md` §6.3, §6.4, §6.5.
- `ARCHITECTURE.md` §3 (engine owns `validateAction`, `reduce`).
- `packages/shared/src/actions.ts` — Action union.
- `packages/shared/src/cards.ts` — Card primitives.
- `packages/engine/src/state.ts` — `GameState`.
- `packages/engine/src/deal.ts` — for test fixtures.

## Contract changes

- New: `validateAction`, `reduce` exported from engine. Worker imports as values; client modules import as types only (per ARCHITECTURE.md §2 footnote `*`).
- No sequential-only files touched.

## Acceptance

- `validateAction` and `reduce` exported; both pure (no I/O, no `Date.now()`, no `Math.random()`).
- Every `Action.kind` has at least 2 unit tests in `validate.test.ts`: one legal, one illegal with a specific `reason`.
- Every `Action.kind` has at least 2 unit tests in `reduce.test.ts`: state transition correctness.
- Round-end transitions are *flagged* in state (e.g. `phase: "roundEnd"`) but not yet processed — T0009 owns end-of-round cleanup and refill.
- `pnpm depcheck` passes.
- No imports from React, Pixi, Firebase, or Workers types.

## Depends on

- T0007 (engine state + deal) — must land first.

## Notes

Splitting validate from reduce inside one ticket because reduce calls validate internally (or trusts it has been called); they co-evolve and a separate ticket pair would be a fake-parallel split.
