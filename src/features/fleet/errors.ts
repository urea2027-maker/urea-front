export type FleetErrorCode = 'network' | 'not_found' | 'blocked' | 'invalid' | 'unknown';

/** Domain error. `code` tells the UI what went wrong; the UI owns the wording. */
export class FleetError extends Error {
  readonly code: FleetErrorCode;

  constructor(code: FleetErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = 'FleetError';
    this.code = code;
  }
}
