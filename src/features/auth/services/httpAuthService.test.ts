import { afterEach, vi } from 'vitest';
import { createHttpAuthService } from './httpAuthService';

const credentials = { email: 'a@b.co', password: 'secret' };
const session = {
  token: 't',
  user: { id: '1', name: 'A', email: 'a@b.co', role: 'admin', companyId: 'white-martins' },
};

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

  it('POSTs the credentials to /auth/login and returns the session', async () => {
    const fetchMock = mockFetch(async () => Response.json(session));

    await expect(service.login(credentials)).resolves.toEqual(session);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/auth/login',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(credentials) }),
    );
  });

  it.each([400, 401])('maps HTTP %i to invalid_credentials', async (status) => {
    mockFetch(async () => new Response(null, { status }));
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'invalid_credentials' });
  });

  it('maps other HTTP errors to unknown', async () => {
    mockFetch(async () => new Response(null, { status: 500 }));
    await expect(service.login(credentials)).rejects.toMatchObject({ code: 'unknown' });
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
