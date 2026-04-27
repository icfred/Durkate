// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocalGame } from './useLocalGame';

describe('useLocalGame', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('initialises with a fresh game state', () => {
    const { result } = renderHook(() =>
      useLocalGame({ playerIds: ['human', 'bot'], localPlayerId: 'human', seed: 1 }),
    );
    expect(result.current.state.playerIds).toEqual(['human', 'bot']);
    expect(result.current.outcome.ended).toBe(false);
    // Local view exposes own hand only.
    expect(result.current.view.playerId).toBe('human');
    expect(result.current.view.hand.length).toBeGreaterThan(0);
  });

  it('dispatch advances state for the local player', () => {
    const { result } = renderHook(() =>
      useLocalGame({ playerIds: ['human', 'bot'], localPlayerId: 'human', seed: 1 }),
    );
    const before = result.current.state.attackerId;
    if (before === 'human') {
      const firstCard = result.current.view.hand[0];
      if (!firstCard) throw new Error('no cards in hand');
      act(() => {
        result.current.dispatch({ type: 'attack', playerId: 'human', card: firstCard });
      });
      expect(result.current.state.table).toHaveLength(1);
    }
  });

  it('reset rebuilds the game (new seed by default)', () => {
    const { result } = renderHook(() =>
      useLocalGame({ playerIds: ['human', 'bot'], localPlayerId: 'human', seed: 1 }),
    );
    const initialHand = result.current.view.hand.map((c) => `${c.rank}${c.suit}`).join(',');
    act(() => {
      result.current.reset();
    });
    const newHand = result.current.view.hand.map((c) => `${c.rank}${c.suit}`).join(',');
    expect(newHand).not.toBe(initialHand);
  });

  it('schedules a bot move when it is the bot’s turn (advances on fake timers)', () => {
    const { result } = renderHook(() =>
      useLocalGame({
        playerIds: ['human', 'bot'],
        localPlayerId: 'human',
        seed: 1,
        botDelayMinMs: 100,
        botDelayMaxMs: 100,
      }),
    );

    // If bot is the initial attacker, advance timers to let it move.
    if (result.current.state.attackerId === 'bot') {
      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(result.current.state.table.length).toBeGreaterThanOrEqual(1);
    }
  });
});
