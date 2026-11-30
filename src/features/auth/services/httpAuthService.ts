import { AuthError } from '../errors';
import type { Session } from '../types';
import type { AuthService } from './authService';

/** Adapter for urea-back. Contract: specs/001-login/contracts/auth-api.md */
export function createHttpAuthService(baseUrl: string): AuthService {
  return {
    async login(credentials) {
      let response: Response;
      try {
        response = await fetch(`${baseUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        });
      } catch (cause) {
        throw new AuthError('network', { cause });
      }

      if (response.status === 400 || response.status === 401) {
        throw new AuthError('invalid_credentials');
      }
      if (!response.ok) throw new AuthError('unknown');

      try {
        return (await response.json()) as Session;
      } catch (cause) {
        throw new AuthError('unknown', { cause });
      }
    },
  };
}
