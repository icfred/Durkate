import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, updateDoc, type DocumentData } from 'firebase/firestore';
import {
  DEFAULT_UNLOCKS,
  type Category,
  type EquippedCosmetics,
} from '@durak/shared';
import { useAuth } from './useAuth';
import { getFirebaseDb } from './firebase';

export interface UserProfile {
  readonly uid: string;
  readonly displayName: string;
  readonly username: string | null;
  readonly isGuest: boolean;
  readonly coins: number;
  readonly xp: number;
  readonly equippedCosmetics: EquippedCosmetics;
}

export interface UseUserProfileResult {
  readonly profile: UserProfile | null;
  readonly loading: boolean;
  readonly error: string | null;
  readonly updateDisplayName: (name: string) => Promise<void>;
  readonly equipCosmetic: (category: Category, itemId: string) => Promise<void>;
}

const parseEquipped = (data: DocumentData | undefined): EquippedCosmetics => {
  const eq = data?.equippedCosmetics as Partial<EquippedCosmetics> | undefined;
  if (!eq || typeof eq !== 'object') return { ...DEFAULT_UNLOCKS };
  return {
    avatar: typeof eq.avatar === 'string' ? eq.avatar : DEFAULT_UNLOCKS.avatar,
    background:
      typeof eq.background === 'string' ? eq.background : DEFAULT_UNLOCKS.background,
    cardBack: typeof eq.cardBack === 'string' ? eq.cardBack : DEFAULT_UNLOCKS.cardBack,
    cardFace: typeof eq.cardFace === 'string' ? eq.cardFace : DEFAULT_UNLOCKS.cardFace,
    felt: typeof eq.felt === 'string' ? eq.felt : DEFAULT_UNLOCKS.felt,
  };
};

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
    equippedCosmetics: parseEquipped(data),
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

  const equipCosmetic = useCallback(
    async (category: Category, itemId: string) => {
      if (!auth.user || !profile) return;
      const next: EquippedCosmetics = {
        ...profile.equippedCosmetics,
        [category]: itemId,
      };
      const db = getFirebaseDb();
      const ref = doc(db, 'users', auth.user.uid);
      await updateDoc(ref, { equippedCosmetics: next });
    },
    [auth.user, profile],
  );

  return { profile, loading, error, updateDisplayName, equipCosmetic };
};
