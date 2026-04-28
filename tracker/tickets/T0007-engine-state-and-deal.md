---
id: T0007
milestone: M01
status: backlog
created: 2026-04-28
files:
  edit:
    - packages/engine/package.json
    - packages/engine/tsconfig.json
    - packages/engine/src/state.ts
    - packages/engine/src/deal.ts
    - packages/engine/src/index.ts
    - packages/engine/src/__tests__/deal.test.ts
  read:
    - PRD.md
    - ARCHITECTURE.md
    - packages/shared/src/cards.ts
    - packages/shared/src/actions.ts
---

# T0007 — engine state + initialState + dealRound

## Goal

Build `packages/engine/` skeleton and the deal logic. Define `GameState`, the `initialState` constructor, and `dealRound(seed, playerIds)` — deterministic given a seed (PRD §6.2). No validation, no reduction yet.

## Files I will edit

- `packages/engine/package.json` — manifest, name `@durak/engine`, depends on `@durak/shared`.
- `packages/engine/tsconfig.json` — strict TS, declarations on.
- `packages/engine/src/state.ts` — `GameState` shape: hands per player, talon, table piles (attack + defense slots), trump card, turn pointer, defender pointer, attacker order, phase enum.
- `packages/engine/src/deal.ts` — `dealRound(seed, playerIds): GameState`. Shuffles deck deterministically (seeded RNG), deals 6 to each player, flips trump from talon bottom, sets attacker = lowest-trump holder (random-seat tiebreak via seed).
- `packages/engine/src/index.ts` — barrel re-export.
- `packages/engine/src/__tests__/deal.test.ts` — unit tests: same seed = same deal; trump suit derived from talon bottom; attacker is lowest-trump holder; hand sizes correct for 1v1 and 6-FFA.

## Files I read (do not edit)

- `PRD.md` §6 (game rules).
- `ARCHITECTURE.md` §3 (engine owns `GameState`), §6 (test boundaries).
- `packages/shared/src/cards.ts` — Card primitives.
- `packages/shared/src/actions.ts` — only for type imports, not yet used here.

## Contract changes

- New: `GameState` exported from engine. Every downstream module (worker, store, pixi, ui, net) will import this type.
- No sequential-only files touched.

## Acceptance

- `pnpm --filter @durak/engine typecheck` passes.
- `dealRound(seed, ["a","b"])` and `dealRound(seed, ["a","b","c","d","e","f"])` both return valid `GameState` (correct hand sizes, trump set, attacker chosen).
- Determinism: same seed + same playerIds → identical state (deep-equal).
- Trump suit is the suit of the talon-bottom card.
- Attacker is the player holding the lowest trump rank; if no player holds a trump (unlikely with 36-card deck and ≤ 6 players, but provable for FFA edge cases), tiebreak by seeded random.
- `pnpm depcheck` passes (engine imports only `@durak/shared`).
- No imports from React, Pixi, Firebase, or Workers types.

## Depends on

- T0006 (shared types) — must land first.

## Notes

`engine/src/index.ts` will grow as T0008–T0010 land. This ticket establishes the package shell.
