---
id: M11
name: Match history (last 10)
status: backlog
foundation: yes
---

# M11 — Match history (last 10)

## Goal

Per-player match history list. Last 10 matches, no filter, no replay. Foundation version only.

## Acceptance

- DO writes `matches/{matchId}` row at match-end (already happens by M07).
- Profile screen shows last 10 matches per the active player.
- Each row: mode, opponent(s), outcome, duration.
- No filter, no replay, no expanded summary.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)

## Notes

Full 50-match history with filters is post-foundation per PRD §15 / §19.
