---
id: T0006
milestone: M01
status: backlog
created: 2026-04-28
files:
  edit:
    - packages/shared/package.json
    - packages/shared/tsconfig.json
    - packages/shared/src/cards.ts
    - packages/shared/src/actions.ts
    - packages/shared/src/wire.ts
    - packages/shared/src/index.ts
    - packages/shared/src/__tests__/cards.test.ts
  read:
    - PRD.md
    - ARCHITECTURE.md
    - AGENTS.md
---

# T0006 — shared types (cards + actions + wire)

## Goal

Build `packages/shared/` from scratch. Export the card primitives, the Action discriminated union, and the WireMessage envelope. These three files are the contract every other module codes against (ARCHITECTURE.md §3).

## Files I will edit

- `packages/shared/package.json` — package manifest, name `@durak/shared`, no dependencies.
- `packages/shared/tsconfig.json` — strict TS, declarations on, `module: "ESNext"`, `moduleResolution: "Bundler"`.
- `packages/shared/src/cards.ts` — `Suit`, `Rank`, `Card`, `SUITS`, `RANKS`, `buildDeck()` for the 36-card Podkidnoy deck (6–Ace).
- `packages/shared/src/actions.ts` — `Action` discriminated union: `play`, `take`, `pass`, `throwIn`. **SEQUENTIAL-ONLY file** (ARCHITECTURE.md §4).
- `packages/shared/src/wire.ts` — `WireMessage` envelope, server↔client message unions. **SEQUENTIAL-ONLY file**.
- `packages/shared/src/index.ts` — barrel re-export of the three above.
- `packages/shared/src/__tests__/cards.test.ts` — unit tests for the deck builder (36 unique cards, four suits, nine ranks).

## Files I read (do not edit)

- `PRD.md` §6 (rules), §3.3 (cross-module contracts).
- `ARCHITECTURE.md` §3 (contract owners), §4 (sequential-only).
- `AGENTS.md` (workflow).

## Contract changes

- New: `Card`, `Suit`, `Rank`, `Action`, `WireMessage`. These are the foundation contracts; M01–M02 modules import from here.
- Touches two sequential-only files (`actions.ts`, `wire.ts`). This ticket blocks all parallel M01/M02 work touching either while it is active.

## Acceptance

- `packages/shared/` builds (`pnpm --filter @durak/shared build` or equivalent typecheck).
- `Suit`, `Rank`, `Card` exported; `buildDeck()` returns 36 unique cards (4 × 9), no duplicates.
- `Action` is a discriminated union with `kind: "play" | "take" | "pass" | "throwIn"`; `play` and `throwIn` carry a `card: Card`.
- `WireMessage` is a tagged union with at least the placeholders for `state-sync`, `client-action`, `error` (concrete fields can be sketched; full schema lives with M06).
- `pnpm depcheck` passes on the new files.
- `pnpm test --filter @durak/shared` passes the cards test.
- No imports from React, Pixi, Firebase, or Workers types.

## Depends on

- T0004 (depcheck config) — done.
- T0005 (cleanup) — done.

## Notes

After this lands, T0007 starts. The shared package is otherwise small enough that one ticket covers it cleanly.
