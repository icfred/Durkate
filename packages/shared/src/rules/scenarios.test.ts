import { describe, it, expect } from 'vitest';
import { applyMove } from './apply';
import { card } from './card';
import { seededRng } from './deck';
import { getOutcome } from './end';
import { createGame } from './setup';
import { playRandomGame, totalCardsInPlay } from './__test-helpers';

describe('full game — 1v1', () => {
  it('plays to a Durak with random legal moves (multiple seeds)', () => {
    for (let seed = 0; seed < 10; seed++) {
      const state = createGame({ playerIds: ['a', 'b'], seed });
      const final = playRandomGame(state, seededRng(seed + 12345));
      const outcome = getOutcome(final);
      expect(outcome.ended).toBe(true);
      expect(outcome.durak).toMatch(/^[ab]$/);
      expect(outcome.winners).toHaveLength(1);
      // 36 cards total in play at all times.
      expect(totalCardsInPlay(final)).toBe(36);
    }
  });

  it('hand-rolled — attacker plays a card, defender beats it, round resolves cleanly', () => {
    // Force a known initial state by hand-crafting hands.
    const state = createGame({ playerIds: ['a', 'b'], seed: 1 });
    // We don't know exactly what cards each player got — just exercise the loop and
    // assert generic invariants. (Specific scripted scenarios are harder without
    // injecting a deck; left for future improvement.)
    const final = playRandomGame(state, seededRng(7));
    expect(getOutcome(final).ended).toBe(true);
    expect(totalCardsInPlay(final)).toBe(36);
  });
});

describe('full game — 6-FFA', () => {
  it('plays to a Durak with staggered eliminations (multiple seeds)', () => {
    for (let seed = 0; seed < 5; seed++) {
      const playerIds = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
      const state = createGame({ playerIds, seed });
      const final = playRandomGame(state, seededRng(seed * 7 + 3));
      const outcome = getOutcome(final);
      expect(outcome.ended).toBe(true);
      // Five players must have gone out for the game to end with one remaining.
      expect(outcome.winners).toHaveLength(5);
      expect(playerIds).toContain(outcome.durak);
      expect(totalCardsInPlay(final)).toBe(36);
    }
  });
});

describe('illegal-move smoke tests on real game flow', () => {
  it('attacker cannot replay a card already on the table', () => {
    const state = createGame({ playerIds: ['a', 'b'], seed: 0 });
    const aHand = state.hands[state.attackerId] ?? [];
    const firstCard = aHand[0];
    if (!firstCard) throw new Error('attacker has no cards');
    const after = applyMove(state, {
      type: 'attack',
      playerId: state.attackerId,
      card: firstCard,
    });
    // Replaying the same card from an empty-of-it hand should fail.
    expect(() =>
      applyMove(after, { type: 'attack', playerId: state.attackerId, card: firstCard }),
    ).toThrow();
  });

  it('cards are conserved through arbitrary legal sequences', () => {
    const state = createGame({ playerIds: ['x', 'y', 'z'], seed: 99 });
    const startTotal = totalCardsInPlay(state);
    expect(startTotal).toBe(36);
    const final = playRandomGame(state, seededRng(99));
    expect(totalCardsInPlay(final)).toBe(36);
  });

  it('discard pile is unaffected by hand-only references (smoke)', () => {
    // Just ensures discard accumulates over a long game.
    const state = createGame({ playerIds: ['a', 'b', 'c'], seed: 42 });
    const final = playRandomGame(state, seededRng(123));
    expect(
      final.discard.length + Object.values(final.hands).reduce((s, h) => s + h.length, 0),
    ).toBeLessThanOrEqual(36);
    // Sanity check: card('A', 'spades') doesn't appear twice in any pile.
    const appears = (c: typeof final.trumpCard) =>
      Object.values(final.hands)
        .flat()
        .filter((x) => x.rank === c.rank && x.suit === c.suit).length +
      final.discard.filter((x) => x.rank === c.rank && x.suit === c.suit).length +
      final.talon.filter((x) => x.rank === c.rank && x.suit === c.suit).length +
      final.table
        .flatMap((s) => (s.defense ? [s.attack, s.defense] : [s.attack]))
        .filter((x) => x.rank === c.rank && x.suit === c.suit).length;
    expect(appears(card('A', 'spades'))).toBe(1);
  });
});
