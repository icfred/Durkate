import type { Card, Suit } from './card';
import { RANK_VALUE } from './card';
import type { GameState, PlayerId } from './state';

export const MAX_ROUND_SIZE = 6;

export type Move =
  | { readonly type: 'attack'; readonly playerId: PlayerId; readonly card: Card }
  | {
      readonly type: 'defend';
      readonly playerId: PlayerId;
      readonly card: Card;
      readonly attackIndex: number;
    }
  | { readonly type: 'throw-in'; readonly playerId: PlayerId; readonly card: Card }
  | { readonly type: 'take'; readonly playerId: PlayerId }
  | { readonly type: 'pass'; readonly playerId: PlayerId };

export const beats = (defender: Card, attack: Card, trump: Suit): boolean => {
  if (defender.suit === attack.suit) {
    return RANK_VALUE[defender.rank] > RANK_VALUE[attack.rank];
  }
  return defender.suit === trump && attack.suit !== trump;
};

const handHas = (hand: readonly Card[] | undefined, c: Card): boolean =>
  (hand ?? []).some((h) => h.rank === c.rank && h.suit === c.suit);

const ranksOnTable = (state: GameState): Set<string> => {
  const ranks = new Set<string>();
  for (const slot of state.table) {
    ranks.add(slot.attack.rank);
    if (slot.defense) ranks.add(slot.defense.rank);
  }
  return ranks;
};

const undefendedCount = (state: GameState): number => state.table.filter((s) => !s.defense).length;

const canFitMoreThrowIns = (state: GameState): boolean => {
  if (state.table.length >= MAX_ROUND_SIZE) return false;
  const defenderHandSize = state.hands[state.defenderId]?.length ?? 0;
  return undefendedCount(state) + 1 <= defenderHandSize;
};

const isOut = (state: GameState, pid: PlayerId): boolean => state.outOrder.includes(pid);
const hasPassed = (state: GameState, pid: PlayerId): boolean => state.passedPlayers.includes(pid);

export const isLegalMove = (state: GameState, move: Move): boolean => {
  if (isOut(state, move.playerId)) return false;

  switch (move.type) {
    case 'attack': {
      if (state.table.length !== 0) return false;
      if (move.playerId !== state.attackerId) return false;
      return handHas(state.hands[move.playerId], move.card);
    }
    case 'defend': {
      if (move.playerId !== state.defenderId) return false;
      if (!handHas(state.hands[move.playerId], move.card)) return false;
      const slot = state.table[move.attackIndex];
      if (!slot || slot.defense) return false;
      return beats(move.card, slot.attack, state.trump);
    }
    case 'throw-in': {
      if (move.playerId === state.defenderId) return false;
      if (state.table.length === 0) return false;
      if (hasPassed(state, move.playerId)) return false;
      if (!canFitMoreThrowIns(state)) return false;
      if (!handHas(state.hands[move.playerId], move.card)) return false;
      return ranksOnTable(state).has(move.card.rank);
    }
    case 'take': {
      if (move.playerId !== state.defenderId) return false;
      if (state.table.length === 0) return false;
      return state.table.some((s) => !s.defense);
    }
    case 'pass': {
      if (move.playerId === state.defenderId) return false;
      if (state.table.length === 0) return false;
      return !hasPassed(state, move.playerId);
    }
  }
};

export const getLegalMoves = (state: GameState, playerId: PlayerId): Move[] => {
  if (isOut(state, playerId)) return [];

  const moves: Move[] = [];
  const hand = state.hands[playerId] ?? [];

  // Initial attack: only the attacker, only when table is empty.
  if (state.table.length === 0) {
    if (playerId === state.attackerId) {
      for (const card of hand) {
        moves.push({ type: 'attack', playerId, card });
      }
    }
    return moves;
  }

  // Defender role
  if (playerId === state.defenderId) {
    for (const [idx, slot] of state.table.entries()) {
      if (slot.defense) continue;
      for (const card of hand) {
        if (beats(card, slot.attack, state.trump)) {
          moves.push({ type: 'defend', playerId, card, attackIndex: idx });
        }
      }
    }
    if (state.table.some((s) => !s.defense)) {
      moves.push({ type: 'take', playerId });
    }
    return moves;
  }

  // Throw-in / pass role: any non-defender, after the initial attack is on the table.
  if (!hasPassed(state, playerId)) {
    if (canFitMoreThrowIns(state)) {
      const onTable = ranksOnTable(state);
      for (const card of hand) {
        if (onTable.has(card.rank)) {
          moves.push({ type: 'throw-in', playerId, card });
        }
      }
    }
    moves.push({ type: 'pass', playerId });
  }

  return moves;
};
