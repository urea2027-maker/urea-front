import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { env } from '@/config/env';
import type { CompanyId } from '@/shared/company/companies';
import { distanceMeters } from '@/shared/lib/geo';
import { speedAlert } from '../lib/speedAlert';
import type { DriverService, TelemetryRecord, TelemetryService, TelemetrySample } from '../services';
import { ARRIVAL_RADIUS_METERS, SPEED_LIMIT_KMH } from '../trip';
import type { DriverTrip } from '../types';
import {
  DriverContext,
  type DriverContextValue,
  type DriverState,
  type LiveData,
} from './driverContext';

interface DriverProviderProps {
  service: DriverService;
  telemetry: TelemetryService;
  companyId: CompanyId;
  driverId: string;
  children: ReactNode;
}

/** Outcome of one load, tagged with what was requested; `trip` is null when it failed. */
interface LoadResult {
  service: DriverService;
  companyId: CompanyId;
  driverId: string;
  attempt: number;
  trip: DriverTrip | null;
}

/** Holds the trip of one driver, the live GPS data and the actions that change them. */
export function DriverProvider({
  service,
  telemetry,
  companyId,
  driverId,
  children,
}: DriverProviderProps) {
  const [result, setResult] = useState<LoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [sample, setSample] = useState<TelemetrySample | null>(null);
  const [gpsError, setGpsError] = useState(false);
  const [violations, setViolations] = useState(0);
  // Whether the last sample was above the limit: an excess is recorded when it starts, once.
  const overLimit = useRef(false);
  // The GPS asked for the arrival already; samples keep coming until the trip state catches up.
  const arriving = useRef(false);

  useEffect(() => {
    let cancelled = false;
    service.getTrip(companyId, driverId).then(
      (trip) => {
        if (!cancelled) setResult({ service, companyId, driverId, attempt, trip });
      },
      () => {
        if (!cancelled) setResult({ service, companyId, driverId, attempt, trip: null });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, companyId, driverId, attempt]);

  const state = useMemo<DriverState>(() => {
    // A result that belongs to an older request (other driver, service or retry) is "loading".
    const current =
      result?.service === service &&
      result.companyId === companyId &&
      result.driverId === driverId &&
      result.attempt === attempt;
    if (!current) return { status: 'loading' };
    return result.trip ? { status: 'ready', trip: result.trip } : { status: 'error' };
  }, [result, service, companyId, driverId, attempt]);

  const replaceTrip = useCallback((next: DriverTrip) => {
    setResult((current) => (current?.trip ? { ...current, trip: next } : current));
  }, []);

  const confirmArrival = useCallback<DriverContextValue['confirmArrival']>(
    async (source = 'driver') => {
      replaceTrip(await service.confirmArrival(companyId, driverId, source));
    },
    [service, companyId, driverId, replaceTrip],
  );

  const trip = state.status === 'ready' ? state.trip : null;
  const onRoute = trip?.status === 'on_route';
  const route = trip?.route;
  const destination = trip?.destination.point;

  // GPS tracking only runs while the trip is in progress.
  useEffect(() => {
    if (!onRoute || !route || !destination) return;
    const pending: TelemetryRecord[] = [];
    let sending = false;
    const saveTelemetry = env.authMode !== 'http' || env.telemetryMode === 'gps';
    const flushTelemetry = () => {
      if (!saveTelemetry || sending || pending.length === 0) return;
      sending = true;
      const batch = pending.splice(0, 100);
      void service.sendTelemetry(companyId, driverId, batch).catch((error: unknown) => {
        console.error('GPS telemetry could not be saved', error);
        const retry = [...batch, ...pending].slice(-100);
        pending.splice(0, pending.length, ...retry);
      }).finally(() => {
        sending = false;
      });
    };
    const flushInterval = env.telemetryMode === 'gps' ? setInterval(flushTelemetry, 15_000) : undefined;
    const stopWatching = telemetry.watch(
      route,
      (next) => {
        setSample(next);
        if (saveTelemetry) {
          pending.push({ ...next, at: new Date().toISOString() });
          if (pending.length >= 10) flushTelemetry();
        }
        // Reaching the destination is the same as confirming it by hand.
        if (
          saveTelemetry &&
          !arriving.current &&
          distanceMeters(next.position, destination) <= ARRIVAL_RADIUS_METERS
        ) {
          arriving.current = true;
          confirmArrival('gps').catch(() => {
            arriving.current = false; // try again with the next sample
          });
        }
        const over = next.speedKmh > SPEED_LIMIT_KMH;
        if (over && !overLimit.current) {
          speedAlert();
          setViolations((n) => n + 1);
          if (saveTelemetry) {
            service
              .recordSpeedViolation(companyId, driverId, {
                at: new Date().toISOString(),
                speedKmh: next.speedKmh,
                limitKmh: SPEED_LIMIT_KMH,
                position: next.position,
              })
              .catch((error: unknown) => console.error('Speed violation could not be saved', error));
          }
        }
        overLimit.current = over;
      },
      () => setGpsError(true),
    );
    return () => {
      stopWatching();
      if (flushInterval !== undefined) clearInterval(flushInterval);
      flushTelemetry();
    };
  }, [onRoute, route, destination, telemetry, service, companyId, driverId, confirmArrival]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const submitInspection = useCallback<DriverContextValue['submitInspection']>(
    async (submission) => {
      replaceTrip(await service.submitInspection(companyId, driverId, submission));
    },
    [service, companyId, driverId, replaceTrip],
  );

  const openServiceOrder = useCallback<DriverContextValue['openServiceOrder']>(
    async (input) => {
      const { trip: next, order } = await service.openServiceOrder(companyId, driverId, input);
      replaceTrip(next);
      overLimit.current = false;
      return order;
    },
    [service, companyId, driverId, replaceTrip],
  );

  const startTrip = useCallback<DriverContextValue['startTrip']>(async () => {
    replaceTrip(await service.startTrip(companyId, driverId));
    // A new trip starts with a clean speedometer.
    setSample(null);
    setGpsError(false);
    setViolations(0);
    overLimit.current = false;
    arriving.current = false;
  }, [service, companyId, driverId, replaceTrip]);

  const confirmUnload = useCallback<DriverContextValue['confirmUnload']>(async () => {
    replaceTrip(await service.confirmUnload(companyId, driverId));
  }, [service, companyId, driverId, replaceTrip]);

  const live = useMemo<LiveData | null>(
    () =>
      trip && {
        position: sample?.position ?? trip.position,
        speedKmh: onRoute ? (sample?.speedKmh ?? 0) : 0,
        gpsUnavailable: onRoute && gpsError,
        violations,
      },
    [trip, onRoute, sample, gpsError, violations],
  );

  const value = useMemo<DriverContextValue>(
    () => ({
      state,
      live,
      reload,
      submitInspection,
      openServiceOrder,
      startTrip,
      confirmArrival,
      confirmUnload,
    }),
    [
      state,
      live,
      reload,
      submitInspection,
      openServiceOrder,
      startTrip,
      confirmArrival,
      confirmUnload,
    ],
  );

  return <DriverContext.Provider value={value}>{children}</DriverContext.Provider>;
}
