/**
 * Tiny client wrapper around the Worker's `/me/*` endpoints. The Worker is
 * server-authoritative for currency — these calls return the new balance,
 * but the source of truth lives in Firestore (where the Worker writes it).
 */

import type { MatchType, Reward } from '@durak/shared';
import { getFirebaseAuth } from '../auth/firebase';

const WORKER_BASE_URL = (import.meta.env.VITE_WORKER_BASE_URL ?? 'ws://localhost:8787').replace(
  /\/$/,
  '',
);
const HTTP_BASE_URL = WORKER_BASE_URL.replace(/^ws/, 'http');

export interface AwardMatchResponse {
  readonly coins: number;
  readonly xp: number;
  readonly awarded: Reward;
}

const getIdToken = async (): Promise<string | null> => {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
};

export const postAwardMatch = async (
  matchType: MatchType,
  won: boolean,
): Promise<AwardMatchResponse> => {
  const token = await getIdToken();
  if (!token) throw new Error('not signed in');
  const res = await fetch(`${HTTP_BASE_URL}/me/award-match`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ matchType, won }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`award-match failed: ${res.status.toString()} ${text}`);
  }
  return (await res.json()) as AwardMatchResponse;
};

export type LootboxPurchaseResponse =
  | {
      readonly itemId: string;
      readonly rarity: 'common' | 'rare' | 'epic';
      readonly category: 'avatar' | 'background' | 'cardBack' | 'cardFace' | 'felt' | 'emote';
      readonly name: string;
      readonly coins: number;
    }
  | {
      readonly refunded: true;
      readonly coins: number;
      readonly ownedCount: number;
      readonly poolSize: number;
    };

export const postLootboxPurchase = async (): Promise<LootboxPurchaseResponse> => {
  const token = await getIdToken();
  if (!token) throw new Error('not signed in');
  const res = await fetch(`${HTTP_BASE_URL}/me/lootbox/purchase`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`lootbox purchase failed: ${res.status.toString()} ${text}`);
  }
  return (await res.json()) as LootboxPurchaseResponse;
};

export interface DevGrantResponse {
  readonly coins: number;
  readonly xp: number;
  readonly awarded: { coins: number; xp: number };
}

export const postDevGrant = async (
  coins: number,
  xp = 0,
): Promise<DevGrantResponse> => {
  const token = await getIdToken();
  if (!token) throw new Error('not signed in');
  const res = await fetch(`${HTTP_BASE_URL}/me/dev-grant`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ coins, xp }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`dev-grant failed: ${res.status.toString()} ${text}`);
  }
  return (await res.json()) as DevGrantResponse;
};

export interface DailyTopupResponse {
  readonly claimed: boolean;
  readonly coins: number;
  readonly xp: number;
  readonly lastTopUpAt: string | null;
  readonly awarded?: { coins: number };
}

export const postDailyTopup = async (): Promise<DailyTopupResponse> => {
  const token = await getIdToken();
  if (!token) throw new Error('not signed in');
  const res = await fetch(`${HTTP_BASE_URL}/me/daily-topup`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`daily-topup failed: ${res.status.toString()} ${text}`);
  }
  return (await res.json()) as DailyTopupResponse;
};
