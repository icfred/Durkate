import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const requireEnv = (name: string, value: string | undefined): string => {
  if (!value) throw new Error(`firebase: missing required env var ${name}`);
  return value;
};

let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

const ensureApp = (): FirebaseApp => {
  if (_app) return _app;
  _app = initializeApp({
    apiKey: requireEnv('VITE_FIREBASE_API_KEY', import.meta.env.VITE_FIREBASE_API_KEY),
    authDomain: requireEnv('VITE_FIREBASE_AUTH_DOMAIN', import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: requireEnv('VITE_FIREBASE_PROJECT_ID', import.meta.env.VITE_FIREBASE_PROJECT_ID),
    storageBucket: requireEnv(
      'VITE_FIREBASE_STORAGE_BUCKET',
      import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    ),
    messagingSenderId: requireEnv(
      'VITE_FIREBASE_MESSAGING_SENDER_ID',
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    ),
    appId: requireEnv('VITE_FIREBASE_APP_ID', import.meta.env.VITE_FIREBASE_APP_ID),
  });
  return _app;
};

export const getFirebaseAuth = (): Auth => {
  if (_auth) return _auth;
  _auth = getAuth(ensureApp());
  return _auth;
};

export const getFirebaseDb = (): Firestore => {
  if (_db) return _db;
  _db = getFirestore(ensureApp());
  return _db;
};
