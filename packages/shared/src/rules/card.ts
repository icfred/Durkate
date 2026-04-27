export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
  readonly suit: Suit;
  readonly rank: Rank;
}

export const RANK_VALUE: Record<Rank, number> = {
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

export const cardEquals = (a: Card, b: Card): boolean => a.rank === b.rank && a.suit === b.suit;

export const cardKey = (c: Card): string => `${c.rank}${c.suit[0] ?? ''}`;
