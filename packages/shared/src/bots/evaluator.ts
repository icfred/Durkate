import type { Card, Suit } from '../rules/card';
import { RANK_VALUE } from '../rules/card';
import type { GameState, PlayerId, TableSlot } from '../rules/state';
import type { Move } from '../rules/moves';

/**
 * Heuristic value of a card. Higher = more valuable to keep.
 *
 * Trumps are categorically more valuable than non-trumps; within a suit, higher
 * ranks score higher. Tuning numbers picked by feel; expect to revisit.
 */
export const scoreCard = (card: Card, trump: Suit): number => {
  const rankIndex = RANK_VALUE[card.rank] - RANK_VALUE['6']; // 0..8
  if (card.suit === trump) {
    return 30 + rankIndex * 8;
  }
  return rankIndex * 3;
};

export const collectTableCards = (table: readonly TableSlot[]): Card[] => {
  const out: Card[] = [];
  for (const slot of table) {
    out.push(slot.attack);
    if (slot.defense) out.push(slot.defense);
  }
  return out;
};

/**
 * Heuristic value of a move from `playerId`'s perspective. Higher = better.
 *
 *  - attack / throw-in: cost = -scoreCard(card). Cheaper cards make better attacks.
 *  - defend: cost = -scoreCard(card) PLUS a credit for not taking the table.
 *  - take: penalty proportional to total card value taken plus a flat aversion.
 *  - pass: small positive (free action that often advances the round).
 */
const THROW_IN_DUMP_THRESHOLD = 15;

export const scoreMove = (state: GameState, move: Move): number => {
  const trump = state.trump;
  switch (move.type) {
    case 'attack':
      // On the initial attack, bot must play *something*. Cheapest = best.
      return -scoreCard(move.card, trump);
    case 'throw-in':
      // Throwing in cheap cards is good (off-loads junk, pressures defender);
      // throwing in expensive cards is bad. Cross-over at THROW_IN_DUMP_THRESHOLD.
      return THROW_IN_DUMP_THRESHOLD - scoreCard(move.card, trump);
    case 'defend': {
      // Spending a card now avoids taking the table later. Credit = total table value.
      const tableCredit = collectTableCards(state.table).reduce(
        (s, c) => s + scoreCard(c, trump),
        0,
      );
      // Pro-rate the credit so multi-attack tables don't massively over-incentivise defending.
      return -scoreCard(move.card, trump) + tableCredit / Math.max(1, state.table.length);
    }
    case 'take': {
      const cards = collectTableCards(state.table);
      const taken = cards.reduce((s, c) => s + scoreCard(c, trump), 0);
      return -taken - 50;
    }
    case 'pass':
      // Neutral: ends the round when no good throw-in is available.
      return 0;
  }
};

/**
 * Total value of a player's hand. Used by the hard tier for state evaluation.
 */
export const handValue = (state: GameState, playerId: PlayerId): number => {
  const hand = state.hands[playerId] ?? [];
  return hand.reduce((s, c) => s + scoreCard(c, state.trump), 0);
};

/**
 * Heuristic value of a game state from `playerId`'s perspective. Higher = better.
 *
 * - Smaller hand → closer to going out (winning).
 * - Higher hand value → defensive buffer.
 * - Being marked out is terminal good (you're not the durak).
 */
export const scoreState = (state: GameState, playerId: PlayerId): number => {
  if (state.outOrder.includes(playerId)) return 1000;
  const hand = state.hands[playerId] ?? [];
  const sizePenalty = hand.length * 10;
  const value = handValue(state, playerId);
  return value * 0.5 - sizePenalty;
};
