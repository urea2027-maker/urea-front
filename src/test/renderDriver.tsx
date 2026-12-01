import { act } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { MOCK_USERS } from '@/features/auth/services/mockAuthService';
import { sessionStore } from '@/features/auth/state/sessionStore';
import { DriverRoutes } from '@/features/driver';
import type { DriverService, TelemetrySample, TelemetryService } from '@/features/driver';
import { createMockDriverService } from '@/features/driver/services/mockDriverService';
import { renderWithProviders } from './renderWithProviders';

/** A GPS source the test drives by hand: nothing arrives until `emit` is called. */
export function createFakeTelemetry() {
  let onSample: ((sample: TelemetrySample) => void) | null = null;
  let onError: (() => void) | null = null;
  const fake = {
    watching: false,
    service: {
      watch(_route, sample, error) {
        onSample = sample;
        onError = error;
        fake.watching = true;
        return () => {
          fake.watching = false;
          onSample = null;
        };
      },
    } satisfies TelemetryService,
    emit(speedKmh: number, position = { lat: -23, lng: -46.9 }) {
      act(() => onSample?.({ position, speedKmh }));
    },
    fail() {
      act(() => onError?.());
    },
  };
  return fake;
}

/** Renders the driver module as the signed-in driver, with a fast mock service unless told otherwise. */
export function renderDriver({
  service = createMockDriverService({ delayMs: 0 }),
  telemetry = createFakeTelemetry().service,
  route = '/driver',
}: { service?: DriverService; telemetry?: TelemetryService; route?: string } = {}) {
  sessionStore.save({ token: 't', user: MOCK_USERS.driver }, false);
  return renderWithProviders(
    <Routes>
      <Route path="/driver/*" element={<DriverRoutes service={service} telemetry={telemetry} />} />
    </Routes>,
    { route },
  );
}
