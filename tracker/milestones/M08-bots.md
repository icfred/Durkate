---
id: M08
name: Bots — Easy and Medium tiers
status: backlog
foundation: yes
---

# M08 — Bots — Easy and Medium tiers

## Goal

Heuristic bots playable in "vs Bot" mode and as 6-FFA queue filler. No lookahead; no MMR impact.

## Acceptance

- `packages/engine/bots/easy.ts`, `packages/engine/bots/medium.ts`. Both pure, both deterministic given a seed.
- Easy: random legal play with weak heuristics (avoid trumps when possible, take if hand > 8).
- Medium: rule-of-thumb scoring (keep trumps, dump lowest, take threshold).
- Both respect shot clock; pick a randomized fraction of allowed time.
- "vs Bot" menu: pick tier, pick mode (1v1 or 1+N FFA).
- 6-FFA queue filler: opt-in flag, off by default, fills after 60s queue starvation.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)

## Notes

Hard tier (with 1-ply lookahead) is post-foundation per PRD §19.
