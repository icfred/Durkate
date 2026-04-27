import { describe, it, expect } from 'vitest';
import { card } from './card';
import type { GameState } from './state';
import type { Move } from './moves';
import { beats, getLegalMoves, isLegalMove } from './moves';

const state = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 1,
  playerIds: ['p1', 'p2', 'p3'],
  hands: {
    p1: [card('A', 'spades'), card('K', 'spades'), card('6', 'hearts')],
    p2: [card('Q', 'hearts'), card('7', 'spades')],
    p3: [card('8', 'hearts'), card('9', 'hearts')],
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

describe('beats', () => {
  it('higher rank, same suit beats', () => {
    expect(beats(card('K', 'hearts'), card('Q', 'hearts'), 'spades')).toBe(true);
  });

  it('lower rank, same suit does not beat', () => {
    expect(beats(card('6', 'hearts'), card('7', 'hearts'), 'spades')).toBe(false);
  });

  it('any trump beats a non-trump', () => {
    expect(beats(card('6', 'spades'), card('A', 'hearts'), 'spades')).toBe(true);
  });

  it('non-trump does not beat trump regardless of rank', () => {
    expect(beats(card('A', 'hearts'), card('6', 'spades'), 'spades')).toBe(false);
  });

  it('higher trump beats lower trump', () => {
    expect(beats(card('A', 'spades'), card('6', 'spades'), 'spades')).toBe(true);
  });

  it('different non-trump suits do not beat each other', () => {
    expect(beats(card('A', 'hearts'), card('6', 'diamonds'), 'spades')).toBe(false);
  });
});

describe('getLegalMoves — initial attack phase', () => {
  it('attacker can play any card in hand', () => {
    const moves = getLegalMoves(state(), 'p1');
    expect(moves).toHaveLength(3);
    expect(moves.every((m) => m.type === 'attack')).toBe(true);
  });

  it('non-attacker has no moves before the first attack', () => {
    expect(getLegalMoves(state(), 'p2')).toEqual([]);
    expect(getLegalMoves(state(), 'p3')).toEqual([]);
  });

  it('out players never have moves', () => {
    expect(getLegalMoves(state({ outOrder: ['p1'] }), 'p1')).toEqual([]);
  });
});

describe('getLegalMoves — defender role', () => {
  it('lists defends only against unbeaten attacks', () => {
    const s = state({
      table: [{ attack: card('6', 'hearts') }, { attack: card('7', 'hearts') }],
    });
    const moves = getLegalMoves(s, 'p2');
    const defends = moves.filter((m) => m.type === 'defend');
    // p2 has Q-hearts (beats 6h, 7h) and 7-spades (trump, beats both 6h and 7h)
    expect(defends.length).toBeGreaterThan(0);
    expect(
      defends.every((m) => m.type === 'defend' && (m.attackIndex === 0 || m.attackIndex === 1)),
    ).toBe(true);
  });

  it('includes a take move when at least one attack is unbeaten', () => {
    const s = state({ table: [{ attack: card('A', 'diamonds') }] });
    const moves = getLegalMoves(s, 'p2');
    expect(moves.some((m) => m.type === 'take')).toBe(true);
  });

  it('does not include take when all attacks are already defended', () => {
    const s = state({
      table: [{ attack: card('6', 'hearts'), defense: card('K', 'hearts') }],
    });
    const moves = getLegalMoves(s, 'p2');
    expect(moves.some((m) => m.type === 'take')).toBe(false);
  });
});

describe('getLegalMoves — throw-in / pass role', () => {
  const sWithAttack = state({ table: [{ attack: card('A', 'spades') }] });

  it('non-defender can pass when there is an attack on the table', () => {
    const moves = getLegalMoves(sWithAttack, 'p3');
    expect(moves.some((m) => m.type === 'pass')).toBe(true);
  });

  it('throw-in must match a rank on the table', () => {
    // A-spades on the table; only p1 has another rank (A-spades not in p1 hand though)
    // Try a state where p1 has a card of the table rank.
    const s = state({
      table: [{ attack: card('Q', 'hearts') }],
      hands: {
        p1: [card('Q', 'spades'), card('6', 'hearts')],
        p2: [card('K', 'hearts'), card('A', 'hearts'), card('10', 'spades')],
        p3: [card('Q', 'clubs')],
      },
    });
    const p1Moves = getLegalMoves(s, 'p1');
    const throwIns = p1Moves.filter((m) => m.type === 'throw-in');
    expect(throwIns.map((m) => m.type === 'throw-in' && m.card.rank)).toEqual(['Q']);

    const p3Moves = getLegalMoves(s, 'p3');
    expect(p3Moves.some((m) => m.type === 'throw-in' && m.card.rank === 'Q')).toBe(true);
  });

  it('throw-in cap: cannot exceed 6 cards per round', () => {
    const sixAttacks = Array.from({ length: 6 }, (_, i) => ({
      attack: card(i % 2 === 0 ? '6' : '7', 'hearts'),
    }));
    const s = state({
      table: sixAttacks,
      hands: {
        p1: [card('6', 'spades')],
        p2: [
          card('K', 'hearts'),
          card('Q', 'hearts'),
          card('J', 'hearts'),
          card('10', 'hearts'),
          card('9', 'hearts'),
          card('8', 'hearts'),
        ],
        p3: [],
      },
    });
    const p1Moves = getLegalMoves(s, 'p1');
    expect(p1Moves.some((m) => m.type === 'throw-in')).toBe(false);
    expect(p1Moves.some((m) => m.type === 'pass')).toBe(true);
  });

  it('throw-in cap: cannot exceed defender’s hand size', () => {
    const s = state({
      table: [{ attack: card('6', 'hearts') }],
      hands: {
        p1: [card('6', 'spades')],
        p2: [card('K', 'hearts')], // defender has 1 card, 1 attack already up — no room for more
        p3: [],
      },
    });
    const p1Moves = getLegalMoves(s, 'p1');
    expect(p1Moves.some((m) => m.type === 'throw-in')).toBe(false);
  });

  it('a passed player gets neither throw-in nor pass options', () => {
    const s = state({
      table: [{ attack: card('A', 'spades') }],
      passedPlayers: ['p3'],
    });
    expect(getLegalMoves(s, 'p3')).toEqual([]);
  });

  it('defender cannot pass or throw-in', () => {
    const moves = getLegalMoves(sWithAttack, 'p2');
    expect(moves.some((m) => m.type === 'pass')).toBe(false);
    expect(moves.some((m) => m.type === 'throw-in')).toBe(false);
  });
});

describe('isLegalMove cross-checked with getLegalMoves', () => {
  it('every move from getLegalMoves is also legal under isLegalMove', () => {
    const scenarios: GameState[] = [
      state(),
      state({ table: [{ attack: card('A', 'spades') }] }),
      state({ table: [{ attack: card('6', 'hearts') }, { attack: card('7', 'hearts') }] }),
      state({
        table: [{ attack: card('A', 'spades'), defense: card('6', 'spades') }],
      }),
      state({ outOrder: ['p3'] }),
    ];
    for (const s of scenarios) {
      for (const pid of s.playerIds) {
        for (const m of getLegalMoves(s, pid)) {
          expect(isLegalMove(s, m)).toBe(true);
        }
      }
    }
  });

  it('rejects out-of-hand cards', () => {
    const m: Move = { type: 'attack', playerId: 'p1', card: card('6', 'clubs') };
    expect(isLegalMove(state(), m)).toBe(false);
  });

  it('rejects defending a non-existent attack index', () => {
    const s = state({ table: [{ attack: card('Q', 'diamonds') }] });
    const m: Move = {
      type: 'defend',
      playerId: 'p2',
      card: card('Q', 'hearts'),
      attackIndex: 5,
    };
    expect(isLegalMove(s, m)).toBe(false);
  });
});
