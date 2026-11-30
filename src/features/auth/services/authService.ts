import type { Credentials, Session } from '../types';

/** Contract every auth backend adapter must fulfil (mock today, urea-back later). */
export interface AuthService {
  login(credentials: Credentials): Promise<Session>;
}
