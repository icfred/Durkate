---
id: T0009
milestone: M01
status: backlog
created: 2026-04-28
files:
  edit:
    - packages/engine/src/end.ts
    - packages/engine/src/index.ts
    - packages/engine/src/__tests__/end.test.ts
    - packages/engine/src/__tests__/sixFfa.test.ts
  read:
    - PRD.md
    - ARCHITECTURE.md
    - packages/shared/src/actions.ts
    - packages/engine/src/state.ts
    - packages/engine/src/validate.ts
    - packages/engine/src/reduce.ts
---

# T0009 — engine end-of-round + end-of-match + talon refill + 6-FFA caps

## Goal

Complete the round/match lifecycle. Implement end-of-round (defender beat all → discard; defender takes → cards to defender hand), end-of-match (last player holding cards = Durak per PRD §6.4), talon refill in attacker-first order to 6 cards, and 6-FFA throw-in cap enforcement per PRD §6.3.

## Files I will edit

- `packages/engine/src/end.ts` — exports `finishRound(state) → state`. Routes by current phase:
  - `phase === "roundEnd"` and defender beat all → all table cards to discard, refill all hands attacker-first to 6, defender becomes next attacker's *next* defender (PRD §6.3.4).
  - `phase === "roundEnd"` and defender took → all attacking + defending cards to defender's hand, defender skips next attack turn, refill remaining players, attacker pointer advances.
  - After refill, check end-of-match: any player with talon-empty AND hand-empty exits ("out"); last player still holding cards = Durak; set `state.phase = "matchEnd"` with `state.durak = playerId`.
  - 6-FFA: as players exit, attacker rotation skips them; round continues until one Durak remains.
- `packages/engine/src/index.ts` — re-export `finishRound`.
- `packages/engine/src/__tests__/end.test.ts` — round-end (beat-all, take), refill ordering, talon empty, end-of-match, 1v1 Durak determination.
- `packages/engine/src/__tests__/sixFfa.test.ts` — 6-FFA-specific: throw-in cap = min(defender hand size, 6); player-exit during round; attacker rotation across exits; multi-player Durak resolution.

## Files I read (do not edit)

- `PRD.md` §6.3 (turn structure), §6.4 (end condition), §6.5 (edge cases).
- `ARCHITECTURE.md` §6 (test boundaries).
- `packages/shared/src/actions.ts`, `packages/engine/src/state.ts`, `packages/engine/src/validate.ts`, `packages/engine/src/reduce.ts`.

## Contract changes

- New: `finishRound` exported from engine.
- May add a `phase: "matchEnd"` value and a `durak: playerId | null` field to `GameState`. If so, T0009 updates `state.ts` — re-flag if cross-cutting (state.ts is owned by T0007 originally; this is an additive edit and not on the sequential-only list).
- No sequential-only files touched.

## Acceptance

- `finishRound` is pure (no I/O, no clock).
- Round-end (beat-all): all table cards to discard, hands refilled attacker-first, attacker rotates correctly.
- Round-end (take): defender hand grows by all table cards, defender skips next attack turn, attacker advances past defender.
- Talon-empty: refill becomes no-op; play continues with shrinking hands.
- End-of-match: 1v1 Durak determined when other player runs out and talon is empty.
- 6-FFA throw-in cap test: defender with 3 cards in hand caps total throw-ins at 3; defender with 8 cards caps at 6.
- 6-FFA exit: when a player runs out + talon empty, they're marked `out`, attacker rotation skips them, round continues.
- `pnpm depcheck` passes.

## Depends on

- T0008 (validate + reduce) — must land first.

## Notes

This is the largest single ticket in M01. End-of-round and end-of-match share the same call site (`finishRound`) and are tightly coupled to state shape — splitting them would force a state-shape oscillation across tickets.
