import { applyMove } from './apply';
import type { Rng } from './deck';
import { getOutcome } from './end';
import { getLegalMoves } from './moves';
import type { Move } from './moves';
import type { GameState, PlayerId } from './state';

const SAFETY_LIMIT = 20000;

/**
 * Drive a game to completion by picking a uniformly random legal move from a uniformly
 * random non-out player at each step. Returns the final state.
 *
 * Used for integration scenarios and property-based testing.
 */
export const playRandomGame = (initial: GameState, rng: Rng): GameState => {
  let state = initial;
  let safety = SAFETY_LIMIT;
  while (!getOutcome(state).ended && safety > 0) {
    safety--;
    const candidates: { pid: PlayerId; moves: readonly Move[] }[] = [];
    for (const pid of state.playerIds) {
      if (state.outOrder.includes(pid)) continue;
      const moves = getLegalMoves(state, pid);
      if (moves.length > 0) candidates.push({ pid, moves });
    }
    if (candidates.length === 0) break;
    const c = candidates[Math.floor(rng.next() * candidates.length)];
    if (!c) break;
    const move = c.moves[Math.floor(rng.next() * c.moves.length)];
    if (!move) break;
    state = applyMove(state, move);
  }
  return state;
};

export const totalCardsInPlay = (state: GameState): number => {
  let total = state.talon.length + state.discard.length;
  for (const pid of state.playerIds) total += state.hands[pid]?.length ?? 0;
  for (const slot of state.table) total += 1 + (slot.defense ? 1 : 0);
  return total;
};
