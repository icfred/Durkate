/**
 * Cosmetic categories the player can equip and the rarity tiers they're
 * unlocked at.
 *
 * Categories:
 * - `avatar`         — character portrait (av_*)
 * - `background`     — rarity-tinted backdrop layered behind the avatar (bg_*)
 * - `cardBack`       — pattern on the back of every card (cb_*)
 * - `cardFace`       — base surface of card fronts (cf_*) — rank/suit overlay in code
 * - `felt`           — table-felt background (tf_*)
 * - `emote`          — sticker reactions (em_*) — wheel UI lands later, not equippable
 */

export type Category =
  | 'avatar'
  | 'background'
  | 'cardBack'
  | 'cardFace'
  | 'felt'
  | 'emote';

export type Rarity = 'common' | 'rare' | 'epic';

export interface Cosmetic {
  /** Stable ID matching the sprite filename (e.g. `av_babushka`). */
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
  readonly background: string;
  readonly cardBack: string;
  readonly cardFace: string;
  readonly felt: string;
}
