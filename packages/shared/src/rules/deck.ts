import type { Card } from './card';
import { RANKS, SUITS, card } from './card';

export type Deck = readonly Card[];

export const createDeck = (): Deck =>
  SUITS.flatMap((suit) => RANKS.map((rank) => card(rank, suit)));

export interface Rng {
  next(): number;
}

/**
 * mulberry32: small, well-known PRNG. Deterministic given seed.
 */
export const seededRng = (seed: number): Rng => {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
};

export const shuffle = <T>(items: readonly T[], rng: Rng): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a === undefined || b === undefined) continue;
    result[i] = b;
    result[j] = a;
  }
  return result;
};
