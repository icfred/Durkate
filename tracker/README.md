# tracker/

Local project tracker. Replaces GitHub Issues for this repo.

The project workflow is **ticket-driven, worktree-isolated**. This directory is the single source of truth for what's in flight, what's claimed, and what's done. The PRD (`PRD.md`) is the spec; this tracker is the operational state.

## Structure

```
tracker/
  README.md             this file (the convention)
  INDEX.md              dashboard — current milestone, active tickets, conflicts
  check.ts              validator + conflict detector — `pnpm tracker:check`
  milestones/
    M00-*.md            one file per milestone
    M01-*.md
    ...
  tickets/
    T0001-*.md          one file per ticket
    T0002-*.md
    ...
```

## Conventions

### IDs

- Milestones: `Mxx` (two digits, monotonic, never reused).
- Tickets: `Tnnnn` (four digits, monotonic, never reused). Read existing ticket ids and increment when adding.

### File names

- Milestones: `Mxx-slug.md` (e.g. `M00-tracker-and-arch.md`).
- Tickets: `Tnnnn-slug.md` (e.g. `T0001-bootstrap-tracker.md`).

### Status

A ticket's status lives in **frontmatter only**. Files do not move directories when status changes. This keeps milestone-doc links stable.

| Status | Meaning |
|---|---|
| `backlog` | Drafted, not started. |
| `active` | In flight on a worktree. |
| `done` | Acceptance met, merged to main. |
| `abandoned` | Cancelled. Body must include a one-line reason. |

### Frontmatter (tickets)

```yaml
---
id: T0001
milestone: M00
status: backlog
created: 2026-04-28
files:
  edit:
    - tracker/README.md
    - tracker/check.ts
  read:
    - PRD.md
---
```

`files.edit` are paths the ticket may write to (claimed). `files.read` are read-only references. The check script flags any path claimed by 2+ active tickets.

### Frontmatter (milestones)

```yaml
---
id: M00
name: Tracker, architecture, dependency-cruiser
status: active
foundation: yes
---
```

### Body (tickets)

Use the PRD §5.3 template:

```markdown
## Goal

One sentence.

## Files I will edit

- packages/engine/src/throwIn.ts

## Files I read (do not edit)

- packages/shared/actions.ts

## Contract changes

None. (Or: "Adds Action.kind = 'throwIn'; updates Action union in shared/actions.ts.")

## Acceptance

- engine.reduce handles throwIn correctly per PRD §6.3.
- Unit tests cover legal/illegal cases.
- dependency-cruiser passes.
- vitest passes.
```

The "Files I will edit" / "Files I read" sections in the body are prose mirrors of the frontmatter `files.edit` / `files.read`. The check script reads the frontmatter; humans read the body.

## Lifecycle

1. **Draft** — write the ticket file with `status: backlog`. Commit.
2. **Pick up** — flip `status: active`. Commit.
3. **Work** — edit only files in `files.edit`. Commit incrementally.
4. **Finish** — verify acceptance. Flip `status: done`. Update `tracker/INDEX.md`. Commit.

If a ticket is abandoned, set `status: abandoned` and add a one-line body reason. Do not delete the file.

## Sequential-only files

These files are too cross-cutting to parallelize. Edits to them are sequential, one ticket at a time:

- `packages/shared/actions.ts`
- `packages/shared/wire.ts`
- `packages/client/events/registry.ts`
- `packages/client/store/types.ts`
- `pnpm-workspace.yaml`, root `package.json`, `tsconfig.*.json`, `vite.config.ts`, `wrangler.toml`
- `AGENTS.md`, `CLAUDE.md`, `PRD.md`, `ARCHITECTURE.md`, `tracker/README.md`

A ticket touching one of these blocks parallel work on the affected package until it merges.

## The check script

```sh
pnpm tracker:check
```

Validates ticket frontmatter, milestone references, ticket-id uniqueness, and detects file-edit conflicts among active tickets. Exit codes:

- `0` — clean. Safe to parallelize active tickets.
- `1` — validation errors.
- `2` — file-edit conflicts. Do not parallelize until resolved.

Run before any parallel-agent dispatch. If exit code is nonzero, do not dispatch.

## Why frontmatter, not directories

A milestone doc lists its tickets by path:

```markdown
- [T0001 — bootstrap tracker](../tickets/T0001-bootstrap-tracker.md)
```

If status changes moved the file (`backlog/T0001-...` → `active/T0001-...`), every link rots. Frontmatter is the only field that changes during a ticket's life; everything else is stable. The check script gives the dashboard view; directories don't need to.
