---
id: M04
name: React UI — menus, lobby stub, game frame
status: backlog
foundation: yes
---

# M04 — React UI — menus, lobby stub, game frame

## Goal

Minimum DOM chrome on top of the canvases: main menu, lobby stub, game frame (HUD, prompts, end-of-match overlay). Validity highlighting renders here.

## Acceptance

- Main menu: play 1v1, play 6-FFA, vs Bot.
- Lobby stub: enter queue, show wait state, drop into match.
- Game frame: HUD with clock, opponent labels, action prompts ("Press T to take", etc.).
- End-of-match overlay: ДУРАК stamp on loser, rematch button (15s timer).
- All validity-highlighting visual states per PRD §8.
- Keyboard input dispatch per PRD §7.2.
- No Pixi imports. Reads store via `useSyncExternalStore`. Emits `sfx.*` and `ui.*` events.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)
