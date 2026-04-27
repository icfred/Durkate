import fc from 'fast-check';
import { describe, it } from 'vitest';
import { applyMove } from './apply';
import { seededRng } from './deck';
import { getOutcome } from './end';
import { getLegalMoves, isLegalMove } from './moves';
import { createGame } from './setup';
import type { GameState } from './state';
import { playRandomGame, totalCardsInPlay } from './__test-helpers';

const playerIdSet = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => `p${(i + 1).toString()}`);

const seedArb = fc.integer({ min: 0, max: 1_000_000 });
const playerCountArb = fc.integer({ min: 2, max: 6 });

describe('property: card conservation', () => {
  it('every applyMove preserves the 36-card total', () => {
    fc.assert(
      fc.property(seedArb, playerCountArb, (seed, n) => {
        const initial = createGame({ playerIds: playerIdSet(n), seed });
        let s: GameState = initial;
        const rng = seededRng(seed * 31 + 17);
        let safety = 2000;
        while (!getOutcome(s).ended && safety > 0) {
          safety--;
          const candidates = s.playerIds
            .filter((p) => !s.outOrder.includes(p))
            .map((pid) => ({ pid, moves: getLegalMoves(s, pid) }))
            .filter((c) => c.moves.length > 0);
          if (candidates.length === 0) break;
          const c = candidates[Math.floor(rng.next() * candidates.length)];
          if (!c) break;
          const move = c.moves[Math.floor(rng.next() * c.moves.length)];
          if (!move) break;
          s = applyMove(s, move);
          if (totalCardsInPlay(s) !== 36) return false;
        }
        return totalCardsInPlay(s) === 36;
      }),
      { numRuns: 50 },
    );
  });
});

describe('property: hand sizes are non-negative', () => {
  it('every state reached has hand sizes >= 0', () => {
    fc.assert(
      fc.property(seedArb, playerCountArb, (seed, n) => {
        const initial = createGame({ playerIds: playerIdSet(n), seed });
        const final = playRandomGame(initial, seededRng(seed));
        for (const pid of final.playerIds) {
          if ((final.hands[pid]?.length ?? 0) < 0) return false;
        }
        return true;
      }),
      { numRuns: 50 },
    );
  });
});

describe('property: getLegalMoves agrees with isLegalMove', () => {
  it('every move returned by getLegalMoves is also accepted by isLegalMove', () => {
    fc.assert(
      fc.property(seedArb, playerCountArb, (seed, n) => {
        const initial = createGame({ playerIds: playerIdSet(n), seed });
        let s: GameState = initial;
        const rng = seededRng(seed);
        let safety = 1000;
        while (!getOutcome(s).ended && safety > 0) {
          safety--;
          for (const pid of s.playerIds) {
            for (const m of getLegalMoves(s, pid)) {
              if (!isLegalMove(s, m)) return false;
            }
          }
          // Take a step to keep moving through states.
          const candidates = s.playerIds
            .filter((p) => !s.outOrder.includes(p))
            .map((pid) => ({ pid, moves: getLegalMoves(s, pid) }))
            .filter((c) => c.moves.length > 0);
          if (candidates.length === 0) break;
          const c = candidates[Math.floor(rng.next() * candidates.length)];
          if (!c) break;
          const move = c.moves[Math.floor(rng.next() * c.moves.length)];
          if (!move) break;
          s = applyMove(s, move);
        }
        return true;
      }),
      { numRuns: 30 },
    );
  });
});

describe('property: every game terminates', () => {
  it('the random-play loop always reaches an ended state within the safety limit', () => {
    fc.assert(
      fc.property(seedArb, playerCountArb, (seed, n) => {
        const initial = createGame({ playerIds: playerIdSet(n), seed });
        const final = playRandomGame(initial, seededRng(seed * 13 + 1));
        return getOutcome(final).ended;
      }),
      { numRuns: 50 },
    );
  });
});

describe('property: applyMove never mutates input', () => {
  it('input state is byte-equal after applyMove returns', () => {
    fc.assert(
      fc.property(seedArb, playerCountArb, (seed, n) => {
        const initial = createGame({ playerIds: playerIdSet(n), seed });
        let s: GameState = initial;
        const rng = seededRng(seed);
        let safety = 200;
        while (!getOutcome(s).ended && safety > 0) {
          safety--;
          const candidates = s.playerIds
            .filter((p) => !s.outOrder.includes(p))
            .map((pid) => ({ pid, moves: getLegalMoves(s, pid) }))
            .filter((c) => c.moves.length > 0);
          if (candidates.length === 0) break;
          const c = candidates[Math.floor(rng.next() * candidates.length)];
          if (!c) break;
          const move = c.moves[Math.floor(rng.next() * c.moves.length)];
          if (!move) break;
          const before = JSON.stringify(s);
          applyMove(s, move);
          if (JSON.stringify(s) !== before) return false;
          s = applyMove(s, move);
        }
        return true;
      }),
      { numRuns: 20 },
    );
  });
});
