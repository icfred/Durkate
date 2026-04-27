/**
 * Glicko-2 rating type. Values are stored per-mode at
 * `users/{uid}/ratings/{mode}` in Firestore. Initial values match the
 * standard Glicko-2 defaults (rating 1500, RD 350, volatility 0.06).
 *
 * Update math (after-match recomputation) lives server-side and lands in M5.
 */

export type Mode = '1v1' | '6-ffa';

export interface Glicko2Rating {
  readonly rating: number;
  readonly rd: number;
  readonly volatility: number;
}

export const INITIAL_RATING: Glicko2Rating = {
  rating: 1500,
  rd: 350,
  volatility: 0.06,
};

/**
 * Modes in play today. New modes are added here when their rules + UI ship.
 * '6-ffa' will be added in M9.
 */
export const ACTIVE_MODES: readonly Mode[] = ['1v1'];
