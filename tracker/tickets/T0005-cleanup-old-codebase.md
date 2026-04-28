---
id: T0005
milestone: M00
status: backlog
created: 2026-04-28
files:
  edit:
    - packages/client/src/pixi
    - packages/client/src/screens
    - packages/client/src/game
    - packages/client/src/hooks
    - packages/client/src/ui
    - packages/client/src/auth
    - packages/client/src/cosmetics
    - packages/client/src/economy
    - packages/client/src/App.tsx
    - packages/client/src/main.tsx
    - packages/client/src/index.css
    - packages/client/package.json
    - packages/server
    - packages/shared
    - pnpm-workspace.yaml
  read:
    - PRD.md
    - AGENTS.md
---

# T0005 — cleanup old codebase

## Goal

Delete the v0.1 client and server code per PRD §18.2. Preserve hosting/deploy/auth infrastructure (per PRD §18.1). After this ticket, the repo is a clean slate ready for M01 to begin building `packages/shared/` and `packages/engine/` from scratch.

## Files I will edit

- `packages/client/src/{pixi,screens,game,hooks,ui,auth,cosmetics,economy}/` — delete (pixi-react era + old structure).
- `packages/client/src/{App.tsx,main.tsx,index.css}` — delete (will be rewritten under new module map).
- `packages/server/` — delete (worker rewrite under M06 in `packages/worker/`).
- `packages/shared/` — delete (rewrite under M01 with new shape).
- `packages/client/package.json` — strip pixi-react and other deps no longer needed.
- `pnpm-workspace.yaml` — keep, no changes needed (still a monorepo).

## Files I keep (preserve)

- `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.firebaserc`
- `wrangler.toml` (if present in worker dir — preserve at root or migrate)
- `.env*`, `durak-icfred-firebase-adminsdk-*.json`
- `packages/client/src/audio/*` voice packs and SFX inventory — relocate to new module structure later
- `design-system/` — design tokens, kept for the polish milestone
- `tools/sprites/*` if referenced by ongoing build steps
- All root config: `package.json` (deps cleaned but file kept), `tsconfig*.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc.json`

## Files I read (do not edit)

- `PRD.md` §18 — migration map.
- `AGENTS.md` — workflow.

## Contract changes

- Massive deletion of v0.1 code. After merge, the client/server packages are empty shells; the project does not build until M01 lands.

## Acceptance

- All v0.1 client/server source files removed.
- Hosting/auth infra preserved.
- `git status` after deletion shows only the listed paths gone.
- `pnpm install` still completes without error.
- Reverse-check: nothing in the kept files imports from a deleted file (greppable).

## Notes

This is destructive and irreversible from `git diff` once committed. Confirm with the user before running. The preserved-files list is the specific authorization scope.
