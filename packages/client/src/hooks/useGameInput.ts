import { useCallback, useEffect, useMemo, useState } from 'react';
import { beats, type Card, type Move, type PlayerId, type PlayerView } from '@durak/shared';
import { cycleSort, sortHand, type SortMode } from '../game/sort';

interface UseGameInputOptions {
  readonly view: PlayerView;
  readonly localPlayerId: PlayerId;
  readonly dispatch: (move: Move) => void;
  readonly enabled: boolean;
}

export interface UseGameInputResult {
  readonly displayedHand: readonly Card[];
  readonly selectedIndex: number | null;
  readonly hoveredIndex: number | null;
  readonly focusedAttackIndex: number;
  readonly sortMode: SortMode;
  readonly setHoveredIndex: (i: number | null) => void;
  readonly selectCard: (i: number | null) => void;
  readonly focusAttack: (i: number) => void;
  readonly commit: () => void;
  readonly take: () => void;
  readonly pass: () => void;
  readonly cycleSortMode: () => void;
}

const indexOfFirstUndefended = (view: PlayerView): number => {
  const idx = view.table.findIndex((s) => !s.defense);
  return idx >= 0 ? idx : 0;
};

export const useGameInput = ({
  view,
  localPlayerId,
  dispatch,
  enabled,
}: UseGameInputOptions): UseGameInputResult => {
  const [sortMode, setSortMode] = useState<SortMode>('rank');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedAttackIndex, setFocusedAttackIndex] = useState<number>(0);

  const displayedHand = useMemo(() => sortHand(view.hand, sortMode), [view.hand, sortMode]);

  // Clamp selection when hand shrinks.
  useEffect(() => {
    if (selectedIndex === null) return;
    if (selectedIndex >= displayedHand.length) {
      setSelectedIndex(displayedHand.length > 0 ? displayedHand.length - 1 : null);
    }
  }, [displayedHand.length, selectedIndex]);

  // Reset focused attack when table changes (e.g. round ended).
  useEffect(() => {
    if (view.table.length === 0) {
      setFocusedAttackIndex(0);
    } else if (focusedAttackIndex >= view.table.length) {
      setFocusedAttackIndex(indexOfFirstUndefended(view));
    }
  }, [view, focusedAttackIndex]);

  const isAttacker = view.attackerId === localPlayerId;
  const isDefender = view.defenderId === localPlayerId;

  const commit = useCallback(() => {
    if (selectedIndex === null) return;
    const card = displayedHand[selectedIndex];
    if (!card) return;

    // Initial attack
    if (view.table.length === 0 && isAttacker) {
      dispatch({ type: 'attack', playerId: localPlayerId, card });
      setSelectedIndex(null);
      return;
    }

    // Defender: smart-target
    if (isDefender) {
      const slot = view.table[focusedAttackIndex];
      if (slot && !slot.defense && beats(card, slot.attack, view.trump)) {
        dispatch({
          type: 'defend',
          playerId: localPlayerId,
          card,
          attackIndex: focusedAttackIndex,
        });
        setSelectedIndex(null);
        return;
      }
      // Card can't defend the focused attack — find the others it can defend.
      const candidates = view.table
        .map((slot, idx) => ({ slot, idx }))
        .filter(({ slot }) => !slot.defense && beats(card, slot.attack, view.trump));
      if (candidates.length === 1) {
        const only = candidates[0];
        if (only) {
          dispatch({
            type: 'defend',
            playerId: localPlayerId,
            card,
            attackIndex: only.idx,
          });
          setSelectedIndex(null);
        }
        return;
      }
      if (candidates.length > 1) {
        // Nudge: focus the first beatable; require user to commit again.
        const first = candidates[0];
        if (first) setFocusedAttackIndex(first.idx);
      }
      return;
    }

    // Throw-in (non-defender, table non-empty)
    if (view.table.length > 0) {
      dispatch({ type: 'throw-in', playerId: localPlayerId, card });
      setSelectedIndex(null);
    }
  }, [
    selectedIndex,
    displayedHand,
    view,
    isAttacker,
    isDefender,
    focusedAttackIndex,
    dispatch,
    localPlayerId,
  ]);

  const take = useCallback(() => {
    if (!isDefender) return;
    if (view.table.length === 0) return;
    dispatch({ type: 'take', playerId: localPlayerId });
    setSelectedIndex(null);
  }, [isDefender, view.table.length, dispatch, localPlayerId]);

  const pass = useCallback(() => {
    if (isDefender) return;
    if (view.table.length === 0) return;
    dispatch({ type: 'pass', playerId: localPlayerId });
    setSelectedIndex(null);
  }, [isDefender, view.table.length, dispatch, localPlayerId]);

  const cycleSortMode = useCallback(() => {
    setSortMode((m) => cycleSort(m));
    setSelectedIndex(null);
  }, []);

  const focusAttack = useCallback(
    (i: number) => {
      if (i >= 0 && i < view.table.length) setFocusedAttackIndex(i);
    },
    [view.table.length],
  );

  const selectCard = useCallback((i: number | null) => {
    setSelectedIndex(i);
  }, []);

  // Keyboard listener
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          setSelectedIndex((cur) => {
            if (displayedHand.length === 0) return null;
            if (cur === null) return displayedHand.length - 1;
            return Math.max(0, cur - 1);
          });
          break;
        case 'ArrowRight':
          e.preventDefault();
          setSelectedIndex((cur) => {
            if (displayedHand.length === 0) return null;
            if (cur === null) return 0;
            return Math.min(displayedHand.length - 1, cur + 1);
          });
          break;
        case 'ArrowUp':
          if (isDefender && view.table.length > 0) {
            e.preventDefault();
            setFocusedAttackIndex((cur) => Math.max(0, cur - 1));
          }
          break;
        case 'ArrowDown':
          if (isDefender && view.table.length > 0) {
            e.preventDefault();
            setFocusedAttackIndex((cur) => Math.min(view.table.length - 1, cur + 1));
          }
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          commit();
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          cycleSortMode();
          break;
        case 't':
        case 'T':
          e.preventDefault();
          take();
          break;
        case 'p':
        case 'P':
          e.preventDefault();
          pass();
          break;
        case 'Escape':
          e.preventDefault();
          setSelectedIndex(null);
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, [
    enabled,
    displayedHand.length,
    isDefender,
    view.table.length,
    commit,
    take,
    pass,
    cycleSortMode,
  ]);

  return {
    displayedHand,
    selectedIndex,
    hoveredIndex,
    focusedAttackIndex,
    sortMode,
    setHoveredIndex,
    selectCard,
    focusAttack,
    commit,
    take,
    pass,
    cycleSortMode,
  };
};
