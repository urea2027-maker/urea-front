export type UserManagementErrorKind =
  'network' | 'not_found' | 'blocked' | 'invalid' | 'forbidden' | 'unknown';

export class UserManagementError extends Error {
  constructor(
    readonly kind: UserManagementErrorKind,
    options?: ErrorOptions,
  ) {
    super(kind, options);
    this.name = 'UserManagementError';
  }
}
