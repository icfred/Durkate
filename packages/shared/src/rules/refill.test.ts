import { describe, it, expect } from 'vitest';
import { card } from './card';
import { applyMove } from './apply';
import type { GameState } from './state';

const baseTalon = [
  card('A', 'clubs'),
  card('K', 'clubs'),
  card('Q', 'clubs'),
  card('J', 'clubs'),
  card('10', 'clubs'),
  card('9', 'clubs'),
  card('8', 'clubs'),
  card('7', 'clubs'),
  card('6', 'clubs'),
  card('A', 'diamonds'),
  card('K', 'diamonds'),
  card('Q', 'diamonds'),
  card('J', 'diamonds'),
  card('10', 'diamonds'),
  card('9', 'diamonds'),
];

const state = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 1,
  playerIds: ['p1', 'p2', 'p3'],
  hands: {
    p1: [card('6', 'hearts')],
    p2: [card('K', 'hearts'), card('A', 'hearts'), card('10', 'spades')],
    p3: [card('7', 'spades')],
  },
  talon: baseTalon,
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

describe('post-round refill — attacker-first order', () => {
  it('attacker refills before defender after a clean defense', () => {
    let s = state();
    s = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    s = applyMove(s, {
      type: 'defend',
      playerId: 'p2',
      card: card('K', 'hearts'),
      attackIndex: 0,
    });
    s = applyMove(s, { type: 'pass', playerId: 'p3' });
    // Round ends. Refill order: p1 (orig attacker) → p3 → p2 (defender last).
    // p1 had 0 → +6 = 6. p3 had 1 → +5 = 6. p2 had 2 → +4 = 6. Total drawn = 15.
    expect(s.hands.p1).toHaveLength(6);
    expect(s.hands.p3).toHaveLength(6);
    expect(s.hands.p2).toHaveLength(6);
    expect(s.talon).toHaveLength(baseTalon.length - 15);
  });

  it('refill stops mid-order when talon runs dry', () => {
    const s = state({
      hands: {
        p1: [card('6', 'hearts')],
        p2: [card('K', 'hearts')],
        p3: [card('7', 'spades')],
      },
      talon: [card('A', 'clubs'), card('K', 'clubs')],
    });
    let next = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    next = applyMove(next, {
      type: 'defend',
      playerId: 'p2',
      card: card('K', 'hearts'),
      attackIndex: 0,
    });
    next = applyMove(next, { type: 'pass', playerId: 'p3' });
    // Talon had 2 cards. Order: p1 (needs 6, gets 2), then talon empty.
    expect(next.hands.p1).toHaveLength(2);
    expect(next.hands.p3).toHaveLength(1); // unchanged
    expect(next.hands.p2).toHaveLength(0); // already at 0 after defending
    expect(next.talon).toHaveLength(0);
  });
});

describe('going-out detection', () => {
  it('marks a player as out when talon is empty and their hand is empty after refill', () => {
    const s = state({
      hands: {
        p1: [card('6', 'hearts')],
        p2: [card('K', 'hearts'), card('A', 'spades'), card('Q', 'spades')],
        p3: [card('7', 'spades')],
      },
      talon: [],
    });
    let next = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    next = applyMove(next, {
      type: 'defend',
      playerId: 'p2',
      card: card('K', 'hearts'),
      attackIndex: 0,
    });
    next = applyMove(next, { type: 'pass', playerId: 'p3' });
    // p1 played their only card. Talon empty. p1 is out.
    expect(next.outOrder).toContain('p1');
    expect(next.hands.p1).toHaveLength(0);
  });

  it('does NOT mark a player out if the talon refilled them back to non-empty', () => {
    const s = state({
      hands: {
        p1: [card('6', 'hearts')],
        p2: [card('K', 'hearts'), card('A', 'spades')],
        p3: [card('7', 'spades')],
      },
      talon: [card('A', 'clubs'), card('K', 'clubs')],
    });
    let next = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    next = applyMove(next, {
      type: 'defend',
      playerId: 'p2',
      card: card('K', 'hearts'),
      attackIndex: 0,
    });
    next = applyMove(next, { type: 'pass', playerId: 'p3' });
    expect(next.outOrder).toEqual([]);
    expect((next.hands.p1 ?? []).length).toBeGreaterThan(0);
  });
});

describe('pointer rotation skipping out players', () => {
  it('next defender skips eliminated seat', () => {
    const s = state({
      playerIds: ['p1', 'p2', 'p3', 'p4'],
      hands: {
        p1: [card('6', 'hearts')],
        p2: [card('K', 'hearts'), card('A', 'spades'), card('Q', 'spades')],
        p3: [card('7', 'spades')],
        p4: [card('8', 'spades'), card('9', 'spades')],
      },
      talon: [],
      attackerId: 'p1',
      defenderId: 'p2',
      outOrder: ['p3'], // already eliminated
    });
    let next = applyMove(s, { type: 'attack', playerId: 'p1', card: card('6', 'hearts') });
    next = applyMove(next, {
      type: 'defend',
      playerId: 'p2',
      card: card('K', 'hearts'),
      attackIndex: 0,
    });
    next = applyMove(next, { type: 'pass', playerId: 'p4' });
    // p1 went out (hand 0, talon empty). p2 wins → attacker.
    // Next defender clockwise from p2 should skip p3 (out, pre-existing) AND p1 (newly out) → p4.
    expect(next.attackerId).toBe('p2');
    expect(next.defenderId).toBe('p4');
    expect(next.outOrder).toContain('p1');
  });
});
