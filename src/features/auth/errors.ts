export type AuthErrorCode = 'invalid_credentials' | 'network' | 'unknown';

/** Domain error. `code` is also the i18n key under `auth:errors.*`. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = 'AuthError';
    this.code = code;
  }
}
