---
id: T0003
milestone: M00
status: done
created: 2026-04-28
files:
  edit:
    - ARCHITECTURE.md
  read:
    - PRD.md
---

# T0003 — architecture md

## Goal

Write `ARCHITECTURE.md` at repo root: a slim, machine-readable companion to PRD §3. Captures the module map, import-direction rules, and contract files. Designed to be parsed by `dependency-cruiser` (T0004) and read by every agent on session start.

## Files I will edit

- `ARCHITECTURE.md` — new file at repo root.

## Files I read (do not edit)

- `PRD.md` — §3 module map, §4 bridge architecture.

## Contract changes

None. New documentation. The doc encodes existing PRD decisions in machine-readable form.

## Acceptance

- `ARCHITECTURE.md` exists at repo root.
- Contains the directory layout from PRD §3.1 verbatim.
- Contains the import-direction matrix from PRD §3.2 in a form `dependency-cruiser` can consume.
- Lists the cross-module contracts (`GameState`, `Action`, `Validity`, `Event`, `WireMessage`) and their owning files.
- Lists sequential-only files (cross-cutting changes that cannot parallelize).
- < 250 lines. No prose duplication of PRD content beyond what's needed for machine readability.
