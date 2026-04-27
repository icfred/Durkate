import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../auth/useAuth';
import { getFirebaseDb } from '../auth/firebase';

export interface UseInventoryResult {
  /** Set of cosmetic itemIds the user owns. */
  readonly owned: ReadonlySet<string>;
  readonly loading: boolean;
}

/**
 * Live snapshot of `users/{uid}/inventory/`. Returns the IDs the user owns
 * — names/categories/rarities come from the static `CATALOGUE`.
 */
export const useInventory = (): UseInventoryResult => {
  const auth = useAuth();
  const [owned, setOwned] = useState<ReadonlySet<string>>(() => new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.user) {
      setOwned(new Set());
      setLoading(false);
      return;
    }
    const db = getFirebaseDb();
    const ref = collection(db, 'users', auth.user.uid, 'inventory');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setOwned(new Set(snap.docs.map((d) => d.id)));
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
    return unsub;
  }, [auth.user]);

  return { owned, loading };
};
