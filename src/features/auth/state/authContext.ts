import { createContext } from 'react';
import type { Credentials, Session } from '../types';

export interface AuthContextValue {
  session: Session | null;
  isAuthenticated: boolean;
  login: (credentials: Credentials, remember: boolean) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
