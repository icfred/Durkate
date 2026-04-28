---
id: M03
name: Pixi canvases — background and game
status: backlog
foundation: yes
---

# M03 — Pixi canvases — background and game

## Goal

Implement the persistent background canvas and the per-match game canvas in vanilla Pixi v8. Canvas mounts driven by React; rendering driven by store state.

## Acceptance

- `packages/client/pixi/BackgroundCanvas` — full-viewport, transparent, `pointer-events: none`, mounted once at app root. Renders ambient paper/ink texture. Ticker stops when idle, restarts on `vfx.*` event.
- `packages/client/pixi/GameCanvas` — scoped to match lifetime. `pointer-events: auto`. Renders hand fan, table, opponent slots (1v1 + 6-FFA hex layout), validity highlights per PRD §8.
- Init/destroy lifecycle correct: tri-state (`uninitialized | ready | destroyed`), idempotent under StrictMode double-mount.
- Per-frame state read via `app.ticker.add(...)` + `store.getState()`. No subscribe-and-mutate.
- Match teardown destroys children but **not** textures.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)
