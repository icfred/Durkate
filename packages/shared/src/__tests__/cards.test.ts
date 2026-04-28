import { describe, expect, it } from 'vitest';
import { RANKS, SUITS, buildDeck, rankIndex } from '../cards';

describe('buildDeck', () => {
  it('produces 36 cards (4 suits × 9 ranks)', () => {
    expect(buildDeck()).toHaveLength(36);
  });

  it('covers every suit×rank combination', () => {
    const deck = buildDeck();
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        expect(deck.some((c) => c.suit === suit && c.rank === rank)).toBe(true);
      }
    }
  });

  it('contains no duplicates', () => {
    const deck = buildDeck();
    const ids = new Set(deck.map((c) => `${c.suit}-${c.rank}`));
    expect(ids.size).toBe(36);
  });

  it('starts at rank 6 (no rank below 6 exists)', () => {
    expect(RANKS[0]).toBe('6');
    expect(RANKS).not.toContain('2');
    expect(RANKS).not.toContain('3');
    expect(RANKS).not.toContain('4');
    expect(RANKS).not.toContain('5');
  });
});

describe('rankIndex', () => {
  it('orders 6 < 7 < ... < A', () => {
    for (let i = 1; i < RANKS.length; i++) {
      const prev = RANKS[i - 1];
      const curr = RANKS[i];
      if (prev === undefined || curr === undefined) throw new Error('unreachable');
      expect(rankIndex(prev)).toBeLessThan(rankIndex(curr));
    }
  });

  it('orders J < Q < K < A', () => {
    expect(rankIndex('J')).toBeLessThan(rankIndex('Q'));
    expect(rankIndex('Q')).toBeLessThan(rankIndex('K'));
    expect(rankIndex('K')).toBeLessThan(rankIndex('A'));
  });
});
