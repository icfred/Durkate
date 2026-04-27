/**
 * XP → level → civil-service rank.
 *
 * Curve: `level = floor(sqrt(xp / 100)) + 1` — quadratic, so each level needs
 * roughly twice the time of the previous one. Level 1 starts at 0 XP, level 2
 * at 100 XP, level 5 at 1,600 XP, level 10 at 8,100 XP, level 50 at 240,100 XP.
 *
 * CivilRanks are the civil-service ladder from PRD Appendix A.
 */

export interface CivilRank {
  readonly title: string;
  readonly minLevel: number;
  /** Coin wager ceiling at this rank. `null` means no cap. */
  readonly maxWager: number | null;
}

export const CIVIL_RANKS: readonly CivilRank[] = [
  { title: 'Applicant', minLevel: 1, maxWager: 50 },
  { title: 'Junior Inspector', minLevel: 5, maxWager: 250 },
  { title: 'Inspector', minLevel: 10, maxWager: 1_000 },
  { title: 'Senior Inspector', minLevel: 20, maxWager: 5_000 },
  { title: 'Bureau Chief', minLevel: 35, maxWager: 20_000 },
  { title: 'Comrade Commissar', minLevel: 50, maxWager: null },
];

export const levelFromXp = (xp: number): number => {
  if (xp < 0) return 1;
  return Math.floor(Math.sqrt(xp / 100)) + 1;
};

export const rankFromLevel = (level: number): CivilRank => {
  let current = CIVIL_RANKS[0]!;
  for (const rank of CIVIL_RANKS) {
    if (level >= rank.minLevel) current = rank;
    else break;
  }
  return current;
};

/** XP required to reach a given level. Inverse of `levelFromXp`. */
export const xpForLevel = (level: number): number => {
  if (level <= 1) return 0;
  return (level - 1) * (level - 1) * 100;
};
