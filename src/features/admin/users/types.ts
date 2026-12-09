import type { Role } from '@/features/auth';

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
  avatarUrl?: string | null;
  createdAt: string;
}

export interface SaveAdminUser {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
  /** Undefined keeps the current photo, null removes it, and a data URL replaces it. */
  avatar?: string | null;
}
