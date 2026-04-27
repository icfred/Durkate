import { describe, it, expect } from 'vitest';
import { card, cardKey } from './card';
import { createDeck, seededRng, shuffle } from './deck';

describe('deck', () => {
  it('createDeck returns 36 unique cards', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(36);
    const keys = new Set(deck.map(cardKey));
    expect(keys.size).toBe(36);
  });

  it('createDeck contains every rank in every suit', () => {
    const deck = createDeck();
    for (const suit of ['hearts', 'diamonds', 'clubs', 'spades'] as const) {
      for (const rank of ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const) {
        expect(deck.some((c) => c.suit === suit && c.rank === rank)).toBe(true);
      }
    }
  });
});

describe('seededRng', () => {
  it('produces identical sequences for the same seed', () => {
    const a = seededRng(42);
    const b = seededRng(42);
    for (let i = 0; i < 100; i++) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('produces different sequences for different seeds', () => {
    const a = seededRng(1);
    const b = seededRng(2);
    let diffs = 0;
    for (let i = 0; i < 100; i++) {
      if (a.next() !== b.next()) diffs++;
    }
    expect(diffs).toBeGreaterThan(80);
  });

  it('next() always returns a value in [0, 1)', () => {
    const r = seededRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('shuffle', () => {
  const items = [
    card('6', 'hearts'),
    card('7', 'hearts'),
    card('8', 'hearts'),
    card('9', 'hearts'),
  ];

  it('preserves length and contents', () => {
    const shuffled = shuffle(items, seededRng(1));
    expect(shuffled).toHaveLength(items.length);
    expect(new Set(shuffled.map(cardKey))).toEqual(new Set(items.map(cardKey)));
  });

  it('is deterministic given a seed', () => {
    const a = shuffle(items, seededRng(99));
    const b = shuffle(items, seededRng(99));
    expect(a.map(cardKey)).toEqual(b.map(cardKey));
  });

  it('does not mutate input', () => {
    const original = items.map(cardKey);
    shuffle(items, seededRng(123));
    expect(items.map(cardKey)).toEqual(original);
  });

  it('produces different orderings across seeds (sanity check)', () => {
    const orderings = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      orderings.add(shuffle(items, seededRng(seed)).map(cardKey).join('|'));
    }
    expect(orderings.size).toBeGreaterThan(5);
  });
});
