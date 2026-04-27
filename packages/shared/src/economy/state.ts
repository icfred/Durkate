/**
 * Per-user economy state. Lives at `users/{uid}` (top-level fields, alongside
 * displayName/username). Mutated only by the server; the client reads it.
 */

export interface Economy {
  readonly coins: number;
  readonly xp: number;
  /** ISO timestamp string of the last daily top-up, or null if never claimed. */
  readonly lastTopUpAt: string | null;
  /** ISO timestamp string of the last practice match award, for rate limiting. */
  readonly lastPracticeAwardAt: string | null;
}

export const INITIAL_ECONOMY: Economy = {
  coins: 0,
  xp: 0,
  lastTopUpAt: null,
  lastPracticeAwardAt: null,
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** True if `lastTopUpAt` predates the current UTC day. */
export const canClaimDailyTopUp = (lastTopUpAt: string | null, now: Date): boolean => {
  if (!lastTopUpAt) return true;
  const last = new Date(lastTopUpAt).getTime();
  const dayStart = Math.floor(now.getTime() / MS_PER_DAY) * MS_PER_DAY;
  return last < dayStart;
};
