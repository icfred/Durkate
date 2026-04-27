import type { Card } from './card';
import type { Move } from './moves';
import { isLegalMove } from './moves';
import type { GameState, PlayerId, TableSlot } from './state';

export class IllegalMoveError extends Error {
  constructor(
    public readonly move: Move,
    public readonly reason: string,
  ) {
    super(`Illegal move (${move.type}): ${reason}`);
    this.name = 'IllegalMoveError';
  }
}

const removeCardFromHand = (
  hands: Readonly<Record<PlayerId, readonly Card[]>>,
  pid: PlayerId,
  c: Card,
): Record<PlayerId, readonly Card[]> => {
  const hand = hands[pid] ?? [];
  const next = hand.filter((h) => !(h.rank === c.rank && h.suit === c.suit));
  return { ...hands, [pid]: next };
};

const addCardsToHand = (
  hands: Readonly<Record<PlayerId, readonly Card[]>>,
  pid: PlayerId,
  cards: readonly Card[],
): Record<PlayerId, readonly Card[]> => ({
  ...hands,
  [pid]: [...(hands[pid] ?? []), ...cards],
});

const collectTableCards = (table: readonly TableSlot[]): Card[] => {
  const out: Card[] = [];
  for (const slot of table) {
    out.push(slot.attack);
    if (slot.defense) out.push(slot.defense);
  }
  return out;
};

const allAttacksDefended = (table: readonly TableSlot[]): boolean =>
  table.length > 0 && table.every((s) => Boolean(s.defense));

const nextSeat = (playerIds: readonly PlayerId[], pid: PlayerId): PlayerId => {
  const idx = playerIds.indexOf(pid);
  return playerIds[(idx + 1) % playerIds.length] ?? pid;
};

const allNonDefendersPassed = (state: GameState): boolean => {
  for (const pid of state.playerIds) {
    if (pid === state.defenderId) continue;
    if (state.outOrder.includes(pid)) continue;
    if (!state.passedPlayers.includes(pid)) return false;
  }
  return true;
};

const shouldEndRoundCleanly = (state: GameState): boolean =>
  allAttacksDefended(state.table) && allNonDefendersPassed(state);

const endRoundClean = (state: GameState): GameState => {
  // Successful defense: table → discard. Defender wins the round and attacks next.
  const discard = [...state.discard, ...collectTableCards(state.table)];
  const attackerId = state.defenderId;
  const defenderId = nextSeat(state.playerIds, attackerId);
  return {
    ...state,
    discard,
    table: [],
    passedPlayers: [],
    attackerId,
    defenderId,
  };
};

const endRoundTake = (state: GameState): GameState => {
  // Defender takes: all table cards go to defender's hand. Defender skips next attack
  // (player after defender becomes attacker; player after that becomes defender).
  const taken = collectTableCards(state.table);
  const hands = addCardsToHand(state.hands, state.defenderId, taken);
  const attackerId = nextSeat(state.playerIds, state.defenderId);
  const defenderId = nextSeat(state.playerIds, attackerId);
  return {
    ...state,
    hands,
    table: [],
    passedPlayers: [],
    attackerId,
    defenderId,
  };
};

/**
 * Apply a move to a game state. Pure: input is never mutated.
 *
 * Round-end transitions handle table → discard / hand routing and rotate
 * attacker/defender pointers. Talon refill and elimination handling come in M1#5.
 *
 * Throws {@link IllegalMoveError} when the move is not legal in the given state.
 */
export const applyMove = (state: GameState, move: Move): GameState => {
  if (!isLegalMove(state, move)) {
    throw new IllegalMoveError(move, `not legal in current state`);
  }

  switch (move.type) {
    case 'attack':
    case 'throw-in': {
      const hands = removeCardFromHand(state.hands, move.playerId, move.card);
      const table = [...state.table, { attack: move.card }];
      return { ...state, hands, table };
    }
    case 'defend': {
      const hands = removeCardFromHand(state.hands, move.playerId, move.card);
      const table = state.table.map((slot, idx) =>
        idx === move.attackIndex ? { ...slot, defense: move.card } : slot,
      );
      const next: GameState = { ...state, hands, table };
      return shouldEndRoundCleanly(next) ? endRoundClean(next) : next;
    }
    case 'pass': {
      const passedPlayers = [...state.passedPlayers, move.playerId];
      const next: GameState = { ...state, passedPlayers };
      return shouldEndRoundCleanly(next) ? endRoundClean(next) : next;
    }
    case 'take': {
      return endRoundTake(state);
    }
  }
};
