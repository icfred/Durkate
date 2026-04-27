import type { Card } from './card';
import type { Move } from './moves';
import { isLegalMove } from './moves';
import { MAX_HAND_SIZE } from './setup';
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

const nextActiveSeat = (
  playerIds: readonly PlayerId[],
  outOrder: readonly PlayerId[],
  pid: PlayerId,
): PlayerId => {
  const idx = playerIds.indexOf(pid);
  for (let i = 1; i <= playerIds.length; i++) {
    const candidate = playerIds[(idx + i) % playerIds.length];
    if (!candidate) continue;
    if (!outOrder.includes(candidate)) return candidate;
  }
  return pid;
};

const allNonDefendersPassed = (state: GameState): boolean => {
  for (const pid of state.playerIds) {
    if (pid === state.defenderId) continue;
    if (state.outOrder.includes(pid)) continue;
    // A non-defender with an empty hand can't throw in — treat as passed.
    if ((state.hands[pid] ?? []).length === 0) continue;
    if (!state.passedPlayers.includes(pid)) return false;
  }
  return true;
};

const shouldEndRoundCleanly = (state: GameState): boolean =>
  allAttacksDefended(state.table) && allNonDefendersPassed(state);

/**
 * Refill order: original attacker first, then clockwise around the table
 * skipping out players and the defender, with the defender drawing last.
 */
const refillOrder = (
  playerIds: readonly PlayerId[],
  originalAttackerId: PlayerId,
  defenderId: PlayerId,
  outOrder: readonly PlayerId[],
): PlayerId[] => {
  const order: PlayerId[] = [];
  const startIdx = Math.max(0, playerIds.indexOf(originalAttackerId));
  for (let i = 0; i < playerIds.length; i++) {
    const pid = playerIds[(startIdx + i) % playerIds.length];
    if (!pid) continue;
    if (outOrder.includes(pid)) continue;
    if (pid === defenderId) continue;
    order.push(pid);
  }
  if (!outOrder.includes(defenderId)) order.push(defenderId);
  return order;
};

interface RefillResult {
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>;
  readonly talon: readonly Card[];
  readonly outOrder: readonly PlayerId[];
}

/**
 * Refill all active players' hands to MAX_HAND_SIZE from the talon, in attacker-first order.
 * Then mark any player whose hand is empty (and the talon is exhausted) as out.
 */
const refillAndDetectOuts = (state: GameState, originalAttackerId: PlayerId): RefillResult => {
  const order = refillOrder(state.playerIds, originalAttackerId, state.defenderId, state.outOrder);

  let talon: readonly Card[] = state.talon;
  const newHands: Record<PlayerId, readonly Card[]> = { ...state.hands };

  for (const pid of order) {
    const have = newHands[pid]?.length ?? 0;
    const need = MAX_HAND_SIZE - have;
    if (need <= 0 || talon.length === 0) continue;
    const drawCount = Math.min(need, talon.length);
    newHands[pid] = [...(newHands[pid] ?? []), ...talon.slice(0, drawCount)];
    talon = talon.slice(drawCount);
  }

  const newOutOrder: PlayerId[] = [...state.outOrder];
  if (talon.length === 0) {
    for (const pid of order) {
      if (newOutOrder.includes(pid)) continue;
      if ((newHands[pid]?.length ?? 0) === 0) newOutOrder.push(pid);
    }
  }

  return { hands: newHands, talon, outOrder: newOutOrder };
};

const endRoundClean = (state: GameState): GameState => {
  const originalAttackerId = state.attackerId;
  const discard = [...state.discard, ...collectTableCards(state.table)];
  const stage: GameState = { ...state, discard, table: [], passedPlayers: [] };
  const { hands, talon, outOrder } = refillAndDetectOuts(stage, originalAttackerId);

  // Defender wins the round and attacks next (skip if newly out).
  let attackerId = state.defenderId;
  if (outOrder.includes(attackerId)) {
    attackerId = nextActiveSeat(state.playerIds, outOrder, attackerId);
  }
  const defenderId = nextActiveSeat(state.playerIds, outOrder, attackerId);

  return { ...stage, hands, talon, outOrder, attackerId, defenderId };
};

const endRoundTake = (state: GameState): GameState => {
  const originalAttackerId = state.attackerId;
  const taken = collectTableCards(state.table);
  const handsAfterTake = addCardsToHand(state.hands, state.defenderId, taken);
  const stage: GameState = {
    ...state,
    hands: handsAfterTake,
    table: [],
    passedPlayers: [],
  };
  const { hands, talon, outOrder } = refillAndDetectOuts(stage, originalAttackerId);

  // Defender skipped; the player after the defender attacks next (skip outs).
  const attackerId = nextActiveSeat(state.playerIds, outOrder, state.defenderId);
  const defenderId = nextActiveSeat(state.playerIds, outOrder, attackerId);

  return { ...stage, hands, talon, outOrder, attackerId, defenderId };
};

/**
 * Apply a move's immediate effect WITHOUT resolving the round (no discard, no refill,
 * no rotation). For round-ending moves this returns the "frozen" state right before
 * resolution — useful for UI transitions that want to display the pre-resolution table
 * for a beat before the cards disappear.
 *
 * For 'take', the preview is the unchanged state (the table is still there; resolution
 * is what moves it to the defender's hand).
 */
export const previewMove = (state: GameState, move: Move): GameState => {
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
      return { ...state, hands, table };
    }
    case 'pass': {
      return { ...state, passedPlayers: [...state.passedPlayers, move.playerId] };
    }
    case 'take': {
      return state;
    }
  }
};

/**
 * Apply a move to a game state. Pure: input is never mutated.
 *
 * On a round-end transition (defender takes, or all attacks defended + all attackers passed):
 * - Cards routed to discard or defender's hand
 * - Hands refilled from talon to {@link MAX_HAND_SIZE} in attacker-first order
 * - Players who can no longer be refilled (talon empty, hand empty) are added to outOrder
 * - Attacker / defender pointers rotate to the next active seat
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
