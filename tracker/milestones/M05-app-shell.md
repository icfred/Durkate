---
id: M05
name: App shell — routing, bridge, asset boot
status: backlog
foundation: yes
---

# M05 — App shell — routing, bridge, asset boot

## Goal

Wire it all up. The app shell mounts the persistent background canvas, routes between menu/lobby/game/lootbox, mounts scoped Pixi canvases on screen entry, and boots the asset manifest before the first render.

## Acceptance

- App boot: load asset manifest, splash/loading state, then mount React tree.
- Persistent `<BackgroundCanvas />` at app root.
- Routes: `/menu`, `/lobby`, `/play/:matchId`, `/lootbox/:boxId`.
- `/play/:matchId` mounts `<GameCanvas />`. Unmount destroys cleanly.
- `/lootbox/:boxId` mounts `<LootboxCanvas />` for opening animation.
- Local-only loop runs end-to-end for "vs Bot" mode (uses engine + bot tier; no networking yet).
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)

## Notes

At this milestone, "vs Bot" should be playable client-side end-to-end. No multiplayer yet; that comes in M06.
