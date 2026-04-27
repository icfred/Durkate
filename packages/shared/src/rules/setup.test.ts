import { describe, it, expect } from 'vitest';
import { RANK_VALUE } from './card';
import { createGame } from './setup';

describe('createGame', () => {
  it('rejects fewer than 2 players', () => {
    expect(() => createGame({ playerIds: ['a'], seed: 1 })).toThrow();
  });

  it('rejects more than 6 players', () => {
    expect(() => createGame({ playerIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], seed: 1 })).toThrow();
  });

  it('rejects duplicate playerIds', () => {
    expect(() => createGame({ playerIds: ['a', 'a'], seed: 1 })).toThrow();
  });

  it.each([
    { n: 2, expectedHandSize: 6 },
    { n: 3, expectedHandSize: 6 },
    { n: 4, expectedHandSize: 6 },
    { n: 5, expectedHandSize: 6 },
    { n: 6, expectedHandSize: 5 },
  ])('deals $expectedHandSize cards each for $n players', ({ n, expectedHandSize }) => {
    const playerIds = Array.from({ length: n }, (_, i) => `p${(i + 1).toString()}`);
    const state = createGame({ playerIds, seed: 42 });
    for (const pid of playerIds) {
      expect(state.hands[pid]).toHaveLength(expectedHandSize);
    }
  });

  it('conserves all 36 cards across hands + talon + discard + trump', () => {
    const state = createGame({ playerIds: ['p1', 'p2', 'p3', 'p4'], seed: 42 });
    const total =
      Object.values(state.hands).reduce((sum, h) => sum + h.length, 0) +
      state.talon.length +
      state.discard.length;
    expect(total).toBe(36);
  });

  it('places the trump card at the bottom of the talon (last to draw)', () => {
    const state = createGame({ playerIds: ['p1', 'p2'], seed: 7 });
    expect(state.talon[state.talon.length - 1]).toEqual(state.trumpCard);
    expect(state.trump).toBe(state.trumpCard.suit);
  });

  it('is deterministic for a given seed', () => {
    const a = createGame({ playerIds: ['p1', 'p2', 'p3'], seed: 100 });
    const b = createGame({ playerIds: ['p1', 'p2', 'p3'], seed: 100 });
    expect(a).toEqual(b);
  });

  it('produces different deals for different seeds', () => {
    const a = createGame({ playerIds: ['p1', 'p2'], seed: 1 });
    const b = createGame({ playerIds: ['p1', 'p2'], seed: 2 });
    expect(a.hands).not.toEqual(b.hands);
  });

  it('first attacker holds the lowest-rank trump card (when any trump is in play)', () => {
    // Probabilistically: across many seeds, the attacker should always satisfy the rule
    // unless no trumps are dealt (extremely rare for our deck size).
    for (let seed = 0; seed < 50; seed++) {
      const state = createGame({ playerIds: ['p1', 'p2', 'p3'], seed });
      const attackerHand = state.hands[state.attackerId] ?? [];
      const attackerTrumps = attackerHand
        .filter((c) => c.suit === state.trump)
        .map((c) => RANK_VALUE[c.rank]);

      let lowestSeenAcrossOthers = Infinity;
      for (const pid of state.playerIds) {
        if (pid === state.attackerId) continue;
        const hand = state.hands[pid] ?? [];
        for (const c of hand) {
          if (c.suit === state.trump && RANK_VALUE[c.rank] < lowestSeenAcrossOthers) {
            lowestSeenAcrossOthers = RANK_VALUE[c.rank];
          }
        }
      }

      if (attackerTrumps.length === 0) {
        // Fallback: nobody has trumps OR attacker has none and is the first-seat fallback.
        // Either way, no other player should have a trump strictly lower than +Infinity.
        expect(lowestSeenAcrossOthers).toBe(Infinity);
        continue;
      }
      const lowestAttacker = Math.min(...attackerTrumps);
      expect(lowestAttacker).toBeLessThanOrEqual(lowestSeenAcrossOthers);
    }
  });

  it('defender is the next seat clockwise from the attacker', () => {
    const state = createGame({ playerIds: ['p1', 'p2', 'p3', 'p4'], seed: 5 });
    const ai = state.playerIds.indexOf(state.attackerId);
    const expectedDefender = state.playerIds[(ai + 1) % state.playerIds.length];
    expect(state.defenderId).toBe(expectedDefender);
  });

  it('starts with empty table, empty discard, empty outOrder', () => {
    const state = createGame({ playerIds: ['p1', 'p2'], seed: 1 });
    expect(state.table).toEqual([]);
    expect(state.discard).toEqual([]);
    expect(state.outOrder).toEqual([]);
  });
});
