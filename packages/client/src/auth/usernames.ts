/**
 * Username utilities. Usernames are case-insensitively unique but case-preserved
 * for display. Stored at `usernames/{lowercased}` in Firestore.
 */

const MIN_LEN = 3;
const MAX_LEN = 20;
const VALID_CHARS = /^[a-zA-Z0-9_-]+$/;

const ADJECTIVES = [
  'quick',
  'silent',
  'lucky',
  'brave',
  'sharp',
  'wild',
  'sly',
  'royal',
  'crooked',
  'noble',
  'iron',
  'velvet',
  'amber',
  'shadow',
  'frosty',
  'restless',
  'crimson',
  'shifty',
  'stoic',
  'wandering',
] as const;

const NOUNS = [
  'fox',
  'jack',
  'queen',
  'wolf',
  'sparrow',
  'rook',
  'sage',
  'tinker',
  'bishop',
  'knight',
  'gambler',
  'rogue',
  'baron',
  'falcon',
  'mariner',
  'coyote',
  'nomad',
  'stag',
  'phoenix',
  'lynx',
] as const;

export const normalizeUsername = (raw: string): string => raw.trim().toLowerCase();

export interface UsernameValidation {
  readonly ok: boolean;
  readonly reason?: string;
}

export const validateUsername = (raw: string): UsernameValidation => {
  const trimmed = raw.trim();
  if (trimmed.length < MIN_LEN)
    return { ok: false, reason: `at least ${MIN_LEN.toString()} characters` };
  if (trimmed.length > MAX_LEN)
    return { ok: false, reason: `at most ${MAX_LEN.toString()} characters` };
  if (!VALID_CHARS.test(trimmed)) return { ok: false, reason: 'letters, digits, _ or - only' };
  return { ok: true };
};

const pick = <T>(arr: readonly T[]): T => {
  const i = Math.floor(Math.random() * arr.length);
  const v = arr[i];
  if (v === undefined) throw new Error('pick from empty array');
  return v;
};

export const generateRandomUsername = (): string => {
  const adj = pick(ADJECTIVES);
  const noun = pick(NOUNS);
  const suffix = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(2, '0');
  return `${adj}-${noun}-${suffix}`;
};

/**
 * Build the synthetic email used when the user registers without providing one.
 * Domain is intentionally non-routable.
 */
export const syntheticEmail = (username: string): string =>
  `${normalizeUsername(username)}@guest.durak-icfred.local`;

export const isSyntheticEmail = (email: string | null | undefined): boolean =>
  email?.endsWith('@guest.durak-icfred.local') ?? false;
