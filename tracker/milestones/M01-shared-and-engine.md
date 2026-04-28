---
id: M01
name: Shared types and engine skeletons
status: backlog
foundation: yes
---

# M01 — Shared types and engine skeletons

## Goal

Build `packages/shared/` and `packages/engine/` from scratch: rules, state, validity, reducer, all pure, all unit-tested. No client or worker imports.

## Acceptance

- `packages/shared/` exports the Action union, WireMessage envelope, and game-domain enums (Suit, Rank, etc.).
- `packages/engine/` exports `reduce`, `validateAction`, `initialState`, `dealRound`, deterministic given a seed.
- Engine handles 1v1 + 6-FFA rules per PRD §6 (deal, attack, defend, throw-in, take, pass, end-of-round, end-of-match).
- Property-based tests with `fast-check` for invariants (hand sizes ≤ 6 mid-talon, no card duplication).
- Unit tests cover legal/illegal cases for every Action kind.
- No imports from React, Pixi, Firebase, or Workers types.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone — tickets to be drafted at M00 completion)

## Notes

This is the foundation's keystone — every other module imports types from `engine`. Get this right before parallelizing the rest.
