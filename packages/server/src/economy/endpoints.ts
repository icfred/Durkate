/**
 * HTTP handlers for the two server-authoritative economy endpoints. Both
 * require a Firebase ID token in the `Authorization: Bearer ...` header,
 * verify it, and write balances atomically via the service account. The
 * client cannot bypass these — Firestore rules forbid direct writes to
 * `coins` / `xp` / `lastTopUpAt`.
 */

import {
  canClaimDailyTopUp,
  DAILY_TOPUP_COINS,
  MATCH_REWARDS,
  PRACTICE_AWARD_COOLDOWN_MS,
  type MatchType,
} from '@durak/shared';
import { verifyFirebaseIdToken } from '../auth/verifyIdToken';
import {
  commitWrite,
  getDocSnapshot,
  PreconditionFailed,
  type DocSnapshot,
} from '../firestore/rest';
import { type ServiceAccount } from '../firestore/serviceAccount';

export interface EconomyEnv {
  readonly serviceAccount: ServiceAccount;
  readonly projectId: string;
}

const json = (status: number, body: unknown, extra?: HeadersInit): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(extra ?? {}) },
  });

const err = (status: number, message: string, extra?: HeadersInit): Response =>
  json(status, { error: message }, extra);

const extractBearer = (req: Request): string | null => {
  const h = req.headers.get('Authorization') ?? req.headers.get('authorization');
  if (!h) return null;
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1]! : null;
};

interface AuthOk {
  readonly uid: string;
}

const authenticate = async (
  req: Request,
  env: EconomyEnv,
  cors: HeadersInit,
): Promise<AuthOk | Response> => {
  const token = extractBearer(req);
  if (!token) return err(401, 'missing bearer token', cors);
  try {
    const verified = await verifyFirebaseIdToken(token, env.projectId);
    return { uid: verified.uid };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'invalid token';
    return err(401, message, cors);
  }
};

interface AwardMatchBody {
  readonly matchType: MatchType;
  readonly won: boolean;
}

const isAwardMatchBody = (b: unknown): b is AwardMatchBody => {
  if (!b || typeof b !== 'object') return false;
  const obj = b as Record<string, unknown>;
  const validType = obj.matchType === '1v1' || obj.matchType === '6-ffa' || obj.matchType === 'practice';
  return validType && typeof obj.won === 'boolean';
};

const fieldNumber = (snap: DocSnapshot | null, key: string, fallback: number): number => {
  const v = snap?.fields[key];
  return typeof v === 'number' ? v : fallback;
};

export const handleAwardMatch = async (
  req: Request,
  env: EconomyEnv,
  cors: HeadersInit,
): Promise<Response> => {
  const auth = await authenticate(req, env, cors);
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err(400, 'invalid json', cors);
  }
  if (!isAwardMatchBody(body)) {
    return err(400, 'expected { matchType, won }', cors);
  }

  const outcome = body.won ? 'win' : 'loss';
  const reward = MATCH_REWARDS[body.matchType][outcome];
  const path = `users/${auth.uid}`;

  const before = await getDocSnapshot(env.serviceAccount, path);
  if (!before) return err(404, 'profile not found', cors);

  if (body.matchType === 'practice') {
    const last = before.fields.lastPracticeAwardAt;
    const lastMs = last instanceof Date ? last.getTime() : 0;
    if (Date.now() - lastMs < PRACTICE_AWARD_COOLDOWN_MS) {
      return err(429, 'practice award cooldown', cors);
    }
  }

  const now = new Date();
  await commitWrite(env.serviceAccount, path, {
    increments: { coins: reward.coins, xp: reward.xp },
    ...(body.matchType === 'practice' ? { set: { lastPracticeAwardAt: now } } : {}),
  });

  return json(
    200,
    {
      coins: fieldNumber(before, 'coins', 0) + reward.coins,
      xp: fieldNumber(before, 'xp', 0) + reward.xp,
      awarded: reward,
    },
    cors,
  );
};

interface DevGrantBody {
  readonly coins?: number;
  readonly xp?: number;
}

const isDevGrantBody = (b: unknown): b is DevGrantBody => {
  if (!b || typeof b !== 'object') return false;
  const o = b as Record<string, unknown>;
  return (
    (o.coins === undefined || typeof o.coins === 'number') &&
    (o.xp === undefined || typeof o.xp === 'number')
  );
};

/**
 * Dev-only: grant arbitrary coins/xp to the authenticated user. Used by the
 * client's DevPanel to test cosmetics + lootboxes without grinding matches.
 * Auth still required (you can only grant to yourself); rate limit is a
 * single coin/xp delta capped at 100,000 to avoid runaway accidents.
 */
export const handleDevGrant = async (
  req: Request,
  env: EconomyEnv,
  cors: HeadersInit,
): Promise<Response> => {
  const auth = await authenticate(req, env, cors);
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err(400, 'invalid json', cors);
  }
  if (!isDevGrantBody(body)) {
    return err(400, 'expected { coins?, xp? }', cors);
  }
  const coins = Math.max(0, Math.min(100_000, body.coins ?? 0));
  const xp = Math.max(0, Math.min(100_000, body.xp ?? 0));
  if (coins === 0 && xp === 0) {
    return err(400, 'nothing to grant', cors);
  }

  const path = `users/${auth.uid}`;
  const before = await getDocSnapshot(env.serviceAccount, path);
  if (!before) return err(404, 'profile not found', cors);

  await commitWrite(env.serviceAccount, path, {
    increments: { coins, xp },
  });

  return json(
    200,
    {
      coins: fieldNumber(before, 'coins', 0) + coins,
      xp: fieldNumber(before, 'xp', 0) + xp,
      awarded: { coins, xp },
    },
    cors,
  );
};

export const handleDailyTopup = async (
  req: Request,
  env: EconomyEnv,
  cors: HeadersInit,
): Promise<Response> => {
  const auth = await authenticate(req, env, cors);
  if (auth instanceof Response) return auth;

  const path = `users/${auth.uid}`;
  const before = await getDocSnapshot(env.serviceAccount, path);
  if (!before) return err(404, 'profile not found', cors);

  const last = before.fields.lastTopUpAt;
  const lastIso = last instanceof Date ? last.toISOString() : null;
  const now = new Date();

  if (!canClaimDailyTopUp(lastIso, now)) {
    return json(
      200,
      {
        claimed: false,
        coins: fieldNumber(before, 'coins', 0),
        xp: fieldNumber(before, 'xp', 0),
        lastTopUpAt: lastIso,
      },
      cors,
    );
  }

  try {
    await commitWrite(env.serviceAccount, path, {
      increments: { coins: DAILY_TOPUP_COINS },
      set: { lastTopUpAt: now },
      ifUpdateTime: before.updateTime,
    });
  } catch (e) {
    if (e instanceof PreconditionFailed) {
      return err(409, 'concurrent claim — try again', cors);
    }
    throw e;
  }

  return json(
    200,
    {
      claimed: true,
      coins: fieldNumber(before, 'coins', 0) + DAILY_TOPUP_COINS,
      xp: fieldNumber(before, 'xp', 0),
      lastTopUpAt: now.toISOString(),
      awarded: { coins: DAILY_TOPUP_COINS },
    },
    cors,
  );
};
