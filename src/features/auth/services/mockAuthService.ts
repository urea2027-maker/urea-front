import { AuthError } from '../errors';
import type { AuthService } from './authService';

export const MOCK_CREDENTIALS = { email: 'demo@urea.com', password: 'Urea1234' } as const;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** In-memory adapter used until urea-back exposes the real login endpoint. */
export function createMockAuthService({ delayMs = 500 }: { delayMs?: number } = {}): AuthService {
  return {
    async login({ email, password }) {
      await wait(delayMs);

      const matches =
        email.trim().toLowerCase() === MOCK_CREDENTIALS.email &&
        password === MOCK_CREDENTIALS.password;
      if (!matches) throw new AuthError('invalid_credentials');

      return {
        token: 'mock-token',
        user: { id: 'demo-user', name: 'Demo Urea', email: MOCK_CREDENTIALS.email },
      };
    },
  };
}
