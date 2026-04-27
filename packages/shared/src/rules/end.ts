import type { GameState, PlayerId } from './state';

export interface Outcome {
  readonly ended: boolean;
  /** The "fool" — last player still holding cards. Present only when the game has ended. */
  readonly durak?: PlayerId;
  /** All other players, in elimination order (i.e., outOrder). Present only when the game has ended. */
  readonly winners?: readonly PlayerId[];
}

/**
 * The game ends when only one active player remains. That player is the Durak (loser);
 * everyone else has won, in their elimination order.
 */
export const getOutcome = (state: GameState): Outcome => {
  const active = state.playerIds.filter((id) => !state.outOrder.includes(id));
  if (active.length > 1) return { ended: false };
  const durak = active[0];
  if (!durak) return { ended: false };
  return {
    ended: true,
    durak,
    winners: state.outOrder,
  };
};
