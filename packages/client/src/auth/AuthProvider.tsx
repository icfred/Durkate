import { createContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { getFirebaseAuth } from './firebase';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthState {
  readonly user: User | null;
  readonly status: AuthStatus;
}

export const AuthContext = createContext<AuthState>({ user: null, status: 'loading' });

interface AuthProviderProps {
  readonly children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({ user: null, status: 'loading' });

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      setState({ user, status: user ? 'authenticated' : 'anonymous' });
    });
    return unsub;
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
