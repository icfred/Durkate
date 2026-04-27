import { describe, it, expect } from 'vitest';
import { card } from '../rules/card';
import { seededRng } from '../rules/deck';
import { isLegalMove } from '../rules/moves';
import { createGame } from '../rules/setup';
import type { GameState } from '../rules/state';
import { pickEasyMove } from './easy';

const baseState = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 1,
  playerIds: ['p1', 'p2'],
  hands: {
    p1: [card('A', 'spades'), card('K', 'spades'), card('6', 'hearts')],
    p2: [card('Q', 'hearts'), card('7', 'spades')],
  },
  talon: [],
  discard: [],
  trump: 'spades',
  trumpCard: card('6', 'spades'),
  table: [],
  attackerId: 'p1',
  defenderId: 'p2',
  outOrder: [],
  passedPlayers: [],
  ...overrides,
});

describe('pickEasyMove', () => {
  it('returns undefined when the player has no legal moves', () => {
    const s = baseState();
    expect(pickEasyMove(s, 'p2', seededRng(1))).toBeUndefined();
  });

  it('returns a legal move on real game states (many seeds)', () => {
    for (let seed = 0; seed < 50; seed++) {
      const game = createGame({ playerIds: ['p1', 'p2'], seed });
      const move = pickEasyMove(game, game.attackerId, seededRng(seed + 999));
      expect(move).toBeDefined();
      if (move) expect(isLegalMove(game, move)).toBe(true);
    }
  });

  it('prefers non-trump defends when both options exist', () => {
    const s = baseState({
      table: [{ attack: card('6', 'hearts') }],
      hands: {
        p1: [card('K', 'hearts')],
        p2: [card('Q', 'hearts'), card('7', 'spades')], // Q-hearts (non-trump beats 6-h), 7-spades (trump)
      },
      attackerId: 'p1',
      defenderId: 'p2',
    });
    let nonTrump = 0;
    let trump = 0;
    for (let seed = 0; seed < 50; seed++) {
      const move = pickEasyMove(s, 'p2', seededRng(seed));
      if (move?.type === 'defend') {
        if (move.card.suit === 'spades') trump++;
        else nonTrump++;
      }
    }
    expect(nonTrump).toBeGreaterThan(trump * 5);
  });

  it('with bloated hand, prefers cheapest non-trump attack', () => {
    const s = baseState({
      hands: {
        p1: [
          card('A', 'spades'),
          card('K', 'spades'),
          card('Q', 'spades'),
          card('J', 'spades'),
          card('6', 'hearts'),
          card('7', 'hearts'),
          card('8', 'hearts'),
          card('9', 'hearts'),
        ],
        p2: [card('A', 'hearts')],
      },
      table: [],
      attackerId: 'p1',
      defenderId: 'p2',
    });
    let cheapest = 0;
    let other = 0;
    for (let seed = 0; seed < 30; seed++) {
      const move = pickEasyMove(s, 'p1', seededRng(seed));
      if (move?.type === 'attack') {
        if (move.card.rank === '6' && move.card.suit === 'hearts') cheapest++;
        else other++;
      }
    }
    // Bloated rule should always pick the cheapest non-trump.
    expect(cheapest).toBeGreaterThan(other);
  });
});
