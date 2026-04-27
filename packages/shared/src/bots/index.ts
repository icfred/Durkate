import type { Rng } from '../rules/deck';
import type { Move } from '../rules/moves';
import type { GameState, PlayerId } from '../rules/state';
import { pickEasyMove } from './easy';
import { pickMediumMove } from './medium';
import { pickHardMove } from './hard';

export type Difficulty = 'easy' | 'medium' | 'hard';

export const ALL_DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * Pick a move for a bot at the given difficulty. Returns undefined when the
 * player has no legal moves (e.g. it isn't their turn).
 */
export const pickBotMove = (
  state: GameState,
  playerId: PlayerId,
  difficulty: Difficulty,
  rng: Rng,
): Move | undefined => {
  switch (difficulty) {
    case 'easy':
      return pickEasyMove(state, playerId, rng);
    case 'medium':
      return pickMediumMove(state, playerId, rng);
    case 'hard':
      return pickHardMove(state, playerId, rng);
  }
};

export * from './evaluator';
export * from './easy';
export * from './medium';
export * from './hard';
