# Parallel agents — ownership + workflow

Three Claude Code agents work on this repo in parallel: **game**, **menus**, **sfx**. This file is the source of truth for who owns what and how to avoid collisions. **Read this on every session start.**

The default project rule is "solo workflow, commit direct to main." That stays true for *single-agent* sessions. With multiple agents in parallel, **AGENTS.md supersedes** that rule: each agent works on its own git worktree + branch, and the human user merges to main between chunks.

---

## Ownership map

A file is owned by exactly one agent. Touching another agent's file requires coordination (the human merges your branch first, then the other agent rebases).

### Game agent

In-game rendering, rules engine, match flow.

```
packages/client/src/pixi/*
packages/client/src/screens/GameTable.tsx
packages/client/src/screens/PracticeScreen.tsx
packages/client/src/screens/NetworkedGameScreen.tsx
packages/client/src/game/*
packages/client/src/hooks/useGameInput.ts
packages/client/src/hooks/useWindowSize.ts
packages/client/src/hooks/useGsap.ts
packages/client/src/hooks/usePulseAlpha.ts
packages/client/src/ui/PlayerBanner.tsx
packages/client/src/ui/AvatarEffects.tsx
packages/client/src/ui/HudPrompt.tsx
packages/client/src/ui/EndScreen.tsx
packages/client/src/ui/ActionStamp.tsx
packages/shared/src/rules/*
packages/shared/src/state/*
packages/server/src/match-room.ts
packages/server/src/lobby-registry.ts
```

### Menus agent

Out-of-game UI — landing, auth, wardrobe, lootbox, top-bar chrome, currency UX.

```
packages/client/src/screens/MenuScreen.tsx
packages/client/src/screens/AuthFlow.tsx
packages/client/src/screens/CatalogueScreen.tsx
packages/client/src/screens/LootboxScreen.tsx
packages/client/src/auth/AuthFlow*
packages/client/src/auth/AuthProvider.tsx
packages/client/src/ui/RankBadge.tsx
packages/client/src/ui/EarningsToast.tsx
packages/client/src/ui/ds/*
packages/client/src/ui/FontGate.tsx
packages/client/src/cosmetics/useInventory.ts
packages/client/src/economy/api.ts (UX side; new endpoints by game agent)
```

### SFX agent

Audio bus, sfx synth/playback.

```
packages/client/src/audio/*
```

SFX agent may also add a single `sfx('foo')` call-site line inside game or menu files, but **only that line**. Anything deeper (refactor, control flow change in those files) is the owning agent's job.

---

## Hot zones — coordinate before editing

These files are touched by multiple agents historically. **Whoever needs to edit them does it in a focused commit and merges first; others rebase before continuing.**

- **`packages/client/src/App.tsx`** — top-level route table + provider stack. Adding a screen, provider, or root-level hook lives here.
- **`packages/client/src/main.tsx`** — bootstrap (sfx bus init lives here today).
- **`packages/client/src/index.css`** — global styles.
- **`packages/shared/src/cosmetics/*`** — schema changes affect all three agents. **Game agent owns this**; others propose changes via human.
- **`packages/client/src/auth/useUserProfile.ts`** — schema-adjacent. **Game agent owns** (it parses cosmetic state).
- **`firestore.rules`** — **Game agent owns**.
- **`packages/server/src/index.ts`** — request routing. Whoever adds an endpoint commits + merges before others build on it.
- **`packages/server/src/economy/endpoints.ts`** — economy logic. **Game agent owns** until split.
- **`AGENTS.md`** — this file. Updates require human approval.

---

## Workflow per agent

1. **Session start**: `git fetch origin && git checkout main && git pull --rebase origin main`.
2. **Spin up a worktree** off main:
   ```
   git worktree add /tmp/durak-<role>-<task> -b <role>/<task>
   cd /tmp/durak-<role>-<task>
   pnpm install
   ```
3. **Edit only your owned files** (or hot-zone files after announcing).
4. **Commit small, focused chunks** — subject line + 2–3 line body, no AI attribution.
5. **Push the branch** when a chunk is done; ask the human to merge to main.
6. **After human merges**: cleanup with `git worktree remove /tmp/durak-<role>-<task>`.

---

## Commit conventions (mirrors existing repo style)

- Subject ≤ 60 chars, lowercase, imperative.
- Body 2–3 lines, focuses on *why* not *what*.
- No "Co-Authored-By: Claude" lines.
- No PR template boilerplate.

Examples:
```
game: render opponent face-down hand strip at top of table
menus: redesign wardrobe filter chips to use ds tokens
sfx: lower bita stamp volume by 30% to balance with hud
```

---

## Communication between agents

Agents don't talk to each other directly. The human is the message bus:

- If you need a change in another agent's domain, **describe the requirement and stop**. The human routes it.
- If you discover a bug in another agent's code, **note it but don't fix it**. The human routes the fix.
- If you need a new shared type / cosmetic / endpoint, ask the human; the game agent typically owns the schema.

---

## Don't

- Don't `git stash pop` against another agent's working tree.
- Don't rebase another agent's branch.
- Don't edit `AGENTS.md` without human approval.
- Don't add `Co-Authored-By: Claude` to commits.
- Don't open PRs unless the human asks.

---

## When in doubt

Ask the human. The human is the source of truth for ownership disputes, schema changes, and routing.
