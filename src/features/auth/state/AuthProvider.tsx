import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { AuthService } from '../services';
import type { Credentials, LoginResult, PasswordChangeChallenge, Session } from '../types';
import { AuthContext, type AuthContextValue } from './authContext';
import { sessionStore } from './sessionStore';

interface AuthProviderProps {
  service: AuthService;
  children: ReactNode;
}

export function AuthProvider({ service, children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(() => sessionStore.load());

  const login = useCallback(
    async (credentials: Credentials, remember: boolean): Promise<LoginResult> => {
      const result = await service.login(credentials);
      if (result.kind === 'authenticated') {
        sessionStore.save(result.session, remember);
        setSession(result.session);
      }
      return result;
    },
    [service],
  );

  const completeNewPassword = useCallback(
    async (challenge: PasswordChangeChallenge, newPassword: string, remember: boolean) => {
      const next = await service.completeNewPassword(challenge, newPassword);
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
    () => ({ session, isAuthenticated: session !== null, login, completeNewPassword, logout }),
    [session, login, completeNewPassword, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
