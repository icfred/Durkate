/**
 * `POST /me/lootbox/purchase` — server-authoritative drop. Atomically deducts
 * coins, picks a cosmetic the user doesn't already own, and writes the
 * inventory entry. Returns the dropped item or a refund signal if the user
 * has already collected every item in the pool.
 */

import {
  DROP_POOL,
  LOOTBOX_COST_COINS,
  pickLootboxDrop,
  type Cosmetic,
} from '@durak/shared';
import { verifyFirebaseIdToken } from '../auth/verifyIdToken';
import { commitWrite, getDocSnapshot, type DocSnapshot } from '../firestore/rest';
import { getAccessToken, type ServiceAccount } from '../firestore/serviceAccount';

export interface LootboxEnv {
  readonly serviceAccount: ServiceAccount;
  readonly projectId: string;
}

const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects';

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

interface InventoryDoc {
  readonly fields?: Record<string, unknown>;
  readonly name?: string;
}

interface ListResponse {
  readonly documents?: InventoryDoc[];
}

const listInventory = async (
  sa: ServiceAccount,
  uid: string,
): Promise<Set<string>> => {
  const token = await getAccessToken(sa);
  const url = `${FIRESTORE_BASE}/${sa.project_id}/databases/(default)/documents/users/${uid}/inventory`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) {
    if (res.status === 404) return new Set();
    throw new Error(`firestore list inventory failed: ${res.status.toString()}`);
  }
  const body: ListResponse = await res.json();
  const owned = new Set<string>();
  for (const doc of body.documents ?? []) {
    if (!doc.name) continue;
    const id = doc.name.split('/').pop();
    if (id) owned.add(id);
  }
  return owned;
};

const fieldNumber = (snap: DocSnapshot | null, key: string, fallback: number): number => {
  const v = snap?.fields[key];
  return typeof v === 'number' ? v : fallback;
};

export const handleLootboxPurchase = async (
  req: Request,
  env: LootboxEnv,
  cors: HeadersInit,
): Promise<Response> => {
  const token = extractBearer(req);
  if (!token) return err(401, 'missing bearer token', cors);

  let uid: string;
  try {
    uid = (await verifyFirebaseIdToken(token, env.projectId)).uid;
  } catch (e) {
    return err(401, e instanceof Error ? e.message : 'invalid token', cors);
  }

  const profilePath = `users/${uid}`;
  const profile = await getDocSnapshot(env.serviceAccount, profilePath);
  if (!profile) return err(404, 'profile not found', cors);

  const balance = fieldNumber(profile, 'coins', 0);
  if (balance < LOOTBOX_COST_COINS) {
    return err(402, 'insufficient coins', cors);
  }

  const owned = await listInventory(env.serviceAccount, uid);
  const drop = pickLootboxDrop({ random: Math.random, owned });

  if ('refunded' in drop) {
    // Pool exhausted — don't take the user's coins.
    return json(
      200,
      { refunded: true, coins: balance, ownedCount: owned.size, poolSize: DROP_POOL.length },
      cors,
    );
  }

  const cosmetic: Cosmetic = drop.cosmetic;
  const now = new Date();

  // Deduct coins on the profile (atomic) and write the inventory doc.
  await commitWrite(env.serviceAccount, profilePath, {
    increments: { coins: -LOOTBOX_COST_COINS },
  });
  await commitWrite(env.serviceAccount, `${profilePath}/inventory/${cosmetic.id}`, {
    set: { itemId: cosmetic.id, unlockedAt: now },
  });

  return json(
    200,
    {
      itemId: cosmetic.id,
      rarity: cosmetic.rarity,
      category: cosmetic.category,
      name: cosmetic.name,
      coins: balance - LOOTBOX_COST_COINS,
    },
    cors,
  );
};
