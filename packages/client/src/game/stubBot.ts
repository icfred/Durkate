import { getLegalMoves, type GameState, type Move, type PlayerId, type Rng } from '@durak/shared';

/**
 * Pick a uniformly random legal move for a player. Returns undefined if the player has none.
 */
export const pickRandomMove = (
  state: GameState,
  playerId: PlayerId,
  rng: Rng,
): Move | undefined => {
  const moves = getLegalMoves(state, playerId);
  if (moves.length === 0) return undefined;
  const idx = Math.floor(rng.next() * moves.length);
  return moves[idx];
};

/**
 * Find a non-local active player who has a legal move. Bots act on a delay (set by
 * the caller) and the human can preempt by dispatching first — that re-runs the
 * effect and may cancel/re-schedule.
 */
export const findBotToAct = (state: GameState, localPlayerId: PlayerId): PlayerId | undefined => {
  for (const pid of state.playerIds) {
    if (pid === localPlayerId) continue;
    if (state.outOrder.includes(pid)) continue;
    if (getLegalMoves(state, pid).length > 0) return pid;
  }
  return undefined;
};
