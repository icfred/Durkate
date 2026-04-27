import type { Card, Suit } from './card';

export type PlayerId = string;

export interface TableSlot {
  readonly attack: Card;
  readonly defense?: Card;
}

/**
 * Authoritative game state. Held by the server; clients only ever see PlayerView.
 *
 * Shot clock is intentionally absent here — added in M3 when networked play needs it.
 */
export interface GameState {
  readonly seed: number;
  readonly playerIds: readonly PlayerId[];
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>;
  readonly talon: readonly Card[];
  readonly discard: readonly Card[];
  readonly trump: Suit;
  readonly trumpCard: Card;
  readonly table: readonly TableSlot[];
  readonly attackerId: PlayerId;
  readonly defenderId: PlayerId;
  /** Players who have gone out, in elimination order. */
  readonly outOrder: readonly PlayerId[];
  /** Non-defenders who've signalled "pass" this round; cleared at round end. */
  readonly passedPlayers: readonly PlayerId[];
}

export interface OpponentView {
  readonly id: PlayerId;
  readonly cardCount: number;
  readonly isOut: boolean;
}

export interface PlayerView {
  readonly playerId: PlayerId;
  readonly hand: readonly Card[];
  readonly opponents: readonly OpponentView[];
  readonly talonSize: number;
  readonly discardSize: number;
  readonly trump: Suit;
  readonly trumpCard: Card;
  readonly table: readonly TableSlot[];
  readonly attackerId: PlayerId;
  readonly defenderId: PlayerId;
  readonly passedPlayers: readonly PlayerId[];
}

export const viewFor = (state: GameState, playerId: PlayerId): PlayerView => {
  const hand = state.hands[playerId] ?? [];
  const opponents: OpponentView[] = state.playerIds
    .filter((id) => id !== playerId)
    .map((id) => ({
      id,
      cardCount: state.hands[id]?.length ?? 0,
      isOut: state.outOrder.includes(id),
    }));

  return {
    playerId,
    hand,
    opponents,
    talonSize: state.talon.length,
    discardSize: state.discard.length,
    trump: state.trump,
    trumpCard: state.trumpCard,
    table: state.table,
    attackerId: state.attackerId,
    defenderId: state.defenderId,
    passedPlayers: state.passedPlayers,
  };
};
