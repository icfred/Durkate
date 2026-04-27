import { describe, expect, it } from 'vitest';
import { canClaimDailyTopUp } from './state';

describe('canClaimDailyTopUp', () => {
  it('allows the first claim ever', () => {
    expect(canClaimDailyTopUp(null, new Date('2026-04-27T00:00:00Z'))).toBe(true);
  });

  it('blocks a same-UTC-day re-claim', () => {
    const last = '2026-04-27T08:00:00Z';
    expect(canClaimDailyTopUp(last, new Date('2026-04-27T23:59:59Z'))).toBe(false);
  });

  it('allows a claim once UTC midnight has passed', () => {
    const last = '2026-04-27T08:00:00Z';
    expect(canClaimDailyTopUp(last, new Date('2026-04-28T00:00:01Z'))).toBe(true);
  });
});
