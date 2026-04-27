import { describe, it, expect } from 'vitest';
import { applyMove } from '../rules/apply';
import { card } from '../rules/card';
import { seededRng } from '../rules/deck';
import { getOutcome } from '../rules/end';
import { isLegalMove } from '../rules/moves';
import { createGame } from '../rules/setup';
import type { GameState } from '../rules/state';
import { pickHardMove } from './hard';
import { pickMediumMove } from './medium';

describe('pickHardMove', () => {
  it('returns undefined when the player has no legal moves', () => {
    const s: GameState = {
      seed: 1,
      playerIds: ['p1', 'p2'],
      hands: { p1: [], p2: [card('A', 'spades')] },
      talon: [],
      discard: [],
      trump: 'spades',
      trumpCard: card('6', 'spades'),
      table: [],
      attackerId: 'p1',
      defenderId: 'p2',
      outOrder: [],
      passedPlayers: [],
    };
    expect(pickHardMove(s, 'p2', seededRng(1))).toBeUndefined();
  });

  it('always returns a legal move (many seeds, real games)', () => {
    for (let seed = 0; seed < 30; seed++) {
      const game = createGame({ playerIds: ['p1', 'p2'], seed });
      const move = pickHardMove(game, game.attackerId, seededRng(seed + 17));
      expect(move).toBeDefined();
      if (move) expect(isLegalMove(game, move)).toBe(true);
    }
  });

  it('picks the immediately winning move when one is available', () => {
    // p1 has only the lowest non-trump 6h. Playing it leaves them with 0 cards;
    // game ends with p2 as durak (talon empty, p1 was attacker).
    const s: GameState = {
      seed: 1,
      playerIds: ['p1', 'p2'],
      hands: {
        p1: [card('6', 'hearts')],
        p2: [card('K', 'hearts')],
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
    };
    const move = pickHardMove(s, 'p1', seededRng(1));
    expect(move?.type).toBe('attack');
  });

  it('not strictly worse than medium in head-to-head 1v1 (sim)', () => {
    let hardWins = 0;
    let mediumWins = 0;
    const TRIALS = 20;
    for (let seed = 0; seed < TRIALS; seed++) {
      const initial = createGame({ playerIds: ['hard', 'medium'], seed });
      let s: GameState = initial;
      const rng = seededRng(seed * 23 + 5);
      let safety = 2000;
      while (!getOutcome(s).ended && safety > 0) {
        safety--;
        const candidates = s.playerIds
          .filter((p) => !s.outOrder.includes(p))
          .map((pid) => {
            const move = pid === 'hard' ? pickHardMove(s, pid, rng) : pickMediumMove(s, pid, rng);
            return { pid, move };
          })
          .filter((c) => c.move !== undefined);
        if (candidates.length === 0) break;
        const c = candidates[Math.floor(rng.next() * candidates.length)];
        if (!c?.move) break;
        s = applyMove(s, c.move);
      }
      const outcome = getOutcome(s);
      if (outcome.ended && outcome.durak === 'medium') hardWins++;
      else if (outcome.ended && outcome.durak === 'hard') mediumWins++;
    }
    // Hard is medium + endgame detection — at minimum should keep up.
    expect(hardWins + 4).toBeGreaterThanOrEqual(mediumWins);
  });
});
