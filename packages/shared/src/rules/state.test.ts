import { describe, it, expect } from 'vitest';
import { card } from './card';
import type { GameState } from './state';
import { viewFor } from './state';

const stub = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 1,
  playerIds: ['p1', 'p2', 'p3'],
  hands: {
    p1: [card('A', 'spades'), card('K', 'spades')],
    p2: [card('Q', 'hearts')],
    p3: [],
  },
  talon: [card('6', 'clubs'), card('7', 'clubs')],
  discard: [card('6', 'hearts')],
  trump: 'spades',
  trumpCard: card('6', 'spades'),
  table: [],
  attackerId: 'p1',
  defenderId: 'p2',
  outOrder: ['p3'],
  passedPlayers: [],
  ...overrides,
});

describe('viewFor', () => {
  it('exposes the requested player’s own hand', () => {
    const view = viewFor(stub(), 'p1');
    expect(view.hand).toHaveLength(2);
    expect(view.hand[0]).toEqual(card('A', 'spades'));
  });

  it('hides opponents’ hands as counts only', () => {
    const view = viewFor(stub(), 'p1');
    expect(view.opponents).toHaveLength(2);
    const p2 = view.opponents.find((o) => o.id === 'p2');
    expect(p2?.cardCount).toBe(1);
    expect(p2).not.toHaveProperty('hand');
    const p3 = view.opponents.find((o) => o.id === 'p3');
    expect(p3?.cardCount).toBe(0);
    expect(p3?.isOut).toBe(true);
  });

  it('reports talon and discard sizes, never contents', () => {
    const view = viewFor(stub(), 'p1');
    expect(view.talonSize).toBe(2);
    expect(view.discardSize).toBe(1);
    expect(view).not.toHaveProperty('talon');
    expect(view).not.toHaveProperty('discard');
  });

  it('forwards trump, trumpCard, and pointers', () => {
    const view = viewFor(stub(), 'p1');
    expect(view.trump).toBe('spades');
    expect(view.trumpCard).toEqual(card('6', 'spades'));
    expect(view.attackerId).toBe('p1');
    expect(view.defenderId).toBe('p2');
  });

  it('returns an empty hand for an unknown player', () => {
    const view = viewFor(stub(), 'unknown');
    expect(view.hand).toEqual([]);
    expect(view.opponents).toHaveLength(3);
  });
});
