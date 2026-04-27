import { useCallback, useState } from 'react';
import type { Difficulty } from '@durak/shared';

const STORAGE_KEY = 'durak.practice.difficulty';
const VALID: readonly Difficulty[] = ['easy', 'medium', 'hard'];

const isDifficulty = (v: string | null): v is Difficulty =>
  v !== null && (VALID as readonly string[]).includes(v);

export const useDifficulty = (): [Difficulty, (d: Difficulty) => void] => {
  const [difficulty, setState] = useState<Difficulty>(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isDifficulty(stored)) return stored;
    } catch {
      /* localStorage unavailable; fall through */
    }
    return 'medium';
  });

  const set = useCallback((d: Difficulty) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, d);
    } catch {
      /* ignore */
    }
    setState(d);
  }, []);

  return [difficulty, set];
};
