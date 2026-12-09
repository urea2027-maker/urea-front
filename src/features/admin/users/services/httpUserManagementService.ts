import { ApiRequestFailure, authenticatedFetch, readApiJson } from '@/shared/lib/http';
import { uploadPhoto } from '@/shared/lib/httpPhotoUpload';
import { ROLES } from '@/features/auth';
import { UserManagementError } from '../userManagementError';
import type { AdminUser, SaveAdminUser } from '../types';
import type { UserManagementService } from './userManagementService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAdminUser(value: unknown): value is AdminUser {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    typeof value.email === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.role === 'string' &&
    ROLES.some((role) => role === value.role) &&
    (value.avatarUrl === undefined ||
      value.avatarUrl === null ||
      typeof value.avatarUrl === 'string') &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt))
  );
}

function mapFailure(error: unknown): UserManagementError {
  if (!(error instanceof ApiRequestFailure))
    return new UserManagementError('unknown', { cause: error });
  if (error.kind === 'network') return new UserManagementError('network', { cause: error });
  if (error.kind === 'invalid_input') return new UserManagementError('invalid', { cause: error });
  if (error.kind === 'http') {
    switch (error.status) {
      case 403:
        return new UserManagementError('forbidden', { cause: error });
      case 404:
        return new UserManagementError('not_found', { cause: error });
      case 409:
        return new UserManagementError('blocked', { cause: error });
      case 422:
        return new UserManagementError('invalid', { cause: error });
      default:
        return new UserManagementError('unknown', { cause: error });
    }
  }
  return new UserManagementError('unknown', { cause: error });
}

async function responseJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new ApiRequestFailure('http', response.status);
  return readApiJson(response);
}

async function request(
  baseUrl: string,
  token: string,
  path: string,
  method: string,
  body?: unknown,
): Promise<Response> {
  return authenticatedFetch(baseUrl, token, path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export function createHttpUserManagementService(
  baseUrl: string,
  token: string,
): UserManagementService {
  if (!baseUrl || !token)
    throw new Error('HTTP user management requires an API URL and authenticated token');

  const call = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw mapFailure(error);
    }
  };

  const requestBody = async (input: SaveAdminUser) => {
    let avatarPhotoRef: string | undefined;
    if (typeof input.avatar === 'string')
      avatarPhotoRef = await uploadPhoto(baseUrl, token, input.avatar, 'avatar');
    return {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      role: input.role,
      ...(avatarPhotoRef === undefined ? {} : { avatarPhotoRef }),
      ...(input.avatar === null ? { removeAvatar: true } : {}),
    };
  };

  return {
    async list() {
      return call(async () => {
        const response = await request(baseUrl, token, '/admin/users', 'GET');
        const body = await responseJson(response);
        if (!isRecord(body) || !Array.isArray(body.users) || !body.users.every(isAdminUser)) {
          throw new ApiRequestFailure('invalid_response');
        }
        return body.users;
      });
    },
    async create(input) {
      return call(async () => {
        const response = await request(
          baseUrl,
          token,
          '/admin/users',
          'POST',
          await requestBody(input),
        );
        const body = await responseJson(response);
        if (!isAdminUser(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },
    async update(id, input) {
      return call(async () => {
        const response = await request(
          baseUrl,
          token,
          `/admin/users/${encodeURIComponent(id)}`,
          'PUT',
          await requestBody(input),
        );
        const body = await responseJson(response);
        if (!isAdminUser(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },
    async delete(id) {
      await call(async () => {
        const response = await request(
          baseUrl,
          token,
          `/admin/users/${encodeURIComponent(id)}`,
          'DELETE',
        );
        if (!response.ok) throw new ApiRequestFailure('http', response.status);
      });
    },
  };
}
