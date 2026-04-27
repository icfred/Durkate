import { describe, it, expect } from 'vitest';
import { card } from './card';
import { IllegalMoveError, applyMove } from './apply';
import type { GameState } from './state';

const state = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 1,
  playerIds: ['p1', 'p2', 'p3'],
  hands: {
    p1: [card('A', 'spades'), card('K', 'spades'), card('6', 'hearts')],
    p2: [card('Q', 'hearts'), card('7', 'spades'), card('8', 'spades')],
    p3: [card('8', 'hearts'), card('9', 'hearts'), card('10', 'spades')],
  },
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

describe('applyMove — purity', () => {
  it('does not mutate the input state', () => {
    const before = state();
    const snapshot = JSON.parse(JSON.stringify(before)) as GameState;
    applyMove(before, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    expect(before).toEqual(snapshot);
  });

  it('returns a new state object', () => {
    const s = state();
    const next = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    expect(next).not.toBe(s);
  });
});

describe('applyMove — illegal moves', () => {
  it('throws IllegalMoveError for unknown card', () => {
    const s = state();
    expect(() =>
      applyMove(s, { type: 'attack', playerId: 'p1', card: card('A', 'hearts') }),
    ).toThrow(IllegalMoveError);
  });

  it('throws when wrong player tries to attack', () => {
    const s = state();
    expect(() =>
      applyMove(s, { type: 'attack', playerId: 'p2', card: card('Q', 'hearts') }),
    ).toThrow(IllegalMoveError);
  });
});

describe('applyMove — attack', () => {
  it('removes the card from hand and adds it to the table', () => {
    const next = applyMove(state(), { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    expect(next.hands.p1).toHaveLength(2);
    expect(next.hands.p1?.some((c) => c.rank === '6' && c.suit === 'hearts')).toBe(false);
    expect(next.table).toEqual([{ attack: card('6', 'hearts') }]);
  });
});

describe('applyMove — throw-in', () => {
  it('appends a card whose rank matches the table', () => {
    const s = state({
      table: [{ attack: card('8', 'clubs') }],
      hands: {
        p1: [card('8', 'diamonds')],
        p2: [card('Q', 'hearts'), card('K', 'hearts')],
        p3: [card('8', 'hearts')],
      },
    });
    const next = applyMove(s, { type: 'throw-in', playerId: 'p3', card: card('8', 'hearts') });
    expect(next.table).toHaveLength(2);
    expect(next.hands.p3).toEqual([]);
  });
});

describe('applyMove — defend', () => {
  it('marks an attack as defended without ending the round prematurely', () => {
    const s = state({
      table: [{ attack: card('6', 'hearts') }],
      passedPlayers: [], // p1 has not yet passed
    });
    const next = applyMove(s, {
      type: 'defend',
      playerId: 'p2',
      card: card('Q', 'hearts'),
      attackIndex: 0,
    });
    expect(next.table[0]?.defense).toEqual(card('Q', 'hearts'));
    expect(next.hands.p2?.some((c) => c.rank === 'Q' && c.suit === 'hearts')).toBe(false);
    // Round should not have ended — p1 hasn't passed
    expect(next.attackerId).toBe('p1');
    expect(next.discard).toEqual([]);
  });

  it('triggers a clean round end when the last unbeaten attack is defended and all attackers have passed', () => {
    const s = state({
      table: [{ attack: card('6', 'hearts') }],
      passedPlayers: ['p1', 'p3'],
    });
    const next = applyMove(s, {
      type: 'defend',
      playerId: 'p2',
      card: card('Q', 'hearts'),
      attackIndex: 0,
    });
    expect(next.table).toEqual([]);
    expect(next.discard).toContainEqual(card('6', 'hearts'));
    expect(next.discard).toContainEqual(card('Q', 'hearts'));
    expect(next.passedPlayers).toEqual([]);
    // Defender wins the round and attacks next
    expect(next.attackerId).toBe('p2');
    expect(next.defenderId).toBe('p3');
  });
});

describe('applyMove — take', () => {
  it('moves all table cards to the defender’s hand', () => {
    const s = state({
      table: [
        { attack: card('6', 'hearts'), defense: card('Q', 'hearts') },
        { attack: card('8', 'hearts') },
      ],
    });
    const next = applyMove(s, { type: 'take', playerId: 'p2' });
    expect(next.table).toEqual([]);
    const p2Hand = next.hands.p2 ?? [];
    expect(p2Hand).toContainEqual(card('6', 'hearts'));
    expect(p2Hand).toContainEqual(card('Q', 'hearts'));
    expect(p2Hand).toContainEqual(card('8', 'hearts'));
  });

  it('rotates so the defender skips their attack turn', () => {
    const s = state({ table: [{ attack: card('A', 'diamonds') }] });
    const next = applyMove(s, { type: 'take', playerId: 'p2' });
    // Defender p2 takes → next attacker = p3 (the player after p2)
    expect(next.attackerId).toBe('p3');
    expect(next.defenderId).toBe('p1');
  });
});

describe('applyMove — pass', () => {
  it('marks the player as passed', () => {
    const s = state({ table: [{ attack: card('A', 'diamonds') }] });
    const next = applyMove(s, { type: 'pass', playerId: 'p3' });
    expect(next.passedPlayers).toContain('p3');
  });

  it('ends the round cleanly when the last passer closes things out', () => {
    const s = state({
      table: [{ attack: card('6', 'hearts'), defense: card('Q', 'hearts') }],
      passedPlayers: ['p1'],
    });
    const next = applyMove(s, { type: 'pass', playerId: 'p3' });
    expect(next.table).toEqual([]);
    expect(next.attackerId).toBe('p2');
    expect(next.defenderId).toBe('p3');
    expect(next.passedPlayers).toEqual([]);
  });
});

describe('applyMove — card conservation', () => {
  it('total cards in play (hands + talon + discard + table) is preserved across moves', () => {
    const total = (s: GameState): number =>
      Object.values(s.hands).reduce((sum, h) => sum + h.length, 0) +
      s.talon.length +
      s.discard.length +
      s.table.reduce((acc, slot) => acc + 1 + (slot.defense ? 1 : 0), 0);

    let s = state();
    const before = total(s);
    s = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    expect(total(s)).toBe(before);
    s = applyMove(s, { type: 'pass', playerId: 'p3' });
    expect(total(s)).toBe(before);
    s = applyMove(s, { type: 'take', playerId: 'p2' });
    expect(total(s)).toBe(before);
  });
});
