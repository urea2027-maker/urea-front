import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestFailure } from './http';
import { uploadPhoto } from './httpPhotoUpload';

afterEach(() => vi.unstubAllGlobals());

describe('uploadPhoto avatar purpose', () => {
  it('requests an avatar upload target and uploads the bytes', async () => {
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
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      uploadPhoto('https://api.example', 'token', 'data:image/png;base64,aA==', 'avatar'),
    ).resolves.toBe('s3://photos/white-martins/avatar.png');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toMatchObject({ purpose: 'avatar', contentType: 'image/png', sizeBytes: 1 });
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer token');
    expect(String(fetchMock.mock.calls[1][0])).toBe('https://photos.example/upload');
  });

  it('rejects WebP avatars before requesting a signed upload', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      uploadPhoto('https://api.example', 'token', 'data:image/webp;base64,aA==', 'avatar'),
    ).rejects.toMatchObject({ kind: 'invalid_input' } satisfies Partial<ApiRequestFailure>);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
