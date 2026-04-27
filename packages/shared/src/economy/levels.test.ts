import { describe, expect, it } from 'vitest';
import { levelFromXp, rankFromLevel, xpForLevel } from './levels';

describe('levelFromXp', () => {
  it('starts at level 1 with 0 xp', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(99)).toBe(1);
  });

  it('reaches level 2 at 100 xp', () => {
    expect(levelFromXp(100)).toBe(2);
    expect(levelFromXp(399)).toBe(2);
  });

  it('matches Appendix A breakpoints', () => {
    expect(levelFromXp(1_600)).toBe(5);
    expect(levelFromXp(8_100)).toBe(10);
    expect(levelFromXp(36_100)).toBe(20);
    expect(levelFromXp(115_600)).toBe(35);
    expect(levelFromXp(240_100)).toBe(50);
  });

  it('clamps to level 1 for negative xp', () => {
    expect(levelFromXp(-1)).toBe(1);
  });

  it('inverts xpForLevel', () => {
    for (let lvl = 1; lvl <= 60; lvl++) {
      expect(levelFromXp(xpForLevel(lvl))).toBe(lvl);
    }
  });
});

describe('rankFromLevel', () => {
  it('returns Applicant at level 1', () => {
    expect(rankFromLevel(1).title).toBe('Applicant');
  });

  it('promotes through the ladder', () => {
    expect(rankFromLevel(4).title).toBe('Applicant');
    expect(rankFromLevel(5).title).toBe('Junior Inspector');
    expect(rankFromLevel(9).title).toBe('Junior Inspector');
    expect(rankFromLevel(10).title).toBe('Inspector');
    expect(rankFromLevel(20).title).toBe('Senior Inspector');
    expect(rankFromLevel(35).title).toBe('Bureau Chief');
    expect(rankFromLevel(50).title).toBe('Comrade Commissar');
    expect(rankFromLevel(99).title).toBe('Comrade Commissar');
  });

  it('caps wager at the rank ceiling, with Comrade Commissar uncapped', () => {
    expect(rankFromLevel(1).maxWager).toBe(50);
    expect(rankFromLevel(50).maxWager).toBeNull();
  });
});
