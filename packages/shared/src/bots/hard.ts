import { applyMove } from '../rules/apply';
import { getOutcome } from '../rules/end';
import { getLegalMoves, type Move } from '../rules/moves';
import type { Rng } from '../rules/deck';
import type { GameState, PlayerId } from '../rules/state';
import { scoreMove } from './evaluator';

const TIE_EPSILON = 1e-6;
const WIN_BONUS = 10_000;
const LOSE_PENALTY = -10_000;

const safeApply = (state: GameState, move: Move): GameState | null => {
  try {
    return applyMove(state, move);
  } catch {
    return null;
  }
};

/**
 * Hard tier: medium's heuristic move scoring + immediate-endgame lookahead.
 *
 * For each candidate move we apply it speculatively and check whether the
 * resulting state ends the game. Moves that immediately win get a huge bonus;
 * moves that immediately lose get a huge penalty. Otherwise we fall back to
 * the medium heuristic.
 *
 * Full state-lookahead via opponent simulation was experimented with and
 * removed — the simple `scoreState` heuristic isn't strong enough to make
 * deeper search beat greedy. A proper IS-MCTS pass is the upgrade path when
 * we want a "Master" tier post-v1.
 */
export const pickHardMove = (state: GameState, playerId: PlayerId, rng: Rng): Move | undefined => {
  const moves = getLegalMoves(state, playerId);
  if (moves.length === 0) return undefined;

  let bestScore = -Infinity;
  const scored = moves.map((m) => {
    let s = scoreMove(state, m);
    const after = safeApply(state, m);
    if (after) {
      const outcome = getOutcome(after);
      if (outcome.ended) {
        s += outcome.durak === playerId ? LOSE_PENALTY : WIN_BONUS;
      }
    }
    if (s > bestScore) bestScore = s;
    return { move: m, score: s };
  });

  const top = scored.filter((x) => x.score >= bestScore - TIE_EPSILON);
  const idx = Math.floor(rng.next() * top.length);
  return top[idx]?.move ?? moves[0];
};
