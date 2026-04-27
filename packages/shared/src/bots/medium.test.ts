import { describe, it, expect } from 'vitest';
import { card } from '../rules/card';
import { seededRng } from '../rules/deck';
import { applyMove, isLegalMove } from '../rules/index';
import { createGame } from '../rules/setup';
import { getOutcome } from '../rules/end';
import type { GameState } from '../rules/state';
import { pickMediumMove } from './medium';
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

describe('pickMediumMove', () => {
  it('returns undefined when the player has no legal moves', () => {
    const s = baseState();
    expect(pickMediumMove(s, 'p2', seededRng(1))).toBeUndefined();
  });

  it('always returns a legal move (many seeds, real games)', () => {
    for (let seed = 0; seed < 50; seed++) {
      const game = createGame({ playerIds: ['p1', 'p2'], seed });
      const move = pickMediumMove(game, game.attackerId, seededRng(seed + 7));
      expect(move).toBeDefined();
      if (move) expect(isLegalMove(game, move)).toBe(true);
    }
  });

  it('on initial attack, prefers the cheapest non-trump card', () => {
    const s = baseState({
      hands: {
        p1: [card('6', 'hearts'), card('A', 'spades'), card('K', 'spades')],
        p2: [card('Q', 'hearts')],
      },
      table: [],
      attackerId: 'p1',
      defenderId: 'p2',
    });
    const move = pickMediumMove(s, 'p1', seededRng(1));
    expect(move?.type).toBe('attack');
    if (move?.type === 'attack') {
      expect(move.card).toEqual(card('6', 'hearts'));
    }
  });

  it('uses the cheapest sufficient defense', () => {
    const s = baseState({
      hands: {
        p1: [],
        p2: [card('K', 'hearts'), card('A', 'hearts'), card('6', 'spades')],
      },
      table: [{ attack: card('Q', 'hearts') }],
      attackerId: 'p1',
      defenderId: 'p2',
    });
    const move = pickMediumMove(s, 'p2', seededRng(1));
    // K-hearts (low non-trump beat) is cheaper than A-hearts (higher non-trump) and
    // far cheaper than 6-spades (trump). Expect K-hearts.
    expect(move?.type).toBe('defend');
    if (move?.type === 'defend') {
      expect(move.card).toEqual(card('K', 'hearts'));
    }
  });

  it('beats easy in head-to-head 1v1 (sim)', () => {
    let mediumWins = 0;
    let easyWins = 0;
    const TRIALS = 20;
    for (let seed = 0; seed < TRIALS; seed++) {
      const initial = createGame({ playerIds: ['medium', 'easy'], seed });
      let s: GameState = initial;
      const rng = seededRng(seed * 13 + 1);
      let safety = 2000;
      while (!getOutcome(s).ended && safety > 0) {
        safety--;
        const candidates = s.playerIds
          .filter((p) => !s.outOrder.includes(p))
          .map((pid) => {
            const move = pid === 'medium' ? pickMediumMove(s, pid, rng) : pickEasyMove(s, pid, rng);
            return { pid, move };
          })
          .filter((c) => c.move !== undefined);
        if (candidates.length === 0) break;
        const c = candidates[Math.floor(rng.next() * candidates.length)];
        if (!c?.move) break;
        s = applyMove(s, c.move);
      }
      const outcome = getOutcome(s);
      if (outcome.ended && outcome.durak === 'easy') mediumWins++;
      else if (outcome.ended && outcome.durak === 'medium') easyWins++;
    }
    // Medium shouldn't be strictly worse than easy. Loose bound — variance is high
    // at this trial count, and the heuristic is intentionally simple.
    expect(mediumWins).toBeGreaterThanOrEqual(easyWins);
  });
});
