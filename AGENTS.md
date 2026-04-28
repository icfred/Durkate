# Durak — Agent workflow

This file is the source of truth for how parallel agents work on this repo. **Read it on every session start.** Vendor-neutral (Claude, Codex, Cursor, etc.).

The project workflow is **ticket-driven, worktree-isolated**. The tracker (`tracker/`) is the single source of truth for what's in flight, claimed, and done. The PRD (`PRD.md`) is the spec. `ARCHITECTURE.md` is the binding module map.

This document supersedes the previous role-based ownership scheme (game / menus / sfx). Ownership is now per-ticket, declared in the ticket's `files.edit` frontmatter, not per-agent.

---

## Read on session start, in this order

1. `PRD.md` — product spec, foundation milestone definition (§2), module map (§3), agent workflow (§5).
2. `ARCHITECTURE.md` — module map and import-direction rules (machine-readable).
3. `tracker/INDEX.md` — current state.
4. `tracker/milestones/<active>.md` — current milestone goal and ticket list.
5. `tracker/tickets/<active-tickets>.md` — what's in flight.

---

## Ticket lifecycle

Every parallelizable unit of work is a ticket file at `tracker/tickets/Tnnnn-slug.md`.

Status transitions are **frontmatter edits only** — never move file paths:

- `backlog` → drafted, not started.
- `active` → in flight on a worktree.
- `done` → acceptance met, merged to main.
- `abandoned` → cancelled with a one-line reason in the body.

When you start work on a ticket: change `status: active`, commit the change.
When you finish: verify acceptance, change `status: done`, update `tracker/INDEX.md`, commit.

---

## File ownership claims

Every ticket frontmatter declares:

- `files.edit` — paths the ticket may write to (claimed).
- `files.read` — paths the ticket reads but does not modify.

If two tickets in `active` status both list the same path under `files.edit`, parallelizing them is unsafe. The `pnpm tracker:check` script flags this and exits non-zero.

### Sequential-only files

Some files are too cross-cutting for parallelism even with claims. Edits to these are one-at-a-time:

- `packages/shared/actions.ts`
- `packages/shared/wire.ts`
- `packages/client/events/registry.ts`
- `packages/client/store/types.ts`
- `pnpm-workspace.yaml`, root `package.json`, `tsconfig.*.json`, `vite.config.ts`, `wrangler.toml`
- `AGENTS.md`, `CLAUDE.md`, `PRD.md`, `ARCHITECTURE.md`, `tracker/README.md`

A ticket touching one of these blocks parallel work on the affected package until it merges.

---

## Parallel-agent dispatch protocol

Before spawning N agents in parallel:

1. Each task has its own ticket file in `tracker/tickets/`, status `backlog` or `active`.
2. Run `pnpm tracker:check`. Exit code 0 = safe.
3. Each agent gets its own git worktree:
   ```sh
   git worktree add /tmp/durak-<ticket-id> -b ticket/<ticket-id>
   ```
4. Each agent's prompt references its ticket file by path: "Read `tracker/tickets/Tnnnn-*.md` and complete the acceptance criteria. Update the ticket status to `done` on completion. Do not edit any file outside `files.edit`."
5. Agent commits to its worktree branch only. Does not touch other agents' branches or main.

After agents complete:

1. Read each branch's diff.
2. Fast-forward merge to main, in any order (no overlap = no merge conflicts).
3. Delete the worktree and the branch.
4. Verify ticket statuses are `done`.
5. Update `tracker/INDEX.md` to reflect.

---

## Solo workflow (single agent)

For single-agent sessions, parallelism rules don't apply but the tracker still does:

- Pick a ticket, flip to `active`, commit.
- Work on main. No worktree needed.
- Verify acceptance, flip to `done`, update INDEX.md, commit.
- No PR, no review ceremony.

The tracker discipline is what replaces PR review in solo mode.

---

## Commit conventions

- Subject ≤ 60 chars, lowercase, imperative.
- Body 2–3 lines, focuses on *why* not *what*.
- **No "Co-Authored-By: Claude" lines.**
- **No PR template boilerplate.**

Examples:

```
tracker: bootstrap directory + check script + initial milestones

T0001 acceptance met. Sets up the convention used by every subsequent ticket.
```

```
engine: implement throw-in legality + tests

T0011 acceptance. Throw-ins follow PRD §6.3 — defender hand size cap, 6-card cap.
```

---

## Don't

- Don't open PRs unless explicitly asked.
- Don't edit a file claimed by another `active` ticket.
- Don't edit `AGENTS.md`, `CLAUDE.md`, `PRD.md`, or `ARCHITECTURE.md` without a ticket explicitly scoped to it.
- Don't migrate ticket files between directories — status is frontmatter only.
- Don't add `Co-Authored-By: Claude` to commits.
- Don't skip `pnpm tracker:check` before parallel dispatch.

---

## When in doubt

Ask the human. The human is the source of truth for ownership disputes, schema changes, and routing.
