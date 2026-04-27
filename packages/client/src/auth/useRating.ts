import { useEffect, useState } from 'react';
import { doc, onSnapshot, type DocumentData } from 'firebase/firestore';
import { INITIAL_RATING, type Glicko2Rating, type Mode } from '@durak/shared';
import { useAuth } from './useAuth';
import { getFirebaseDb } from './firebase';

export interface UseRatingResult {
  readonly rating: Glicko2Rating | null;
  readonly loading: boolean;
}

const parseRating = (data: DocumentData | undefined): Glicko2Rating | null => {
  if (!data) return null;
  if (
    typeof data.rating !== 'number' ||
    typeof data.rd !== 'number' ||
    typeof data.volatility !== 'number'
  ) {
    return null;
  }
  return { rating: data.rating, rd: data.rd, volatility: data.volatility };
};

export const useRating = (mode: Mode): UseRatingResult => {
  const auth = useAuth();
  const [rating, setRating] = useState<Glicko2Rating | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.user) {
      setLoading(false);
      setRating(null);
      return;
    }
    const db = getFirebaseDb();
    const ref = doc(db, 'users', auth.user.uid, 'ratings', mode);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setLoading(false);
        setRating(parseRating(snap.data()) ?? INITIAL_RATING);
      },
      () => {
        setLoading(false);
      },
    );
    return unsub;
  }, [auth.user, mode]);

  return { rating, loading };
};
