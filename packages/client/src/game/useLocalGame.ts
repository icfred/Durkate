import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  createGame,
  getOutcome,
  previewMove,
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
  readonly roundEndDelayMs?: number;
}

export interface UseLocalGameResult {
  readonly state: GameState;
  readonly view: PlayerView;
  readonly outcome: Outcome;
  readonly dispatch: (move: Move) => void;
  readonly reset: (newSeed?: number) => void;
  readonly isResolving: boolean;
}

const DEFAULT_BOT_DELAY_MIN = 250;
const DEFAULT_BOT_DELAY_MAX = 500;
const DEFAULT_ROUND_END_DELAY = 600;

export const useLocalGame = (opts: UseLocalGameOptions): UseLocalGameResult => {
  const {
    playerIds,
    localPlayerId,
    seed,
    botDelayMinMs = DEFAULT_BOT_DELAY_MIN,
    botDelayMaxMs = DEFAULT_BOT_DELAY_MAX,
    roundEndDelayMs = DEFAULT_ROUND_END_DELAY,
  } = opts;

  const [committed, setCommitted] = useState<GameState>(() => createGame({ playerIds, seed }));
  const [pendingResolution, setPendingResolution] = useState<GameState | null>(null);
  const rngRef = useRef<Rng>(seededRng(seed * 31 + 7));
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resolutionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearBotTimer = useCallback(() => {
    if (botTimerRef.current !== null) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }, []);
  const clearResolutionTimer = useCallback(() => {
    if (resolutionTimerRef.current !== null) {
      clearTimeout(resolutionTimerRef.current);
      resolutionTimerRef.current = null;
    }
  }, []);

  const dispatch = useCallback(
    (move: Move) => {
      // Block during round-end transition.
      if (pendingResolution !== null) return;
      const final = applyMove(committed, move);
      const preview = previewMove(committed, move);
      // Round-ending: pre-table non-empty AND post-table empty.
      if (committed.table.length > 0 && final.table.length === 0) {
        setPendingResolution(preview);
        resolutionTimerRef.current = setTimeout(() => {
          resolutionTimerRef.current = null;
          setPendingResolution(null);
          setCommitted(final);
        }, roundEndDelayMs);
      } else if (move.type === 'take') {
        // 'take' is special: pre-table non-empty (always), post-table empty (resolved).
        // Same pause treatment.
        setPendingResolution(preview);
        resolutionTimerRef.current = setTimeout(() => {
          resolutionTimerRef.current = null;
          setPendingResolution(null);
          setCommitted(final);
        }, roundEndDelayMs);
      } else {
        setCommitted(final);
      }
    },
    [committed, pendingResolution, roundEndDelayMs],
  );

  const reset = useCallback(
    (newSeed?: number) => {
      const next = newSeed ?? seed + 1;
      clearBotTimer();
      clearResolutionTimer();
      setPendingResolution(null);
      rngRef.current = seededRng(next * 31 + 7);
      setCommitted(createGame({ playerIds, seed: next }));
    },
    [playerIds, seed, clearBotTimer, clearResolutionTimer],
  );

  // Bot tick: only when not in transition.
  useEffect(() => {
    if (pendingResolution !== null) return;
    if (getOutcome(committed).ended) return;
    const botId = findBotToAct(committed, localPlayerId);
    if (!botId) return;
    const span = Math.max(0, botDelayMaxMs - botDelayMinMs);
    const delay = botDelayMinMs + Math.floor(rngRef.current.next() * span);
    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      // Use the latest committed state in case it changed; pickRandomMove + dispatch via the same mechanism.
      const move = pickRandomMove(committed, botId, rngRef.current);
      if (!move) return;
      dispatch(move);
    }, delay);
    return clearBotTimer;
  }, [
    committed,
    pendingResolution,
    localPlayerId,
    botDelayMinMs,
    botDelayMaxMs,
    dispatch,
    clearBotTimer,
  ]);

  // Cleanup on unmount.
  useEffect(
    () => () => {
      clearBotTimer();
      clearResolutionTimer();
    },
    [clearBotTimer, clearResolutionTimer],
  );

  // What to render: the pending pre-resolution snapshot during transitions, the
  // committed (final, post-resolution) state otherwise.
  const visible = pendingResolution ?? committed;
  const view = useMemo(() => viewFor(visible, localPlayerId), [visible, localPlayerId]);
  const outcome = useMemo(() => getOutcome(committed), [committed]);

  return {
    state: visible,
    view,
    outcome,
    dispatch,
    reset,
    isResolving: pendingResolution !== null,
  };
};
