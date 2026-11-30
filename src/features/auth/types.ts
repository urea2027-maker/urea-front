export interface Credentials {
  email: string;
  password: string;
}

export const ROLES = ['admin', 'driver', 'maintenance'] as const;

export type Role = (typeof ROLES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Session {
  token: string;
  user: User;
}
