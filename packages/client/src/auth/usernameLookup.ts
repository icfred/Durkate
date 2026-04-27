import { doc, getDoc } from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import { normalizeUsername } from './usernames';

export interface UsernameLookupResult {
  readonly taken: boolean;
  readonly uid?: string;
}

export const lookupUsername = async (raw: string): Promise<UsernameLookupResult> => {
  const lower = normalizeUsername(raw);
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'usernames', lower));
  if (!snap.exists()) return { taken: false };
  const data = snap.data();
  const uid = typeof data?.uid === 'string' ? data.uid : undefined;
  return uid ? { taken: true, uid } : { taken: true };
};
