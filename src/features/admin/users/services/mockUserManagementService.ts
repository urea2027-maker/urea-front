import { UserManagementError } from '../userManagementError';
import type { AdminUser } from '../types';
import type { UserManagementService } from './userManagementService';

const initialUsers: AdminUser[] = [
  {
    id: 'demo-user',
    firstName: 'Demo',
    lastName: 'Urea',
    email: 'demo@urea.com',
    phone: '5511999990001',
    role: 'admin',
    createdAt: '2026-11-30T12:00:00.000Z',
  },
  {
    id: 'driver-user',
    firstName: 'Driver',
    lastName: 'Urea',
    email: 'driver@urea.com',
    phone: '5511999990002',
    role: 'driver',
    createdAt: '2026-11-29T12:00:00.000Z',
  },
  {
    id: 'maintenance-user',
    firstName: 'Maintenance',
    lastName: 'Urea',
    email: 'maintenance@urea.com',
    phone: '5511999990003',
    role: 'maintenance',
    createdAt: '2026-11-28T12:00:00.000Z',
  },
];

const pause = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

export function createMockUserManagementService({
  delayMs = 0,
  currentUserId,
}: { delayMs?: number; currentUserId?: string } = {}): UserManagementService {
  const users = structuredClone(initialUsers);
  let nextId = 1;

  return {
    async list() {
      await pause(delayMs);
      return structuredClone(users).sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      );
    },
    async create(input) {
      await pause(delayMs);
      if (users.some((user) => user.email.toLowerCase() === input.email.toLowerCase())) {
        throw new UserManagementError('blocked');
      }
      const user: AdminUser = {
        id: `mock-user-${nextId++}`,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        role: input.role,
        ...(typeof input.avatar === 'string' ? { avatarUrl: input.avatar } : {}),
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      return structuredClone(user);
    },
    async update(id, input) {
      await pause(delayMs);
      const index = users.findIndex((user) => user.id === id);
      if (index < 0) throw new UserManagementError('not_found');
      if (
        users.some(
          (user) => user.id !== id && user.email.toLowerCase() === input.email.toLowerCase(),
        )
      ) {
        throw new UserManagementError('blocked');
      }
      const current = users[index];
      const updated: AdminUser = {
        ...current,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        role: input.role,
        ...(input.avatar === undefined
          ? {}
          : input.avatar === null
            ? { avatarUrl: null }
            : { avatarUrl: input.avatar }),
      };
      users[index] = updated;
      return structuredClone(updated);
    },
    async delete(id) {
      await pause(delayMs);
      const index = users.findIndex((user) => user.id === id);
      if (index < 0) throw new UserManagementError('not_found');
      if (
        id === currentUserId ||
        (users[index].role === 'admin' && users.filter((user) => user.role === 'admin').length <= 1)
      ) {
        throw new UserManagementError('blocked');
      }
      users.splice(index, 1);
    },
  };
}
