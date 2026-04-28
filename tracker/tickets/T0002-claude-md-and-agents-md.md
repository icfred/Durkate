---
id: T0002
milestone: M00
status: done
created: 2026-04-28
files:
  edit:
    - AGENTS.md
    - CLAUDE.md
  read:
    - PRD.md
    - tracker/README.md
---

# T0002 — claude-md and agents-md

## Goal

Rewrite `AGENTS.md` for the new ticket-based workflow. Create `CLAUDE.md` with Claude-specific rules and the CONTINUE protocol.

## Files I will edit

- `AGENTS.md` — replace the old game/menus/sfx role-based ownership scheme with the new ticket-based workflow.
- `CLAUDE.md` — Claude-only rules, CONTINUE protocol, parallel-dispatch protocol, memory references.

## Files I read (do not edit)

- `PRD.md` — §5 agent workflow.
- `tracker/README.md` — convention reference.

## Contract changes

- `AGENTS.md` semantics shift: ownership now per-ticket, declared in `files.edit` frontmatter, not per-agent-role. Old game/menus/sfx mapping is dropped.
- New `CLAUDE.md` defines the CONTINUE word as a no-prompt trigger that produces a fresh-session resume prompt.

## Acceptance

- `AGENTS.md` describes the new ticket-driven, worktree-isolated workflow vendor-neutrally.
- `CLAUDE.md` exists at repo root.
- CLAUDE.md `CONTINUE protocol` section is concrete and actionable: read order, what to run (`git status`, `pnpm tracker:check`), output format (single fenced code block, no surrounding prose).
- CONTINUE prompt template includes: project, branch, HEAD, active milestone goal + outstanding acceptance, active tickets with file claims and status notes, recently-done tickets, ready backlog, project conventions, single concrete next action.
- Both docs reference each other correctly.
- No "Co-Authored-By: Claude" instruction violated.
