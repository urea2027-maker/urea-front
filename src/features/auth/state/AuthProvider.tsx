import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { AuthService } from '../services';
import type { Credentials, Session } from '../types';
import { AuthContext, type AuthContextValue } from './authContext';
import { sessionStore } from './sessionStore';

interface AuthProviderProps {
  service: AuthService;
  children: ReactNode;
}

export function AuthProvider({ service, children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(() => sessionStore.load());

  const login = useCallback(
    async (credentials: Credentials, remember: boolean) => {
      const next = await service.login(credentials);
      sessionStore.save(next, remember);
      setSession(next);
    },
    [service],
  );

  const logout = useCallback(() => {
    sessionStore.clear();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, isAuthenticated: session !== null, login, logout }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
