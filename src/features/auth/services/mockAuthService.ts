import { AuthError } from '../errors';
import type { LoginResult, Role, User } from '../types';
import type { AuthService } from './authService';

export const MOCK_PASSWORD = 'Urea1234';

/** One development user per role, all sharing `MOCK_PASSWORD`. */
export const MOCK_USERS = {
  admin: {
    id: 'demo-user',
    name: 'Demo Urea',
    email: 'demo@urea.com',
    role: 'admin',
    companyId: 'white-martins',
  },
  driver: {
    id: 'driver-user',
    name: 'Driver Urea',
    email: 'driver@urea.com',
    role: 'driver',
    companyId: 'white-martins',
  },
  maintenance: {
    id: 'maintenance-user',
    name: 'Maintenance Urea',
    email: 'maintenance@urea.com',
    role: 'maintenance',
    companyId: 'white-martins',
  },
} as const satisfies Record<Role, User>;

/** Credentials of the admin user. */
export const MOCK_CREDENTIALS = { email: MOCK_USERS.admin.email, password: MOCK_PASSWORD } as const;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** In-memory adapter used until urea-back exposes the real login endpoint. */
export function createMockAuthService({ delayMs = 500 }: { delayMs?: number } = {}): AuthService {
  return {
    async login({ email, password }) {
      await wait(delayMs);

      const normalizedEmail = email.trim().toLowerCase();
      const user = Object.values<User>(MOCK_USERS).find((u) => u.email === normalizedEmail);
      if (!user || password !== MOCK_PASSWORD) throw new AuthError('invalid_credentials');

      return { kind: 'authenticated', session: { token: 'mock-token', user } } satisfies LoginResult;
    },
    async completeNewPassword() {
      throw new AuthError('challenge_expired');
    },
  };
}
