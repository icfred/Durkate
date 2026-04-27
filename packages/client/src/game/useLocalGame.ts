import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  createGame,
  getOutcome,
  pickBotMove,
  previewMove,
  seededRng,
  viewFor,
  type Difficulty,
  type GameState,
  type Move,
  type Outcome,
  type PlayerId,
  type PlayerView,
  type Rng,
} from '@durak/shared';
import { findBotToAct } from './stubBot';

interface UseLocalGameOptions {
  readonly playerIds: readonly PlayerId[];
  readonly localPlayerId: PlayerId;
  readonly seed: number;
  readonly difficulty?: Difficulty;
  readonly botDelayMinMs?: number;
  readonly botDelayMaxMs?: number;
  readonly roundEndDelayMs?: number;
}

export interface RoundEvent {
  readonly type: 'take' | 'bita';
  readonly key: number;
}

export interface DevControls {
  readonly autoPlay: boolean;
  readonly setAutoPlay: (on: boolean) => void;
  readonly forceEnd: (localWins: boolean) => void;
  readonly triggerRoundEvent: (type: RoundEvent['type']) => void;
}

export interface UseLocalGameResult {
  readonly state: GameState;
  readonly view: PlayerView;
  readonly outcome: Outcome;
  readonly dispatch: (move: Move) => void;
  readonly reset: (newSeed?: number) => void;
  readonly isResolving: boolean;
  readonly roundEvent: RoundEvent | null;
  readonly dev: DevControls;
}

const DEFAULT_BOT_DELAY_MIN = 250;
const DEFAULT_BOT_DELAY_MAX = 500;
const DEFAULT_ROUND_END_DELAY = 600;

export const useLocalGame = (opts: UseLocalGameOptions): UseLocalGameResult => {
  const {
    playerIds,
    localPlayerId,
    seed,
    difficulty = 'medium',
    botDelayMinMs = DEFAULT_BOT_DELAY_MIN,
    botDelayMaxMs = DEFAULT_BOT_DELAY_MAX,
    roundEndDelayMs = DEFAULT_ROUND_END_DELAY,
  } = opts;

  const [committed, setCommitted] = useState<GameState>(() => createGame({ playerIds, seed }));
  const [pendingResolution, setPendingResolution] = useState<GameState | null>(null);
  const [roundEvent, setRoundEvent] = useState<RoundEvent | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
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
      // Take always empties the table by transferring it to the defender,
      // so check it BEFORE the generic "table cleared" branch — otherwise
      // every take registers as a bita.
      const tableJustCleared = committed.table.length > 0 && final.table.length === 0;
      if (move.type === 'take') {
        setPendingResolution(preview);
        setRoundEvent((prev) => ({ type: 'take', key: (prev?.key ?? 0) + 1 }));
        resolutionTimerRef.current = setTimeout(() => {
          resolutionTimerRef.current = null;
          setPendingResolution(null);
          setCommitted(final);
        }, roundEndDelayMs);
      } else if (tableJustCleared) {
        setPendingResolution(preview);
        setRoundEvent((prev) => ({ type: 'bita', key: (prev?.key ?? 0) + 1 }));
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
      setRoundEvent(null);
      rngRef.current = seededRng(next * 31 + 7);
      setCommitted(createGame({ playerIds, seed: next }));
    },
    [playerIds, seed, clearBotTimer, clearResolutionTimer],
  );

  // Bot tick: only when not in transition. Auto-play makes the local player
  // a bot too, with delays clamped to ~30ms so a full game runs in seconds.
  useEffect(() => {
    if (pendingResolution !== null) return;
    if (getOutcome(committed).ended) return;
    const botId = findBotToAct(committed, localPlayerId, autoPlay);
    if (!botId) return;
    const minMs = autoPlay ? 30 : botDelayMinMs;
    const maxMs = autoPlay ? 60 : botDelayMaxMs;
    const span = Math.max(0, maxMs - minMs);
    const delay = minMs + Math.floor(rngRef.current.next() * span);
    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      const move = pickBotMove(committed, botId, difficulty, rngRef.current);
      if (!move) return;
      dispatch(move);
    }, delay);
    return clearBotTimer;
  }, [
    committed,
    pendingResolution,
    localPlayerId,
    difficulty,
    botDelayMinMs,
    botDelayMaxMs,
    autoPlay,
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

  const forceEnd = useCallback(
    (localWins: boolean) => {
      clearBotTimer();
      clearResolutionTimer();
      setPendingResolution(null);
      // Per `getOutcome`: durak == sole active player. Active = playerIds NOT in outOrder.
      // localWins → put local in outOrder so opponent is durak.
      // !localWins → put opponent in outOrder so local is durak.
      const winnerIds = localWins
        ? [localPlayerId]
        : committed.playerIds.filter((p) => p !== localPlayerId);
      setCommitted({
        ...committed,
        outOrder: winnerIds,
      });
    },
    [committed, localPlayerId, clearBotTimer, clearResolutionTimer],
  );

  const triggerRoundEvent = useCallback((type: RoundEvent['type']) => {
    setRoundEvent((prev) => ({ type, key: (prev?.key ?? 0) + 1 }));
  }, []);

  const dev = useMemo<DevControls>(
    () => ({ autoPlay, setAutoPlay, forceEnd, triggerRoundEvent }),
    [autoPlay, forceEnd, triggerRoundEvent],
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
    roundEvent,
    dev,
  };
};
