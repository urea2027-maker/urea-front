import { env } from '@/config/env';
import type { DriverService } from './driverService';
import { createGeolocationTelemetry } from './geolocationTelemetry';
import { createHttpDriverService } from './httpDriverService';
import { createMockDriverService } from './mockDriverService';
import { createMockTelemetry } from './mockTelemetry';
import type { TelemetryService } from './telemetryService';

export type { DriverService } from './driverService';
export type { TelemetryRecord, TelemetrySample, TelemetryService } from './telemetryService';

export function createDriverService(token?: string): DriverService {
  if (env.authMode === 'http') {
    if (!env.apiUrl) throw new Error('VITE_API_URL is required when VITE_AUTH_MODE=http');
    if (!token) throw new Error('An authenticated session is required for the driver API');
    return createHttpDriverService(env.apiUrl, token);
  }
  return createMockDriverService();
}

/** Simulator by default; `VITE_TELEMETRY_MODE=gps` reads the real device position. */
export function createTelemetryService(): TelemetryService {
  return env.telemetryMode === 'gps' ? createGeolocationTelemetry() : createMockTelemetry();
}
