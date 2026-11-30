import { env } from '@/config/env';
import type { AuthService } from './authService';
import { createHttpAuthService } from './httpAuthService';
import { createMockAuthService } from './mockAuthService';

export type { AuthService } from './authService';

export function createAuthService(): AuthService {
  if (env.authMode === 'http') {
    if (!env.apiUrl) throw new Error('VITE_API_URL is required when VITE_AUTH_MODE=http');
    return createHttpAuthService(env.apiUrl);
  }
  return createMockAuthService();
}
