import {
  beats,
  getLegalMoves,
  type Card,
  type GameState,
  type Move,
  type PlayerId,
  type PlayerView,
} from '@durak/shared';

const cardKey = (c: Card): string => `${c.rank}|${c.suit}`;

export interface PlayHints {
  readonly legalCardKeys: ReadonlySet<string>;
  readonly canTake: boolean;
  readonly canPass: boolean;
  readonly hasAnyMove: boolean;
  readonly stuckPrompt: string | null;
}

export const computeHints = (state: GameState, playerId: PlayerId): PlayHints => {
  const moves = getLegalMoves(state, playerId);
  const keys = new Set<string>();
  let canTake = false;
  let canPass = false;
  for (const m of moves) {
    if (m.type === 'attack' || m.type === 'defend' || m.type === 'throw-in') {
      keys.add(cardKey(m.card));
    } else if (m.type === 'take') {
      canTake = true;
    } else if (m.type === 'pass') {
      canPass = true;
    }
  }

  let stuckPrompt: string | null = null;
  if (state.defenderId === playerId) {
    const hasDefend = moves.some((m) => m.type === 'defend');
    if (!hasDefend && canTake) {
      stuckPrompt = 'no legal defends — press T to take';
    }
  } else if (state.table.length > 0) {
    const hasThrowIn = moves.some((m) => m.type === 'throw-in');
    if (!hasThrowIn && canPass) {
      stuckPrompt = 'no legal throw-ins — press P to pass';
    }
  }

  return {
    legalCardKeys: keys,
    canTake,
    canPass,
    hasAnyMove: moves.length > 0,
    stuckPrompt,
  };
};

export const isCardLegal = (hints: PlayHints, card: Card): boolean =>
  hints.legalCardKeys.has(cardKey(card));

/**
 * Reason a card cannot be played in the current view. Returns null if the card is legal.
 */
export const reasonCardIllegal = (
  view: PlayerView,
  card: Card,
  localPlayerId: PlayerId,
  hints: PlayHints,
  focusedAttackIndex: number,
): string | null => {
  if (isCardLegal(hints, card)) return null;
  if (!hints.hasAnyMove) return 'not your turn';

  if (view.defenderId === localPlayerId) {
    const slot = view.table[focusedAttackIndex] ?? view.table.find((s) => !s.defense);
    if (!slot) return 'no attack to defend';
    if (slot.defense) return 'attack already defended';
    if (card.suit === slot.attack.suit) return 'needs higher rank of same suit';
    if (card.suit !== view.trump) return 'must be same suit or trump';
    if (!beats(card, slot.attack, view.trump)) return 'higher trump required';
    return 'cannot defend this attack';
  }

  if (view.attackerId === localPlayerId && view.table.length === 0) {
    return 'no obvious reason'; // shouldn't happen — initial attack legalises any card
  }

  if (view.table.length > 0) {
    return 'rank not on the table';
  }

  return 'not your turn';
};

export const targetStateFor = (
  view: PlayerView,
  card: Card | undefined,
  localPlayerId: PlayerId,
  focusedAttackIndex: number,
): 'beats' | 'fails' | null => {
  if (!card) return null;
  if (view.defenderId !== localPlayerId) return null;
  const slot = view.table[focusedAttackIndex];
  if (!slot || slot.defense) return null;
  return beats(card, slot.attack, view.trump) ? 'beats' : 'fails';
};

// Re-exported helper so other modules don't have to import @durak/shared just for Move typing.
export type { Move };
