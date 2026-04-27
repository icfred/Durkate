import { describe, expect, it } from 'vitest';
import {
  CATALOGUE,
  cosmeticsByCategory,
  DEFAULT_UNLOCKS,
  EQUIPABLE_CATEGORIES,
  findCosmetic,
} from './catalogue';
import type { Category } from './types';

describe('CATALOGUE', () => {
  it('exposes 25 cosmetics (5 categories × 5 items)', () => {
    expect(CATALOGUE).toHaveLength(25);
  });

  it('has unique ids', () => {
    const ids = new Set(CATALOGUE.map((c) => c.id));
    expect(ids.size).toBe(CATALOGUE.length);
  });

  it.each(['avatar', 'cardBack', 'banner', 'felt', 'emote'] as const)(
    '%s has 3 common, 1 rare, 1 epic',
    (category) => {
      const items = CATALOGUE.filter((c) => c.category === category);
      expect(items).toHaveLength(5);
      expect(items.filter((c) => c.rarity === 'common')).toHaveLength(3);
      expect(items.filter((c) => c.rarity === 'rare')).toHaveLength(1);
      expect(items.filter((c) => c.rarity === 'epic')).toHaveLength(1);
    },
  );

  it('id matches the sprite filename pattern', () => {
    for (const item of CATALOGUE) {
      expect(item.spritePath).toBe(`/sprites/${item.id}.png`);
    }
  });
});

describe('DEFAULT_UNLOCKS', () => {
  it('points at real common items in the catalogue', () => {
    const slots: [keyof typeof DEFAULT_UNLOCKS, Category][] = [
      ['avatar', 'avatar'],
      ['cardBack', 'cardBack'],
      ['banner', 'banner'],
      ['felt', 'felt'],
    ];
    for (const [key, category] of slots) {
      const item = findCosmetic(DEFAULT_UNLOCKS[key]);
      expect(item).toBeDefined();
      expect(item?.category).toBe(category);
      expect(item?.rarity).toBe('common');
    }
  });
});

describe('helpers', () => {
  it('findCosmetic returns undefined for unknown ids', () => {
    expect(findCosmetic('nope_999')).toBeUndefined();
  });

  it('cosmeticsByCategory filters consistently', () => {
    for (const category of EQUIPABLE_CATEGORIES) {
      const items = cosmeticsByCategory(category);
      expect(items.length).toBeGreaterThan(0);
      expect(items.every((c) => c.category === category)).toBe(true);
    }
  });
});
