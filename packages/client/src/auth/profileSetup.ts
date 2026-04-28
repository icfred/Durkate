import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  ACTIVE_MODES,
  DEFAULT_UNLOCKS,
  INITIAL_ECONOMY,
  INITIAL_RATING,
} from '@durak/shared';
import { getFirebaseDb } from './firebase';
import { normalizeUsername } from './usernames';

export interface CreateUserProfileOpts {
  readonly uid: string;
  readonly displayName: string;
  /** Lower-cased username. Omit for guest accounts (no claim). */
  readonly username?: string;
  /** Real email for future password recovery. Omit if user didn't supply one. */
  readonly email?: string;
  readonly isGuest: boolean;
}

/**
 * Atomically writes:
 *  - users/{uid}                        — profile
 *  - users/{uid}/ratings/{mode}         — initial Glicko-2 per active mode
 *  - usernames/{lowercased}             — username claim (skipped for guests)
 *
 * Designed to be called from the auth flow on first sign-up / guest entry.
 */
export const createUserProfile = async ({
  uid,
  displayName,
  username,
  email,
  isGuest,
}: CreateUserProfileOpts): Promise<void> => {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const lower = username ? normalizeUsername(username) : null;

  batch.set(doc(db, 'users', uid), {
    uid,
    displayName,
    username: lower,
    email: email ?? null,
    isGuest,
    coins: INITIAL_ECONOMY.coins,
    xp: INITIAL_ECONOMY.xp,
    lastTopUpAt: INITIAL_ECONOMY.lastTopUpAt,
    lastPracticeAwardAt: INITIAL_ECONOMY.lastPracticeAwardAt,
    equippedCosmetics: { ...DEFAULT_UNLOCKS },
    createdAt: serverTimestamp(),
  });

  for (const mode of ACTIVE_MODES) {
    batch.set(doc(db, 'users', uid, 'ratings', mode), {
      ...INITIAL_RATING,
      updatedAt: serverTimestamp(),
    });
  }

  // Seed the inventory with the four default unlocks. Firestore rules only
  // allow self-create on these specific itemIds; everything else must be
  // granted by the worker (service-account writes bypass rules).
  const defaults = DEFAULT_UNLOCKS;
  const defaultItemIds: readonly string[] = [
    defaults.avatar,
    defaults.background,
    defaults.cardBack,
    defaults.cardFace,
    defaults.felt,
  ];
  for (const itemId of defaultItemIds) {
    batch.set(doc(db, 'users', uid, 'inventory', itemId), {
      itemId,
      unlockedAt: serverTimestamp(),
    });
  }

  if (lower) {
    batch.set(doc(db, 'usernames', lower), {
      uid,
      claimedAt: serverTimestamp(),
    });
  }

  await batch.commit();
};
