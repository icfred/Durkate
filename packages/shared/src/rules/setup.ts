import type { Card, Suit } from './card';
import { RANK_VALUE } from './card';
import { createDeck, seededRng, shuffle } from './deck';
import type { GameState, PlayerId } from './state';

const DECK_SIZE = 36;
export const MAX_HAND_SIZE = 6;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;

export interface CreateGameOptions {
  readonly playerIds: readonly PlayerId[];
  readonly seed: number;
}

/**
 * Find the player who should attack first: lowest-rank trump in hand.
 * If nobody holds any trump, falls back to the first seat (deterministic).
 */
const findFirstAttacker = (
  hands: Readonly<Record<PlayerId, readonly Card[]>>,
  playerIds: readonly PlayerId[],
  trump: Suit,
): PlayerId => {
  const fallback = playerIds[0];
  if (!fallback) throw new Error('findFirstAttacker: empty playerIds');

  let bestPlayerId = fallback;
  let bestValue = Infinity;
  let foundAny = false;

  for (const pid of playerIds) {
    const hand = hands[pid] ?? [];
    for (const c of hand) {
      if (c.suit === trump && RANK_VALUE[c.rank] < bestValue) {
        bestValue = RANK_VALUE[c.rank];
        bestPlayerId = pid;
        foundAny = true;
      }
    }
  }

  return foundAny ? bestPlayerId : fallback;
};

/**
 * Create a fresh game.
 *
 * Deal pattern (Podkidnoy, 36-card deck):
 * - Shuffle deck with the seed.
 * - Trump card = bottom of the talon (drawn last). Its suit is the round trump.
 * - Each player gets `min(6, floor(35 / N))` cards: 6 each for 2..5 players, 5 each for 6 players.
 * - Remaining cards form the talon mid-stack, with the trump card appended at the bottom.
 * - First attacker holds the lowest-rank trump (fallback: first seat if nobody has any trump).
 * - Defender = next seat clockwise.
 */
export const createGame = ({ playerIds, seed }: CreateGameOptions): GameState => {
  if (playerIds.length < MIN_PLAYERS || playerIds.length > MAX_PLAYERS) {
    throw new Error(
      `createGame: playerIds length must be ${String(MIN_PLAYERS)}..${String(MAX_PLAYERS)}, got ${String(playerIds.length)}`,
    );
  }
  if (new Set(playerIds).size !== playerIds.length) {
    throw new Error('createGame: playerIds must be unique');
  }

  const rng = seededRng(seed);
  const shuffled = shuffle(createDeck(), rng);

  const trumpCard = shuffled[shuffled.length - 1];
  if (!trumpCard) throw new Error('createGame: shuffled deck has no cards');
  const trump = trumpCard.suit;

  const handSize = Math.min(MAX_HAND_SIZE, Math.floor((DECK_SIZE - 1) / playerIds.length));

  const hands: Record<PlayerId, readonly Card[]> = {};
  for (const [i, pid] of playerIds.entries()) {
    hands[pid] = shuffled.slice(i * handSize, (i + 1) * handSize);
  }

  const talonMid = shuffled.slice(playerIds.length * handSize, shuffled.length - 1);
  const talon: readonly Card[] = [...talonMid, trumpCard];

  const attackerId = findFirstAttacker(hands, playerIds, trump);
  const attackerIdx = playerIds.indexOf(attackerId);
  const defenderId = playerIds[(attackerIdx + 1) % playerIds.length];
  if (!defenderId) throw new Error('createGame: failed to determine defender');

  return {
    seed,
    playerIds,
    hands,
    talon,
    discard: [],
    trump,
    trumpCard,
    table: [],
    attackerId,
    defenderId,
    outOrder: [],
    passedPlayers: [],
  };
};
