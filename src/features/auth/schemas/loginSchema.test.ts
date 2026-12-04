import { loginSchema, newPasswordSchema } from './loginSchema';

const valid = { email: 'demo@urea.com', password: 'Urea1234', rememberMe: false };

describe('loginSchema', () => {
  it('accepts valid credentials', () => {
    expect(loginSchema.safeParse(valid).success).toBe(true);
  });

  describe('newPasswordSchema', () => {
    const validPassword = 'Str0ngNewPassw0rd!';

    it('accepts matching passwords that satisfy the Cognito policy', () => {
      expect(newPasswordSchema.safeParse({ newPassword: validPassword, confirmPassword: validPassword }).success).toBe(true);
    });

    it('rejects weak passwords and mismatched confirmation', () => {
      expect(newPasswordSchema.safeParse({ newPassword: 'weak', confirmPassword: 'weak' }).error?.issues[0]?.message)
        .toBe('validation.passwordPolicy');
      expect(newPasswordSchema.safeParse({ newPassword: validPassword, confirmPassword: 'different' }).error?.issues[0]?.message)
        .toBe('validation.passwordMismatch');
    });
  });

  it('trims the email', () => {
    const result = loginSchema.safeParse({ ...valid, email: '  demo@urea.com  ' });
    expect(result.success && result.data.email).toBe('demo@urea.com');
  });

  it('requires an email', () => {
    const result = loginSchema.safeParse({ ...valid, email: '' });
    expect(result.error?.issues[0]?.message).toBe('validation.emailRequired');
  });

  it('rejects a malformed email', () => {
    const result = loginSchema.safeParse({ ...valid, email: 'not-an-email' });
    expect(result.error?.issues[0]?.message).toBe('validation.emailInvalid');
  });

  it('requires a password', () => {
    const result = loginSchema.safeParse({ ...valid, password: '' });
    expect(result.error?.issues[0]?.message).toBe('validation.passwordRequired');
  });
});
