import type { Card } from '@durak/shared';
import { RANK_VALUE } from '@durak/shared';

export type SortMode = 'rank' | 'suit' | 'draw';

const SUIT_ORDER: Record<Card['suit'], number> = {
  spades: 0,
  hearts: 1,
  diamonds: 2,
  clubs: 3,
};

export const sortHand = (cards: readonly Card[], mode: SortMode): readonly Card[] => {
  if (mode === 'draw') return cards;
  const out = [...cards];
  if (mode === 'rank') {
    out.sort((a, b) => {
      const rankDelta = RANK_VALUE[a.rank] - RANK_VALUE[b.rank];
      if (rankDelta !== 0) return rankDelta;
      return SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    });
  } else {
    out.sort((a, b) => {
      const suitDelta = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
      if (suitDelta !== 0) return suitDelta;
      return RANK_VALUE[a.rank] - RANK_VALUE[b.rank];
    });
  }
  return out;
};

export const cycleSort = (mode: SortMode): SortMode => {
  if (mode === 'rank') return 'suit';
  if (mode === 'suit') return 'draw';
  return 'rank';
};
