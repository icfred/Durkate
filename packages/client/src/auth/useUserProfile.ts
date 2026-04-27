import { useCallback, useEffect, useState } from 'react';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ACTIVE_MODES, INITIAL_RATING } from '@durak/shared';
import { useAuth } from './useAuth';
import { getFirebaseDb } from './firebase';

export interface UserProfile {
  readonly uid: string;
  readonly displayName: string;
}

export interface UseUserProfileResult {
  readonly profile: UserProfile | null;
  readonly loading: boolean;
  readonly error: string | null;
  readonly updateDisplayName: (name: string) => Promise<void>;
}

const parseProfile = (data: DocumentData | undefined): UserProfile | null => {
  if (!data) return null;
  if (typeof data.uid !== 'string' || typeof data.displayName !== 'string') return null;
  return { uid: data.uid, displayName: data.displayName };
};

const defaultDisplayName = (user: User): string => {
  if (user.email) {
    const local = user.email.split('@')[0];
    if (local && local.length > 0) return local;
  }
  return `player-${user.uid.slice(0, 6)}`;
};

const ensureProfile = async (user: User): Promise<void> => {
  const db = getFirebaseDb();
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  const batch = writeBatch(db);
  batch.set(ref, {
    uid: user.uid,
    displayName: defaultDisplayName(user),
    createdAt: serverTimestamp(),
  });
  for (const mode of ACTIVE_MODES) {
    const ratingRef = doc(db, 'users', user.uid, 'ratings', mode);
    batch.set(ratingRef, {
      ...INITIAL_RATING,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
};

export const useUserProfile = (): UseUserProfileResult => {
  const auth = useAuth();
  const uid = auth.user?.uid;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const user = auth.user;
    let cancelled = false;
    let unsub: (() => void) | null = null;

    const setup = async (): Promise<void> => {
      try {
        await ensureProfile(user);
        if (cancelled) return;
        const db = getFirebaseDb();
        const ref = doc(db, 'users', user.uid);
        unsub = onSnapshot(
          ref,
          (snap) => {
            if (cancelled) return;
            setLoading(false);
            setProfile(parseProfile(snap.data()));
          },
          (err) => {
            if (cancelled) return;
            setError(err.message);
            setLoading(false);
          },
        );
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'profile load failed');
        setLoading(false);
      }
    };

    void setup();

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [auth.user, uid]);

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!auth.user) return;
      const trimmed = name.trim();
      if (!trimmed) return;
      const db = getFirebaseDb();
      const ref = doc(db, 'users', auth.user.uid);
      await updateDoc(ref, { displayName: trimmed });
    },
    [auth.user],
  );

  return { profile, loading, error, updateDisplayName };
};
