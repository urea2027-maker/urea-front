import { AuthError } from '../errors';
import { createMockAuthService, MOCK_CREDENTIALS } from './mockAuthService';

describe('mockAuthService', () => {
  const service = createMockAuthService({ delayMs: 0 });

  it('returns a session for the demo credentials', async () => {
    const session = await service.login(MOCK_CREDENTIALS);
    expect(session.token).toBeTruthy();
    expect(session.user.email).toBe(MOCK_CREDENTIALS.email);
  });

  it('ignores email casing and surrounding spaces', async () => {
    await expect(
      service.login({ email: '  DEMO@urea.com ', password: MOCK_CREDENTIALS.password }),
    ).resolves.toBeDefined();
  });

  it('rejects wrong credentials with invalid_credentials', async () => {
    const attempt = service.login({ email: MOCK_CREDENTIALS.email, password: 'wrong' });
    await expect(attempt).rejects.toBeInstanceOf(AuthError);
    await expect(attempt).rejects.toMatchObject({ code: 'invalid_credentials' });
  });
});
