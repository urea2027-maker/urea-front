import { afterEach, vi } from 'vitest';
import { createHttpAuthService } from './httpAuthService';

const credentials = { email: 'a@b.co', password: 'secret' };
const session = {
  token: 't',
  user: { id: '1', name: 'A', email: 'a@b.co', role: 'admin', companyId: 'white-martins' },
};
const challenge = { challenge: 'new_password_required' as const, username: 'a@b.co', session: 'cognito-session' };

function mockFetch(impl: () => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('httpAuthService', () => {
  const service = createHttpAuthService('https://api.test');

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('POSTs credentials to /auth/login and returns the session result', async () => {
    const fetchMock = mockFetch(async () => Response.json(session));

    await expect(service.login(credentials)).resolves.toEqual({ kind: 'authenticated', session });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/auth/login',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(credentials) }),
    );
  });

  it('returns Cognito new-password challenges without treating them as signed-in sessions', async () => {
    mockFetch(async () => Response.json(challenge, { status: 202 }));
    await expect(service.login(credentials)).resolves.toEqual({ kind: 'password_change_required', challenge });
  });

  it('posts a new password with the in-memory challenge and returns the session', async () => {
    const fetchMock = mockFetch(async () => Response.json(session));
    await expect(service.completeNewPassword(challenge, 'Str0ngNewPassw0rd!')).resolves.toEqual(session);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/auth/new-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ username: challenge.username, session: challenge.session, newPassword: 'Str0ngNewPassw0rd!' }),
      }),
    );
  });

  it.each([400, 401])('maps HTTP %i to invalid_credentials', async (status) => {
    mockFetch(async () => new Response(null, { status }));
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'invalid_credentials' });
  });

  it('maps login throttling to rate_limited', async () => {
    mockFetch(async () => new Response(null, { status: 429 }));
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'rate_limited' });
  });

  it('maps other HTTP errors to unknown', async () => {
    mockFetch(async () => new Response(null, { status: 500 }));
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'unknown' });
  });

  it('maps an expired password challenge separately', async () => {
    mockFetch(async () => new Response(null, { status: 401 }));
    await expect(service.completeNewPassword(challenge, 'Str0ngNewPassw0rd!')).rejects.toMatchObject({ code: 'challenge_expired' });
  });

  it.each([400, 422])('maps HTTP %i from password change to password_policy', async (status) => {
    mockFetch(async () => new Response(null, { status }));
    await expect(service.completeNewPassword(challenge, 'weak')).rejects.toMatchObject({ code: 'password_policy' });
  });

  it('maps a failed request to network', async () => {
    mockFetch(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'network' });
  });

  it('maps an unreadable body to unknown', async () => {
    mockFetch(async () => new Response('not json', { status: 200 }));
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'unknown' });
  });
});
