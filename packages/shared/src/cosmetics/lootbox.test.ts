import { describe, expect, it } from 'vitest';
import { DROP_POOL, DROP_WEIGHTS, pickLootboxDrop } from './lootbox';

const seededRandom = (seed: number): (() => number) => {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

describe('pickLootboxDrop', () => {
  it('drop pool excludes emotes', () => {
    expect(DROP_POOL.every((c) => c.category !== 'emote')).toBe(true);
    // 4 standard categories × 5 items + 3 background tiers = 23
    expect(DROP_POOL).toHaveLength(23);
  });

  it('weights sum to 100', () => {
    expect(DROP_WEIGHTS.common + DROP_WEIGHTS.rare + DROP_WEIGHTS.epic).toBe(100);
  });

  it('returns a cosmetic the user does not yet own', () => {
    const random = seededRandom(7);
    const owned = new Set<string>();
    const result = pickLootboxDrop({ random, owned });
    expect('cosmetic' in result).toBe(true);
    if ('cosmetic' in result) {
      expect(owned.has(result.cosmetic.id)).toBe(false);
    }
  });

  it('refunds when every drop pool item is owned', () => {
    const owned = new Set(DROP_POOL.map((c) => c.id));
    const result = pickLootboxDrop({ random: seededRandom(1), owned });
    expect(result).toEqual({ refunded: true });
  });

  it('falls through to a higher tier when the rolled tier is exhausted', () => {
    // Own every common: a common roll should still return SOMETHING.
    const owned = new Set(DROP_POOL.filter((c) => c.rarity === 'common').map((c) => c.id));
    // seed that produces a low first roll → common tier
    const random = seededRandom(3);
    const result = pickLootboxDrop({ random, owned });
    expect('cosmetic' in result).toBe(true);
    if ('cosmetic' in result) {
      expect(['rare', 'epic']).toContain(result.cosmetic.rarity);
    }
  });
});
