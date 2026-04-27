import { describe, it, expect } from 'vitest';
import { card } from './card';
import { getOutcome } from './end';
import type { GameState } from './state';

const stub = (overrides: Partial<GameState>): GameState => ({
  seed: 1,
  playerIds: ['p1', 'p2', 'p3'],
  hands: { p1: [], p2: [], p3: [] },
  talon: [],
  discard: [],
  trump: 'spades',
  trumpCard: card('6', 'spades'),
  table: [],
  attackerId: 'p1',
  defenderId: 'p2',
  outOrder: [],
  passedPlayers: [],
  ...overrides,
});

describe('getOutcome', () => {
  it('reports not ended while more than one player is active', () => {
    expect(getOutcome(stub({ outOrder: [] })).ended).toBe(false);
    expect(getOutcome(stub({ outOrder: ['p1'] })).ended).toBe(false);
  });

  it('reports ended when only one active player remains', () => {
    const o = getOutcome(stub({ outOrder: ['p1', 'p3'] }));
    expect(o.ended).toBe(true);
    expect(o.durak).toBe('p2');
    expect(o.winners).toEqual(['p1', 'p3']);
  });

  it('handles 1v1 — last to hold cards is durak', () => {
    const o = getOutcome(
      stub({ playerIds: ['a', 'b'], outOrder: ['a'], attackerId: 'b', defenderId: 'b' }),
    );
    expect(o.ended).toBe(true);
    expect(o.durak).toBe('b');
    expect(o.winners).toEqual(['a']);
  });
});
