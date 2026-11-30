import type { CompanyId } from '@/shared/company/companies';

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
  /** Company (tenant) the user belongs to; all their data is scoped to it. */
  companyId: CompanyId;
  /** Profile photo; initials are shown when the backend does not provide one. */
  avatarUrl?: string;
}

export interface Session {
  token: string;
  user: User;
}
