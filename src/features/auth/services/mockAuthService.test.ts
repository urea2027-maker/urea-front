import { AuthError } from '../errors';
import { ROLES } from '../types';
import {
  createMockAuthService,
  MOCK_CREDENTIALS,
  MOCK_PASSWORD,
  MOCK_USERS,
} from './mockAuthService';

describe('mockAuthService', () => {
  const service = createMockAuthService({ delayMs: 0 });

  it('returns a session for the demo credentials', async () => {
    const result = await service.login(MOCK_CREDENTIALS);
    expect(result.kind).toBe('authenticated');
    if (result.kind !== 'authenticated') throw new Error('mock login should not require a password change');
    const { session } = result;
    expect(session.token).toBeTruthy();
    expect(session.user.email).toBe(MOCK_CREDENTIALS.email);
  });

  it('has exactly one mock user per role', () => {
    expect(Object.keys(MOCK_USERS).sort()).toEqual([...ROLES].sort());
    for (const role of ROLES) expect(MOCK_USERS[role].role).toBe(role);
  });

  it.each(ROLES)('signs in the %s user with their own role', async (role) => {
    const result = await service.login({ email: MOCK_USERS[role].email, password: MOCK_PASSWORD });
    expect(result).toMatchObject({ kind: 'authenticated', session: { user: MOCK_USERS[role] } });
  });

  it('ignores email casing and surrounding spaces', async () => {
    await expect(
      service.login({ email: '  DRIVER@urea.com ', password: MOCK_PASSWORD }),
    ).resolves.toMatchObject({ kind: 'authenticated', session: { user: { role: 'driver' } } });
  });

  it('rejects wrong credentials with invalid_credentials', async () => {
    const attempt = service.login({ email: MOCK_CREDENTIALS.email, password: 'wrong' });
    await expect(attempt).rejects.toBeInstanceOf(AuthError);
    await expect(attempt).rejects.toMatchObject({ code: 'invalid_credentials' });
  });

  it('rejects unknown emails', async () => {
    await expect(
      service.login({ email: 'nobody@urea.com', password: MOCK_PASSWORD }),
    ).rejects.toMatchObject({ code: 'invalid_credentials' });
  });
});
