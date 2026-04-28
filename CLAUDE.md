# Durak — Claude-specific rules

Read `AGENTS.md` first. Everything below is additive to that file. Where they overlap, AGENTS.md is canonical and CLAUDE.md adds Claude-only mechanics.

---

## Read order on every session start

1. `PRD.md`
2. `ARCHITECTURE.md` (when it exists)
3. `AGENTS.md`
4. `tracker/INDEX.md`
5. The active milestone doc and any `active`-status tickets.

If you're about to make a code change without having read these, stop and read them first.

---

## CONTINUE protocol

When the user's message is **exactly the word "CONTINUE"** (case-insensitive, optionally surrounded by whitespace), execute the protocol below without further prompting:

1. Read in order: `PRD.md`, `ARCHITECTURE.md` (if present), `AGENTS.md`, `tracker/INDEX.md`, the active milestone doc, every ticket file with `status: active`.
2. Run `git status` and `git log --oneline -10` to see local repo state.
3. Run `pnpm tracker:check` to confirm tracker integrity. Note the exit code.
4. Produce **a single fenced code block** (no surrounding prose) following the **CONTINUE prompt template** below. The block is what the user copy-pastes to start a fresh session in another chat.

If multiple tickets are `active`, list them all. If none are `active`, point at the first `backlog` ticket in the active milestone. If the active milestone has no remaining `backlog` tickets, point at the next milestone in `tracker/milestones/`.

### CONTINUE prompt template

````
Project: Durak (icfred/durak)
Date generated: <YYYY-MM-DD>
Branch: <git branch --show-current>
HEAD: <short-hash> <subject>
Tracker check: <pass|FAIL: reason>

Active milestone: <Mxx — name>
  Goal: <one line from milestone doc>
  Acceptance still outstanding:
    - <bullet>
    - <bullet>

Active tickets:
  <for each ticket with status: active>
  - <Tnnnn — title>
    Files claimed (write): <comma-separated list>
    Status note: <one line — what's been done, what's next>

Recently completed (last 5 done tickets, by id desc):
  - <Tnnnn — title>

Backlog ready (next 5 tickets in active milestone):
  - <Tnnnn — title>

Project conventions you must follow:
  - Solo workflow, commit direct to main, no PRs.
  - No AI attribution in commits.
  - Read PRD.md, ARCHITECTURE.md, AGENTS.md, CLAUDE.md, tracker/INDEX.md before working.
  - Update tracker/tickets/<id>.md status frontmatter at lifecycle transitions.
  - Run `pnpm tracker:check` before any parallel-agent dispatch.

Resume work on: <single concrete next action — pick the most-progressed active ticket, or the first backlog ticket if none active>
````

The whole CONTINUE response is just that fenced block. No preamble, no postamble. The user copies the block, opens a new chat, pastes it.

---

## Tracker enforcement

- **On session start:** read `tracker/INDEX.md` before doing anything else (after PRD/ARCHITECTURE/AGENTS).
- **When starting work on a ticket:** edit the ticket's frontmatter `status: active`, commit.
- **When acceptance criteria pass:** edit frontmatter `status: done`, update `tracker/INDEX.md` to match, commit.
- **After any ticket-status change:** `tracker/INDEX.md` reflects current state.
- **When creating a new ticket:** read existing ticket ids in `tracker/tickets/` and increment. IDs are monotonic and never reused.

If you find yourself making changes without an associated ticket, stop and ask the user whether to create one.

---

## Parallel-agent dispatch

When the user asks to parallelize work, or when the next chunk of work has > 1 independent ticket ready in `backlog` status:

1. Verify each task has a ticket file in `tracker/tickets/`.
2. Run `pnpm tracker:check`. **Do not dispatch if exit code is non-zero.**
3. Use the Agent tool with `isolation: "worktree"` for every code-editing dispatch.
4. Each Agent prompt must:
   - Reference the ticket file by path (`tracker/tickets/Tnnnn-slug.md`).
   - Tell the agent to read PRD.md, ARCHITECTURE.md, AGENTS.md before editing.
   - Tell the agent to update its ticket's `status` to `done` on completion.
   - Tell the agent to commit only files inside its `files.edit` claim.
5. After agents return, verify each branch's diff, fast-forward to main, mark tickets `done`, update INDEX.md.

If `tracker:check` fails for a `files.edit` overlap, the affected tickets are sequential, not parallel.

---

## Memory references

User's persistent memory at `/home/freaz/.claude/projects/-home-freaz-Documents-Projects-durak/memory/` includes:

- User profile (Fredric)
- "No AI attribution" feedback
- "Solo workflow, no PRs" feedback (still true for *single-agent* sessions; superseded by AGENTS.md for parallel dispatch)
- Project vision (locked 2026-04-27)

If a memory entry conflicts with this file or `AGENTS.md`, this file wins for operational behavior. Memory is preserved as historical context.

---

## Don't

- Don't add `Co-Authored-By: Claude` lines to commits.
- Don't open PRs unless the user asks.
- Don't write code without an associated ticket. Ask first.
- Don't skip `pnpm tracker:check` before parallel dispatch.
- Don't move ticket files between directories — status is frontmatter only.
- Don't edit `AGENTS.md`, `CLAUDE.md`, `PRD.md`, or `ARCHITECTURE.md` without a scoped ticket.
