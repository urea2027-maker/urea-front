import { AuthError } from '../errors';
import { isCompanyId } from '@/shared/company/companies';
import { ROLES, type LoginResult, type PasswordChangeChallenge, type Session } from '../types';
import type { AuthService } from './authService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value) || !isRecord(value.user)) return false;
  const user = value.user;
  return typeof value.token === 'string' && value.token.length > 0 &&
    typeof user.id === 'string' && typeof user.name === 'string' && typeof user.email === 'string' &&
    typeof user.role === 'string' && ROLES.some((role) => role === user.role) && isCompanyId(user.companyId) &&
    (user.avatarUrl === undefined || typeof user.avatarUrl === 'string');
}

function isPasswordChangeChallenge(value: unknown): value is PasswordChangeChallenge {
  return isRecord(value) && value.challenge === 'new_password_required' &&
    typeof value.username === 'string' && value.username.length > 0 &&
    typeof value.session === 'string' && value.session.length > 0;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch (cause) {
    throw new AuthError('unknown', { cause });
  }
}

/** Adapter for urea-back. Contract: specs/001-login/contracts/auth-api.md */
export function createHttpAuthService(baseUrl: string): AuthService {
  const url = baseUrl.replace(/\/+$/, '');
  return {
    async login(credentials) {
      let response: Response;
      try {
        response = await fetch(`${url}/auth/login`, {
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
      if (response.status === 429) throw new AuthError('rate_limited');
      if (response.status === 202) {
        const body = await readJson(response);
        if (!isPasswordChangeChallenge(body)) throw new AuthError('unknown');
        return { kind: 'password_change_required', challenge: body } satisfies LoginResult;
      }
      if (!response.ok) throw new AuthError('unknown');

      const body = await readJson(response);
      if (!isSession(body)) throw new AuthError('unknown');
      return { kind: 'authenticated', session: body } satisfies LoginResult;
    },

    async completeNewPassword(challenge, newPassword) {
      let response: Response;
      try {
        response = await fetch(`${url}/auth/new-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: challenge.username, session: challenge.session, newPassword }),
        });
      } catch (cause) {
        throw new AuthError('network', { cause });
      }

      if (response.status === 400 || response.status === 422) throw new AuthError('password_policy');
      if (response.status === 401) throw new AuthError('challenge_expired');
      if (response.status === 429) throw new AuthError('rate_limited');
      if (!response.ok) throw new AuthError('unknown');

      const body = await readJson(response);
      if (!isSession(body)) throw new AuthError('unknown');
      return body;
    },
  };
}
