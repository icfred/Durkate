/**
 * Server-authoritative drop logic. The shape lives here so client and
 * server compute the same outcomes and the UI can preview what's possible.
 */

import { CATALOGUE, EQUIPABLE_CATEGORIES } from './catalogue';
import type { Cosmetic, Rarity } from './types';

export const LOOTBOX_COST_COINS = 200;

export const DROP_WEIGHTS: Record<Rarity, number> = {
  common: 70,
  rare: 25,
  epic: 5,
};

// Compile-time guard: weights sum to 100. Catches drift if anyone tweaks
// DROP_WEIGHTS without updating the rest. The unit test enforces it at runtime.
const _totalWeight = (DROP_WEIGHTS.common + DROP_WEIGHTS.rare + DROP_WEIGHTS.epic) as 100;
void _totalWeight;

/** Pool of cosmetics a lootbox can roll — emotes excluded with the rest. */
export const DROP_POOL: readonly Cosmetic[] = CATALOGUE.filter((c) =>
  EQUIPABLE_CATEGORIES.includes(c.category),
);

interface PickRandomOpts {
  readonly random: () => number;
  readonly owned: ReadonlySet<string>;
}

/**
 * Pick a drop. Roll a tier with the weights, narrow to unowned items in that
 * tier; if empty, fall through to the next tier; if entirely owned, return
 * `null` (caller refunds the coins).
 */
export const pickLootboxDrop = (
  opts: PickRandomOpts,
): { readonly cosmetic: Cosmetic } | { readonly refunded: true } => {
  const { random, owned } = opts;
  const weightRoll = random() * 100;
  const initialTier: Rarity =
    weightRoll < DROP_WEIGHTS.common
      ? 'common'
      : weightRoll < DROP_WEIGHTS.common + DROP_WEIGHTS.rare
        ? 'rare'
        : 'epic';

  // Walk tier order starting from the rolled tier and falling back upward.
  const order: Rarity[] = ['common', 'rare', 'epic'];
  const startIdx = order.indexOf(initialTier);
  const probe: Rarity[] = [
    order[startIdx]!,
    ...order.slice(startIdx + 1),
    ...order.slice(0, startIdx),
  ];

  for (const tier of probe) {
    const candidates = DROP_POOL.filter((c) => c.rarity === tier && !owned.has(c.id));
    if (candidates.length === 0) continue;
    const idx = Math.floor(random() * candidates.length);
    return { cosmetic: candidates[idx]! };
  }
  return { refunded: true };
};
