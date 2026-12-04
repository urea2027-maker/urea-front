import type { Credentials, LoginResult, PasswordChangeChallenge, Session } from '../types';

/** Contract every auth backend adapter must fulfil. */
export interface AuthService {
  login(credentials: Credentials): Promise<LoginResult>;
  completeNewPassword(challenge: PasswordChangeChallenge, newPassword: string): Promise<Session>;
}
