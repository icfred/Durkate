---
id: M02
name: Events bus, store, asset manifest
status: backlog
foundation: yes
---

# M02 — Events bus, store, asset manifest

## Goal

Build the cross-cutting client primitives that every other client module reads from: `events/`, `store/`, `assets/`.

## Acceptance

- `packages/client/events/registry.ts` defines the typed event union (`sfx.*`, `vfx.*`, `ui.*`).
- Mitt-style emitter with `on`, `off`, `emit`, fully typed.
- `packages/client/store/` provides `GameStore` class: `getState`, `subscribe`, `dispatch`. Routes through `engine.reduce`.
- `useSyncExternalStore` integration for React.
- `packages/client/assets/manifest.ts` defines named bundles (`cards`, `table`, `stamps`, `ui-icons`, `lootbox-fx`).
- Loader: `loadAllBundles()` boots Pixi `Assets` from manifest. No inline texture loads anywhere.
- Hayeah card SVGs vendored into `packages/client/assets/cards/`.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)

## Notes

Three independent sub-modules — three parallelizable tickets. No cross-import once M01 is in.
