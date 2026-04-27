/**
 * Match completion rewards. Practice doesn't pay out (it's offline), so the
 * table only lists modes that involve real opponents. Numbers are tentative
 * and will be tuned post-launch from telemetry.
 *
 * Daily top-up is 100 coins regardless of balance (PRD §9: "calibrated to ≈ 5
 * medium-stake match entries"). Caps the equivalent of two losses' worth.
 */

import type { Mode } from '../rating/glicko2';

export type MatchOutcome = 'win' | 'loss';

export interface Reward {
  readonly coins: number;
  readonly xp: number;
}

export const MATCH_REWARDS: Record<Mode, Record<MatchOutcome, Reward>> = {
  '1v1': {
    win: { coins: 50, xp: 100 },
    loss: { coins: 20, xp: 50 },
  },
  '6-ffa': {
    win: { coins: 100, xp: 150 },
    loss: { coins: 30, xp: 60 },
  },
};

export const DAILY_TOPUP_COINS = 100;
