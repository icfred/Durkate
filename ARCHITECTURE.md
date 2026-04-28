# ARCHITECTURE — Durak module map

This file is the **binding module map** for the codebase. Every module, every import, every test must conform to it. `PRD.md` §3 is the source of truth; this file is the agent-readable encoding. When the two disagree, PRD wins and this file gets a ticket to re-sync.

`pnpm depcheck` enforces these rules in CI (configured by `.dependency-cruiser.cjs` — see §5).

---

## 1. Directory layout

```
packages/
  shared/        Types and constants used by both engine and net.
                 Imports nothing project-internal.

  engine/        Pure TS. Game rules, state reducer, validity, bot AI.
                 Deterministic given a seed.
                 Imports: shared.

  worker/        Cloudflare Worker entry, DO classes, matchmaker,
                 transactional Firestore writes.
                 Imports: engine, shared.

  client/
    events/      Typed event bus (mitt-style). Registry of all event names.
                 Imports nothing project-internal.

    store/       Non-React state container. Wraps engine.reduce.
                 Imports: engine types, events.

    assets/      Pixi.Assets manifest, bundle definitions, loader.
                 Imports nothing project-internal.

    audio/       Web Audio synth, SFX bus, voice-pack loader.
                 Listens on event bus only.
                 Imports: events.

    pixi/        Vanilla PixiJS. Background canvas, game canvas, lootbox canvas.
                 Imports: engine types, store (read-only), events, assets.

    ui/          React menus, lobby, profile, lootbox chrome, settings.
                 Imports: engine types, store, events.

    net/         WebSocket protocol, message types, client transport.
                 Imports: shared, engine types.

    app/         React app shell, routing, the bridge that mounts canvases.
                 Imports: everything in client/.
```

---

## 2. Import direction matrix

Read as: "rows depend on columns." A `✓` means the import is allowed; a `✗` means forbidden; blank means N/A.

|                    | shared | engine | events | store | assets | audio | pixi | ui  | net | app | worker |
|---                 |  :-:   |  :-:   |  :-:   |  :-:  |  :-:   |  :-:  | :-:  | :-: | :-: | :-: |  :-:   |
| **shared**         |        |  ✗     |  ✗     |  ✗    |  ✗     |  ✗    |  ✗   |  ✗  |  ✗  |  ✗  |   ✗    |
| **engine**         |  ✓     |        |  ✗     |  ✗    |  ✗     |  ✗    |  ✗   |  ✗  |  ✗  |  ✗  |   ✗    |
| **events**         |  ✗     |  ✗     |        |  ✗    |  ✗     |  ✗    |  ✗   |  ✗  |  ✗  |  ✗  |   ✗    |
| **store**          |  ✓     |  ✓ *   |  ✓     |       |  ✗     |  ✗    |  ✗   |  ✗  |  ✗  |  ✗  |   ✗    |
| **assets**         |  ✗     |  ✗     |  ✗     |  ✗    |        |  ✗    |  ✗   |  ✗  |  ✗  |  ✗  |   ✗    |
| **audio**          |  ✗     |  ✗     |  ✓     |  ✗    |  ✗     |       |  ✗   |  ✗  |  ✗  |  ✗  |   ✗    |
| **pixi**           |  ✓     |  ✓ *   |  ✓     |  ✓ †  |  ✓     |  ✗    |      |  ✗  |  ✗  |  ✗  |   ✗    |
| **ui**             |  ✓     |  ✓ *   |  ✓     |  ✓    |  ✗     |  ✗    |  ✗   |     |  ✗  |  ✗  |   ✗    |
| **net**            |  ✓     |  ✓ *   |  ✓     |  ✓    |  ✗     |  ✗    |  ✗   |  ✗  |     |  ✗  |   ✗    |
| **app**            |  ✓     |  ✓     |  ✓     |  ✓    |  ✓     |  ✓    |  ✓   |  ✓  |  ✓  |     |   ✗    |
| **worker**         |  ✓     |  ✓     |  ✗     |  ✗    |  ✗     |  ✗    |  ✗   |  ✗  |  ✗  |  ✗  |        |

Footnotes:

- `*` = **types only**. Code paths that import runtime values from `engine` outside of `engine/`/`worker/`/`app/` reduce duplication of game logic on the client. `engine.reduce` and `engine.validateAction` are imported as values only inside `worker/` (server authority) and `app/` boot code (the store wires them in). Other client modules (`store/`, `pixi/`, `ui/`, `net/`) get types via `import type`.
- `†` = `pixi` reads from `store` via `store.getState()` and `store.subscribe(...)` only. It does not call `store.dispatch(...)`. Mutations go through `ui` or the engine.

