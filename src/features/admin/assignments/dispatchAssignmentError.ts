export const DISPATCH_ASSIGNMENT_ERROR_KINDS = [
  'network',
  'not_found',
  'blocked',
  'invalid',
  'forbidden',
  'unknown',
] as const;

export type DispatchAssignmentErrorKind = (typeof DISPATCH_ASSIGNMENT_ERROR_KINDS)[number];

export class DispatchAssignmentError extends Error {
  constructor(
    readonly kind: DispatchAssignmentErrorKind,
    options?: ErrorOptions,
  ) {
    super(`Dispatch assignment operation failed: ${kind}`, options);
    this.name = 'DispatchAssignmentError';
  }
}
