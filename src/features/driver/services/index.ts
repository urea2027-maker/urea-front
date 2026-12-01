import { env } from '@/config/env';
import type { DriverService } from './driverService';
import { createGeolocationTelemetry } from './geolocationTelemetry';
import { createMockDriverService } from './mockDriverService';
import { createMockTelemetry } from './mockTelemetry';
import type { TelemetryService } from './telemetryService';

export type { DriverService } from './driverService';
export type { TelemetrySample, TelemetryService } from './telemetryService';

/** Mock only for now; an HTTP adapter for urea-back is added here when its endpoints exist. */
export function createDriverService(): DriverService {
  return createMockDriverService();
}

/** Simulator by default; `VITE_TELEMETRY_MODE=gps` reads the real device position. */
export function createTelemetryService(): TelemetryService {
  return env.telemetryMode === 'gps' ? createGeolocationTelemetry() : createMockTelemetry();
}
