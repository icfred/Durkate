/**
 * Wipe ALL Firestore data + ALL Firebase Auth users for the durak-icfred
 * project. Dev-only — destructive. Run with:
 *
 *   node tools/wipe-db.mjs --really-wipe
 *
 * Uses the service-account JSON from the repo root (gitignored).
 */

import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

if (!process.argv.includes('--really-wipe')) {
  console.error('Refusing to run without --really-wipe flag.');
  process.exit(1);
}

const SA_PATH =
  '/home/freaz/Documents/Projects/durak/durak-icfred-firebase-adminsdk-fbsvc-a794c72497.json';

const serviceAccount = JSON.parse(readFileSync(SA_PATH, 'utf8'));
initializeApp({
  credential: cert(serviceAccount),
  projectId: serviceAccount.project_id,
});

const auth = getAuth();
const db = getFirestore();

/** Recursively delete every document under a collection. */
async function wipeCollection(ref) {
  const snap = await ref.get();
  if (snap.empty) return 0;
  let total = 0;
  for (const doc of snap.docs) {
    // Recurse into subcollections.
    const subs = await doc.ref.listCollections();
    for (const sub of subs) total += await wipeCollection(sub);
    await doc.ref.delete();
    total++;
  }
  return total;
}

console.log(`Project: ${serviceAccount.project_id}`);

// 1) Wipe top-level collections.
const topLevel = await db.listCollections();
for (const col of topLevel) {
  const n = await wipeCollection(col);
  console.log(`  ✓ wiped ${col.id} (${n} docs)`);
}

// 2) Delete every Firebase Auth user.
let nextPageToken;
let userCount = 0;
do {
  const list = await auth.listUsers(1000, nextPageToken);
  if (list.users.length > 0) {
    const uids = list.users.map((u) => u.uid);
    await auth.deleteUsers(uids);
    userCount += uids.length;
  }
  nextPageToken = list.pageToken;
} while (nextPageToken);
console.log(`  ✓ deleted ${userCount} auth users`);

console.log('\nDone. Project is fresh.');
