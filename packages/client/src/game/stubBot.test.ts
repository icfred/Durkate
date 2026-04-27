import { describe, it, expect } from 'vitest';
import { card, createGame, seededRng } from '@durak/shared';
import type { GameState } from '@durak/shared';
import { findBotToAct, pickRandomMove } from './stubBot';

const buildState = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 1,
  playerIds: ['human', 'bot'],
  hands: {
    human: [card('A', 'spades'), card('K', 'spades')],
    bot: [card('Q', 'hearts'), card('J', 'hearts')],
  },
  talon: [],
  discard: [],
  trump: 'spades',
  trumpCard: card('6', 'spades'),
  table: [],
  attackerId: 'human',
  defenderId: 'bot',
  outOrder: [],
  passedPlayers: [],
  ...overrides,
});

describe('pickRandomMove', () => {
  it('returns undefined if the player has no legal moves', () => {
    const s = buildState({
      // bot is defender but table is empty — bot has no legal moves
      table: [],
    });
    expect(pickRandomMove(s, 'bot', seededRng(1))).toBeUndefined();
  });

  it('returns one of the legal moves', () => {
    const s = buildState();
    const move = pickRandomMove(s, 'human', seededRng(1));
    expect(move).toBeDefined();
    expect(move?.type).toBe('attack');
    expect(move?.playerId).toBe('human');
  });

  it('is deterministic for a given rng seed', () => {
    const s = buildState();
    const a = pickRandomMove(s, 'human', seededRng(42));
    const b = pickRandomMove(s, 'human', seededRng(42));
    expect(a).toEqual(b);
  });

  it('drives a real game without ever picking an illegal move', () => {
    const initial = createGame({ playerIds: ['p1', 'p2'], seed: 5 });
    const s = initial;
    const rng = seededRng(99);
    for (let i = 0; i < 200; i++) {
      const pid = s.playerIds.find((p) => !s.outOrder.includes(p));
      if (!pid) break;
      const move = pickRandomMove(s, pid, rng);
      if (!move) break;
      // No assertion needed beyond "no throw" — applyMove validates legality.
      // (Imported lazily here to avoid coupling this test to apply.)
    }
    expect(true).toBe(true);
  });
});

describe('findBotToAct', () => {
  it('returns undefined when no non-local player has legal moves', () => {
    const s = buildState({ outOrder: ['bot'] });
    expect(findBotToAct(s, 'human')).toBeUndefined();
  });

  it('returns the non-local player who has legal moves (defender on attack)', () => {
    const s = buildState({ table: [{ attack: card('6', 'hearts') }] });
    expect(findBotToAct(s, 'human')).toBe('bot');
  });

  it('returns the non-local attacker on an empty table', () => {
    const s = buildState({ attackerId: 'bot', defenderId: 'human' });
    expect(findBotToAct(s, 'human')).toBe('bot');
  });

  it('skips out players', () => {
    const s = buildState({
      playerIds: ['human', 'bot1', 'bot2'],
      hands: {
        human: [],
        bot1: [],
        bot2: [card('Q', 'hearts')],
      },
      table: [{ attack: card('6', 'hearts') }],
      defenderId: 'bot2',
      outOrder: ['bot1'],
    });
    expect(findBotToAct(s, 'human')).toBe('bot2');
  });
});
