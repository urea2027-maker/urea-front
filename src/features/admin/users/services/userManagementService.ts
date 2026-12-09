import type { AdminUser, SaveAdminUser } from '../types';

export interface UserManagementService {
  list(): Promise<AdminUser[]>;
  create(input: SaveAdminUser): Promise<AdminUser>;
  update(id: string, input: SaveAdminUser): Promise<AdminUser>;
  delete(id: string): Promise<void>;
}
