import type { Rng } from '../rules/deck';
import { getLegalMoves, type Move } from '../rules/moves';
import { RANK_VALUE } from '../rules/card';
import type { GameState, PlayerId } from '../rules/state';

const HAND_BLOAT_THRESHOLD = 8;

/**
 * Easy tier: random legal move with two soft preferences:
 *   1. When defending with multiple options, prefer non-trump over trump.
 *   2. When attacking/throwing in with a hand that's bloated (>8 cards),
 *      prefer dumping the lowest non-trump.
 *
 * Casual players should win ~70% of games against this tier.
 */
export const pickEasyMove = (state: GameState, playerId: PlayerId, rng: Rng): Move | undefined => {
  const moves = getLegalMoves(state, playerId);
  if (moves.length === 0) return undefined;

  // Rule 1: prefer non-trump defends.
  const defends = moves.filter((m) => m.type === 'defend');
  if (defends.length > 0) {
    const nonTrumpDefends = defends.filter(
      (m) => m.type === 'defend' && m.card.suit !== state.trump,
    );
    const candidates = nonTrumpDefends.length > 0 ? nonTrumpDefends : defends;
    return pickRandom(candidates, rng);
  }

  // Rule 2: bloated hand → prefer cheapest non-trump attack/throw-in.
  const handSize = (state.hands[playerId] ?? []).length;
  if (handSize >= HAND_BLOAT_THRESHOLD) {
    const cardMoves = moves.filter((m) => m.type === 'attack' || m.type === 'throw-in');
    const nonTrump = cardMoves.filter(
      (m) => (m.type === 'attack' || m.type === 'throw-in') && m.card.suit !== state.trump,
    );
    if (nonTrump.length > 0) {
      const cheapest = [...nonTrump].sort((a, b) => {
        const ra = a.type === 'attack' || a.type === 'throw-in' ? RANK_VALUE[a.card.rank] : 0;
        const rb = b.type === 'attack' || b.type === 'throw-in' ? RANK_VALUE[b.card.rank] : 0;
        return ra - rb;
      });
      return cheapest[0];
    }
  }

  return pickRandom(moves, rng);
};

const pickRandom = <T>(arr: readonly T[], rng: Rng): T | undefined => {
  if (arr.length === 0) return undefined;
  const idx = Math.floor(rng.next() * arr.length);
  return arr[idx];
};
