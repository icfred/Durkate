import { useContext } from 'react';
import { AuthContext, type AuthState } from './AuthProvider';

export const useAuth = (): AuthState => useContext(AuthContext);
