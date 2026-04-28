---
id: M09
name: Reconnect grace + leaver penalties
status: backlog
foundation: yes
---

# M09 — Reconnect grace + leaver penalties

## Goal

Real multiplayer requires this. 5–30s reconnect grace, escalating queue cooldown for leavers, decay on clean play.

## Acceptance

- 5s silent grace: client reconnects without notification.
- 5–30s grace: opponents see countdown UI, match clock pauses.
- 30s elapsed: leaver forfeits.
- Leaver cooldowns: 5min → 15min → 1hr → 6hr.
- Cooldowns reset to base after 48h clean play.
- DENIED stamp UI on cooldown screen per PRD §9.3.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)
