import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  createGame,
  getOutcome,
  seededRng,
  viewFor,
  type GameState,
  type Move,
  type Outcome,
  type PlayerId,
  type PlayerView,
  type Rng,
} from '@durak/shared';
import { findBotToAct, pickRandomMove } from './stubBot';

interface UseLocalGameOptions {
  readonly playerIds: readonly PlayerId[];
  readonly localPlayerId: PlayerId;
  readonly seed: number;
  readonly botDelayMinMs?: number;
  readonly botDelayMaxMs?: number;
}

export interface UseLocalGameResult {
  readonly state: GameState;
  readonly view: PlayerView;
  readonly outcome: Outcome;
  readonly dispatch: (move: Move) => void;
  readonly reset: (newSeed?: number) => void;
}

const DEFAULT_BOT_DELAY_MIN = 250;
const DEFAULT_BOT_DELAY_MAX = 500;

export const useLocalGame = (opts: UseLocalGameOptions): UseLocalGameResult => {
  const {
    playerIds,
    localPlayerId,
    seed,
    botDelayMinMs = DEFAULT_BOT_DELAY_MIN,
    botDelayMaxMs = DEFAULT_BOT_DELAY_MAX,
  } = opts;

  const [state, setState] = useState<GameState>(() => createGame({ playerIds, seed }));
  const rngRef = useRef<Rng>(seededRng(seed * 31 + 7));
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingBot = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const dispatch = useCallback((move: Move) => {
    setState((s) => applyMove(s, move));
  }, []);

  const reset = useCallback(
    (newSeed?: number) => {
      const next = newSeed ?? seed + 1;
      clearPendingBot();
      rngRef.current = seededRng(next * 31 + 7);
      setState(createGame({ playerIds, seed: next }));
    },
    [playerIds, seed, clearPendingBot],
  );

  // Bot tick: when it's a non-local player's turn, schedule a random legal move.
  useEffect(() => {
    if (getOutcome(state).ended) return;

    const botId = findBotToAct(state, localPlayerId);
    if (!botId) return;

    const span = Math.max(0, botDelayMaxMs - botDelayMinMs);
    const delay = botDelayMinMs + Math.floor(rngRef.current.next() * span);

    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      setState((current) => {
        if (getOutcome(current).ended) return current;
        const move = pickRandomMove(current, botId, rngRef.current);
        if (!move) return current;
        return applyMove(current, move);
      });
    }, delay);

    return clearPendingBot;
  }, [state, localPlayerId, botDelayMinMs, botDelayMaxMs, clearPendingBot]);

  // Cleanup on unmount.
  useEffect(() => clearPendingBot, [clearPendingBot]);

  const view = useMemo(() => viewFor(state, localPlayerId), [state, localPlayerId]);
  const outcome = useMemo(() => getOutcome(state), [state]);

  return { state, view, outcome, dispatch, reset };
};