The matrix is symmetric only in the trivial sense: forbidden in both directions where shown. Most cells are deliberately asymmetric (e.g. `app` imports everything; nothing imports `app`).

---

## 3. Cross-module contracts

These are the shapes every module codes against. Edits to the listed files affect every consumer — see §4 for serialization rules.

| Contract            | Owner              | File                                |
|---                  |---                 |---                                  |
| `Suit`, `Rank`, `Card` | shared          | `packages/shared/src/cards.ts`      |
| `Action` (union)    | shared             | `packages/shared/src/actions.ts`    |
| `WireMessage`       | shared             | `packages/shared/src/wire.ts`       |
| `GameState`         | engine             | `packages/engine/src/state.ts`      |
| `reduce`            | engine             | `packages/engine/src/reduce.ts`     |
| `validateAction`    | engine             | `packages/engine/src/validate.ts`   |
| `Event` (union)     | client/events      | `packages/client/events/registry.ts` |
| `AppState`          | client/store       | `packages/client/store/types.ts`    |
| `AssetBundle`       | client/assets      | `packages/client/assets/manifest.ts` |

The exact filenames above are the *target* under M01–M02. Until those milestones land, the files do not yet exist.

---

## 4. Sequential-only files

Cross-cutting changes that cannot be parallelized. A ticket touching any of these blocks parallel work on the affected package(s) until merge:

- `packages/shared/src/actions.ts`
- `packages/shared/src/wire.ts`
- `packages/client/events/registry.ts`
- `packages/client/store/types.ts`
- Root configs:
  - `pnpm-workspace.yaml`
  - `package.json`
  - `tsconfig.*.json`
  - `vite.config.ts`
  - `wrangler.toml`
  - `.dependency-cruiser.cjs`
- Operational docs:
  - `AGENTS.md`
  - `CLAUDE.md`
  - `PRD.md`
  - `ARCHITECTURE.md` (this file)
  - `tracker/README.md`

If `pnpm tracker:check` passes for two `active` tickets and they both touch one of the above, that's a check-script gap, not a green light. The list above is the override.

---

## 5. Enforcement

`pnpm depcheck` runs `dependency-cruiser` against `.dependency-cruiser.cjs`. The config encodes §2 as `forbidden` rules (deny-list) so any future module gets the strictest default.

The config does not yet exist — it is the deliverable of `tracker/tickets/T0004-dependency-cruiser-config.md`. Once landed:

- `pnpm depcheck` exits 0 on a clean tree, non-zero on any forbidden import.
- CI runs depcheck on every push (`.github/workflows/lint.yml`).
- Local hooks may add it to `pre-push` if desired (not required).

Until T0004 lands, this file is the human-enforced rule. Any code written between now and then must conform; depcheck will find what slipped through retroactively.

---

## 6. Test boundaries

Tests inherit module rules. A test file lives next to the module it tests, and may import only what its module is allowed to import.

| Module        | Test type                           | Allowed test imports                |
|---            |---                                  |---                                  |
| shared        | type-only                           | shared                              |
| engine        | unit + property-based (`fast-check`) | engine, shared                     |
| worker        | unit + miniflare integration         | worker, engine, shared             |
| events        | type tests                          | events                              |
| store         | unit                                | store, engine, events               |
| assets        | smoke                               | assets                              |
| audio         | smoke                               | audio, events                       |
| pixi          | manual visual smoke (no automated rendering tests) | pixi, store, events, assets |
| ui            | component (`@testing-library/react`) | ui, store, events, engine types    |
| net           | unit + miniflare integration         | net, shared                        |
| app           | integration (Playwright)            | the world                           |

If an `engine` test imports React, depcheck rejects it. If a `ui` test imports Pixi, depcheck rejects it.

---

## 7. Adding a new module

1. Decide the directory: under `packages/` if backend-shared, under `packages/client/` if client-only.
2. Write the responsibility in one sentence; if it doesn't fit, the module is too big.
3. Decide the import direction *outbound*: which existing modules will it import? List them.
4. Decide the import direction *inbound*: which existing modules will import this? Almost always `app`, sometimes one or two others.
5. Add the row + column to the matrix in §2.
6. Update `.dependency-cruiser.cjs`.
7. Open a ticket. The change to this file is sequential-only (§4).
