export { DriverError, type DriverErrorCode } from './errors';
export { DriverRoutes } from './pages/DriverRoutes';
export { setMockDriverTrip } from './services/mockDriverData';
export { createDriverService, createTelemetryService } from './services';
export type { DriverService, TelemetryService, TelemetrySample } from './services';
export { SPEED_LIMIT_KMH, departureBlockers } from './trip';
export type { DriverTrip, SpeedViolation } from './types';
