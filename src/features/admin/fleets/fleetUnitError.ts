export const FLEET_UNIT_ERROR_KINDS = [
  'network',
  'not_found',
  'blocked',
  'invalid',
  'forbidden',
  'unknown',
] as const;

export type FleetUnitErrorKind = (typeof FLEET_UNIT_ERROR_KINDS)[number];

export class FleetUnitError extends Error {
  constructor(
    readonly kind: FleetUnitErrorKind,
    options?: ErrorOptions,
  ) {
    super(`Fleet unit operation failed: ${kind}`, options);
    this.name = 'FleetUnitError';
  }
}
