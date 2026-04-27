import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ACTIVE_MODES, INITIAL_ECONOMY, INITIAL_RATING } from '@durak/shared';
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
    createdAt: serverTimestamp(),
  });

  for (const mode of ACTIVE_MODES) {
    batch.set(doc(db, 'users', uid, 'ratings', mode), {
      ...INITIAL_RATING,
      updatedAt: serverTimestamp(),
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
