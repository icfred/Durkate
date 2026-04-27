import type { Rng } from '../rules/deck';
import { getLegalMoves, type Move } from '../rules/moves';
import type { GameState, PlayerId } from '../rules/state';
import { scoreMove } from './evaluator';

const TIE_EPSILON = 1e-6;

/**
 * Medium tier: score every legal move with the heuristic, pick the highest.
 * Ties broken by RNG so the bot doesn't always pick the same card on identical
 * states.
 */
export const pickMediumMove = (
  state: GameState,
  playerId: PlayerId,
  rng: Rng,
): Move | undefined => {
  const moves = getLegalMoves(state, playerId);
  if (moves.length === 0) return undefined;

  let bestScore = -Infinity;
  for (const m of moves) {
    const s = scoreMove(state, m);
    if (s > bestScore) bestScore = s;
  }

  const top = moves.filter((m) => scoreMove(state, m) >= bestScore - TIE_EPSILON);
  const idx = Math.floor(rng.next() * top.length);
  return top[idx];
};
