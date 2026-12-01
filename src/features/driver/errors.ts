export type DriverErrorCode = 'network' | 'not_found' | 'blocked' | 'invalid' | 'unknown';

/** Domain error. `code` tells the UI what went wrong; the UI owns the wording. */
export class DriverError extends Error {
  readonly code: DriverErrorCode;

  constructor(code: DriverErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = 'DriverError';
    this.code = code;
  }
}
