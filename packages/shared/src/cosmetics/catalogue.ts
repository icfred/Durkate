/**
 * Static catalogue of every cosmetic in the game. Names + rarities mirror
 * `design-system/mockups/cosmetics-catalogue.html`. Rarity per category is
 * 3 common / 1 rare / 1 epic per the design-system rules. The catalogue
 * itself is the source of truth for drop tables and the UI.
 */

import type { Category, Cosmetic, EquippedCosmetics, Rarity } from './types';

const c = (
  id: string,
  category: Category,
  rarity: Rarity,
  name: string,
): Cosmetic => ({ id, category, rarity, name, spritePath: `/sprites/${id}.png` });

export const CATALOGUE: readonly Cosmetic[] = [
  // Avatars — pixel sprites worn in the player banner.
  c('av_bear', 'avatar', 'common', 'Misha'),
  c('av_kosmonavt', 'avatar', 'common', 'Kosmonavt'),
  c('av_soldat', 'avatar', 'common', 'Soldat'),
  c('av_babushka', 'avatar', 'rare', 'Babushka'),
  c('av_fox', 'avatar', 'epic', 'Sly Lisa'),

  // Card backs — back-of-card pattern for the deck and opponent hands.
  c('cb_geometric', 'cardBack', 'common', 'Geometric'),
  c('cb_crosshatch', 'cardBack', 'common', 'Crosshatch'),
  c('cb_archive', 'cardBack', 'common', 'Archive'),
  c('cb_damask', 'cardBack', 'rare', 'Damask'),
  c('cb_tsar', 'cardBack', 'epic', "Tsar's Crest"),

  // Banner frames — chrome around avatar + name during table play.
  c('bn_wood', 'banner', 'common', 'Carved Oak'),
  c('bn_brass', 'banner', 'common', 'Brass Plate'),
  c('bn_paper', 'banner', 'common', 'Paper Tape'),
  c('bn_folk', 'banner', 'rare', 'Folk Embroidery'),
  c('bn_neon', 'banner', 'epic', 'Neon Cyrillic'),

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
  avatar: 'av_kosmonavt',
  cardBack: 'cb_geometric',
  banner: 'bn_paper',
  felt: 'tf_casino',
};

const BY_ID = new Map(CATALOGUE.map((item) => [item.id, item]));

export const findCosmetic = (id: string): Cosmetic | undefined => BY_ID.get(id);

export const cosmeticsByCategory = (category: Category): readonly Cosmetic[] =>
  CATALOGUE.filter((c) => c.category === category);

/** All categories that can be equipped. Emotes have a wheel, not a slot. */
export const EQUIPABLE_CATEGORIES: readonly Category[] = [
  'avatar',
  'cardBack',
  'banner',
  'felt',
];
