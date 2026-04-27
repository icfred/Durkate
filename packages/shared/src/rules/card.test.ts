import { describe, it, expect } from 'vitest';
import { RANKS, RANK_VALUE, SUITS, card, cardEquals, cardKey } from './card';

describe('card', () => {
  it('builds with rank and suit', () => {
    const c = card('A', 'spades');
    expect(c.rank).toBe('A');
    expect(c.suit).toBe('spades');
  });

  it('cardEquals matches identical cards', () => {
    expect(cardEquals(card('A', 'spades'), card('A', 'spades'))).toBe(true);
    expect(cardEquals(card('A', 'spades'), card('A', 'hearts'))).toBe(false);
    expect(cardEquals(card('A', 'spades'), card('K', 'spades'))).toBe(false);
  });

  it('cardKey is stable per card identity', () => {
    expect(cardKey(card('A', 'spades'))).toBe('As');
    expect(cardKey(card('10', 'hearts'))).toBe('10h');
    expect(cardKey(card('6', 'clubs'))).toBe('6c');
  });

  it('RANKS and SUITS are exhaustive', () => {
    expect(RANKS).toHaveLength(9);
    expect(SUITS).toHaveLength(4);
  });

  it('RANK_VALUE is monotonic', () => {
    let prev = 0;
    for (const r of RANKS) {
      const v = RANK_VALUE[r];
      expect(v).toBeGreaterThan(prev);
      prev = v;
    }
  });
});
