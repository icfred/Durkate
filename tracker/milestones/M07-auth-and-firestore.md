---
id: M07
name: Firebase Auth + Firestore profile + persistence
status: backlog
foundation: yes
---

# M07 — Firebase Auth + Firestore profile + persistence

## Goal

Account creation, persistent profile, match-end persistence. Real users with real identities.

## Acceptance

- Firebase Auth: email + Google sign-in.
- AuthProvider + `useAuth` hook in `packages/client/ui/`.
- Sign-up / login / guest flow per PRD §14.
- `users/{uid}` Firestore doc: username, avatar, created, level, coins, lastDailyTopUp, leaverState.
- Worker verifies Firebase ID tokens on WSS handshake.
- Match-end DO writes summary row to `matches/{matchId}`.
- Username uniqueness enforced.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)
