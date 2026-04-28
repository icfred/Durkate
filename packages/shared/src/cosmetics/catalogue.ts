/**
 * Static catalogue of every cosmetic in the game. The catalogue itself is
 * the source of truth for drop tables and the UI.
 *
 * Rarity per category: 3 common / 1 rare / 1 epic — except `background`
 * which has only 1 per tier (3 total) since rarity tiers are themselves
 * the variants.
 */

import type { Category, Cosmetic, EquippedCosmetics, Rarity } from './types';

const c = (
  id: string,
  category: Category,
  rarity: Rarity,
  name: string,
): Cosmetic => ({ id, category, rarity, name, spritePath: `/sprites/${id}.png` });

export const CATALOGUE: readonly Cosmetic[] = [
  // Avatars — character portraits worn in the player banner.
  c('av_peasant', 'avatar', 'common', 'Peasant'),
  c('av_maiden', 'avatar', 'common', 'Folk Maiden'),
  c('av_skomorokh', 'avatar', 'common', 'Skomorokh'),
  c('av_babushka', 'avatar', 'rare', 'Babushka'),
  c('av_priest', 'avatar', 'epic', 'Starets'),

  // Backgrounds — rarity-tinted backdrop layered behind the avatar.
  c('bg_common', 'background', 'common', 'Plain Parchment'),
  c('bg_rare', 'background', 'rare', 'Sunburst'),
  c('bg_epic', 'background', 'epic', 'Folk Roses'),

  // Card backs — back-of-card pattern for the deck and opponent hands.
  c('cb_geometric', 'cardBack', 'common', 'Geometric'),
  c('cb_crosshatch', 'cardBack', 'common', 'Crosshatch'),
  c('cb_archive', 'cardBack', 'common', 'Archive'),
  c('cb_damask', 'cardBack', 'rare', 'Damask'),
  c('cb_tsar', 'cardBack', 'epic', "Tsar's Crest"),

  // Card fronts — base surface of cards (rank/suit rendered on top in code).
  c('cf_ivory', 'cardFace', 'common', 'Ivory'),
  c('cf_linen', 'cardFace', 'common', 'Linen'),
  c('cf_folk_paper', 'cardFace', 'common', 'Folk Paper'),
  c('cf_kraft', 'cardFace', 'rare', 'Kraft'),
  c('cf_silk', 'cardFace', 'epic', 'Silk'),

  // Table felts — game-table background.
  c('tf_casino', 'felt', 'common', 'Casino Green'),
  c('tf_midnight', 'felt', 'common', 'Midnight Velvet'),
  c('tf_parquet', 'felt', 'common', 'Autumn Parquet'),
  c('tf_frost', 'felt', 'rare', 'Ice Frost'),
  c('tf_kremlin', 'felt', 'epic', 'Kremlin Red'),

  // Emotes — in-game sticker reactions. UI surface lands with M12.
  c('em_sly', 'emote', 'common', 'Sly Wink'),
  c('em_laugh', 'emote', 'common', 'Laugh'),
  c('em_shock', 'emote', 'common', 'Shock'),
  c('em_vodka', 'emote', 'rare', 'Vodka Toast'),
  c('em_bear', 'emote', 'epic', 'Bear Slap'),
];

/** Each new account starts with one common item per equipable category. */
export const DEFAULT_UNLOCKS: EquippedCosmetics = {
  avatar: 'av_peasant',
  background: 'bg_common',
  cardBack: 'cb_geometric',
  cardFace: 'cf_folk_paper',
  felt: 'tf_casino',
};

const BY_ID = new Map(CATALOGUE.map((item) => [item.id, item]));

export const findCosmetic = (id: string): Cosmetic | undefined => BY_ID.get(id);

export const cosmeticsByCategory = (category: Category): readonly Cosmetic[] =>
  CATALOGUE.filter((c) => c.category === category);

/** All categories that can be equipped. Emotes have a wheel, not a slot. */
export const EQUIPABLE_CATEGORIES: readonly Category[] = [
  'avatar',
  'background',
  'cardBack',
  'cardFace',
  'felt',
];
