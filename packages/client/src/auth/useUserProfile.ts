import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, updateDoc, type DocumentData } from 'firebase/firestore';
import { useAuth } from './useAuth';
import { getFirebaseDb } from './firebase';

export interface UserProfile {
  readonly uid: string;
  readonly displayName: string;
  readonly username: string | null;
  readonly isGuest: boolean;
  readonly coins: number;
  readonly xp: number;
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
  return {
    uid: data.uid,
    displayName: data.displayName,
    username: typeof data.username === 'string' ? data.username : null,
    isGuest: data.isGuest === true,
    coins: typeof data.coins === 'number' ? data.coins : 0,
    xp: typeof data.xp === 'number' ? data.xp : 0,
  };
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
    const db = getFirebaseDb();
    const ref = doc(db, 'users', auth.user.uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setLoading(false);
        setProfile(parseProfile(snap.data()));
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return unsub;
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
