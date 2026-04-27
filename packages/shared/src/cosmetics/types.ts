/**
 * Cosmetic categories the player can equip and the rarity tiers they're
 * unlocked at. Card faces (`cf_*`) are intentionally excluded from v1 — only
 * one example card per style is generated, so they can't be applied to a real
 * 36-card deck yet (see `design-system/CLAUDE.md`).
 */

export type Category = 'avatar' | 'cardBack' | 'banner' | 'felt' | 'emote';

export type Rarity = 'common' | 'rare' | 'epic';

export interface Cosmetic {
  /** Stable ID matching the sprite filename (e.g. `av_bear`). */
  readonly id: string;
  readonly category: Category;
  readonly rarity: Rarity;
  readonly name: string;
  /** Path served from the client's public dir (`/sprites/<id>.png`). */
  readonly spritePath: string;
}

/** Equipped state lives on `users/{uid}` as a flat record. */
export interface EquippedCosmetics {
  readonly avatar: string;
  readonly cardBack: string;
  readonly banner: string;
  readonly felt: string;
}
