import type { Role } from './types';

/** Each role lands on, and is restricted to, its own panel. */
export const ROLE_HOME_PATH: Record<Role, string> = {
  admin: '/admin',
  driver: '/driver',
  maintenance: '/maintenance',
};
