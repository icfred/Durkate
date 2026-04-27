/**
 * Match completion rewards. Practice pays out a small amount so the economy
 * loop is reachable from day one, but is rate-limited server-side
 * (`PRACTICE_AWARD_COOLDOWN_MS`) so it can't be farmed. Networked modes pay
 * out per match without a cooldown — finishing a real match against a real
 * opponent is its own rate limit. Numbers are tentative and will be tuned
 * post-launch from telemetry.
 *
 * Daily top-up is 100 coins regardless of balance (PRD §9: "calibrated to ≈ 5
 * medium-stake match entries").
 */

export type MatchType = '1v1' | '6-ffa' | 'practice';

export interface Reward {
  readonly coins: number;
  readonly xp: number;
}

interface RewardPair {
  readonly win: Reward;
  readonly loss: Reward;
}

export const MATCH_REWARDS: Record<MatchType, RewardPair> = {
  '1v1': {
    win: { coins: 50, xp: 100 },
    loss: { coins: 20, xp: 50 },
  },
  '6-ffa': {
    win: { coins: 100, xp: 150 },
    loss: { coins: 30, xp: 60 },
  },
  practice: {
    win: { coins: 5, xp: 20 },
    loss: { coins: 2, xp: 10 },
  },
};

export const PRACTICE_AWARD_COOLDOWN_MS = 30_000;

export const DAILY_TOPUP_COINS = 100;
