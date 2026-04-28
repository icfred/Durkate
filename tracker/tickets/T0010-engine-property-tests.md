---
id: T0010
milestone: M01
status: backlog
created: 2026-04-28
files:
  edit:
    - packages/engine/src/__tests__/properties.test.ts
  read:
    - PRD.md
    - ARCHITECTURE.md
    - packages/engine/src/state.ts
    - packages/engine/src/deal.ts
    - packages/engine/src/validate.ts
    - packages/engine/src/reduce.ts
    - packages/engine/src/end.ts
---

# T0010 — engine property-based tests (fast-check)

## Goal

Lock invariants across the full engine via `fast-check` property tests. M01 acceptance criterion: "Property-based tests via fast-check for invariants." This ticket covers them as one cohesive suite after T0007–T0009 land.

## Files I will edit

- `packages/engine/src/__tests__/properties.test.ts` — `fast-check` properties. Each property runs a randomized sequence of legal actions through `validateAction` + `reduce` (+ `finishRound` at round boundaries) and asserts the listed invariant holds at every step.

## Properties to cover

1. **No card duplication** — at every state, the multiset of all cards (hands ∪ talon ∪ table ∪ discard) equals the original 36-card deck.
2. **Hand-size cap mid-talon** — while talon is non-empty, every active player's hand size ≤ 6 (cap restored after each refill).
3. **Determinism** — for any seed and any sequence of actions, two engines fed identical input produce identical output (deep-equal end-state).
4. **Validity preservation** — `reduce(state, action)` is only ever called with actions that `validateAction` accepted; if validation fails, state is unchanged.
5. **Trump invariance** — trump suit set at deal time does not change for the duration of the round.
6. **Turn pointer integrity** — defender is always the player to the attacker's left (modulo skipped/out players in 6-FFA).
7. **End-state stability** — once `phase === "matchEnd"`, no further actions advance state.

## Files I read (do not edit)

- `PRD.md` §6 (rules being tested as invariants).
- `ARCHITECTURE.md` §6 (test boundaries — engine tests may import engine, shared).
- All engine source files.

## Contract changes

None. Tests-only.

## Acceptance

- `pnpm test --filter @durak/engine` passes the property suite.
- Each of the 7 properties above has at least one named `fast-check` `assert(property(...))` block.
- Property failures print a minimal counterexample (fast-check default behavior).
- `pnpm depcheck` passes (test imports `@durak/engine`, `@durak/shared`, `fast-check`, `vitest`).

## Depends on

- T0009 (end + refill) — properties 1, 2, 6, 7 require round-end behavior.

## Notes

This closes M01. After this, the milestone passes acceptance and M02 (events bus, store, asset manifest) opens.
