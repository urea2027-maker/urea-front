import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpUserManagementService } from './httpUserManagementService';

afterEach(() => vi.unstubAllGlobals());

const user = {
  id: 'user-1',
  firstName: 'Ana',
  lastName: 'Pérez',
  email: 'ana@example.com',
  phone: '573001234567',
  role: 'maintenance',
  avatarUrl: null,
  createdAt: '2026-12-08T12:00:00Z',
};

describe('createHttpUserManagementService', () => {
  it('lists users with the authenticated token and validates the response', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ users: [user] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      createHttpUserManagementService('https://api.example', 'token').list(),
    ).resolves.toEqual([user]);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example/admin/users');
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer token');
  });

  it('uploads avatar privately before creating the Cognito user', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            uploadUrl: 'https://photos.example/upload',
            photoRef: 's3://photos/white-martins/avatar.png',
            expiresAt: '2026-12-08T12:00:00Z',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(user), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await createHttpUserManagementService('https://api.example', 'token').create({
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      phone: '573001234567',
      role: 'maintenance',
      avatar: 'data:image/png;base64,aA==',
    });

    expect(result).toEqual(user);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toMatchObject({
      purpose: 'avatar',
      contentType: 'image/png',
      sizeBytes: 1,
    });
    expect(JSON.parse(fetchMock.mock.calls[2][1].body as string)).toMatchObject({
      email: 'ana@example.com',
      avatarPhotoRef: 's3://photos/white-martins/avatar.png',
    });
    expect(fetchMock.mock.calls[2][1].body).not.toContain('data:image/png');
  });
});
