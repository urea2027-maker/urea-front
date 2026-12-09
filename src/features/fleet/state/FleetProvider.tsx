import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CompanyId } from '@/shared/company/companies';
import type { FleetService } from '../services';
import type { Driver, FleetSnapshot } from '../types';
import { FleetContext, type FleetContextValue, type FleetState } from './fleetContext';

interface FleetProviderProps {
  service: FleetService;
  companyId: CompanyId;
  children: ReactNode;
}

/** Outcome of one load, tagged with what was requested; `fleet` is null when it failed. */
interface LoadResult {
  service: FleetService;
  companyId: CompanyId;
  attempt: number;
  fleet: FleetSnapshot | null;
}

/** Holds the fleet of one company. Changing `companyId` discards the previous company data. */
export function FleetProvider({ service, companyId, children }: FleetProviderProps) {
  const [result, setResult] = useState<LoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    service.getFleet(companyId).then(
      (fleet) => {
        if (!cancelled) setResult({ service, companyId, attempt, fleet });
      },
      () => {
        if (!cancelled) setResult({ service, companyId, attempt, fleet: null });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, companyId, attempt]);

  const state = useMemo<FleetState>(() => {
    // A result that belongs to an older request (other company, service or retry) is "loading".
    const current =
      result?.service === service && result.companyId === companyId && result.attempt === attempt;
    if (!current) return { status: 'loading' };
    return result.fleet ? { status: 'ready', fleet: result.fleet } : { status: 'error' };
  }, [result, service, companyId, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const assignDestination = useCallback<FleetContextValue['assignDestination']>(
    async (driverId, destination) => {
      const updated = await service.assignDestination(companyId, driverId, destination);
      setResult((current) =>
        current?.fleet
          ? {
              ...current,
              fleet: {
                ...current.fleet,
                drivers: current.fleet.drivers.map((d) => (d.id === updated.id ? updated : d)),
              },
            }
          : current,
      );
      return updated;
    },
    [service, companyId],
  );

  const applyDispatchAssignment = useCallback<FleetContextValue['applyDispatchAssignment']>(
    (assignment) => {
      service.applyDispatchAssignment?.(companyId, assignment);
      setResult((current) => {
        if (!current?.fleet || current.service !== service || current.companyId !== companyId) return current;
        const existing = current.fleet.drivers.find((driver) => driver.id === assignment.driverId);
        const driver: Driver = {
          id: assignment.driverId,
          name: assignment.driverName,
          phone: existing?.phone ?? '',
          tractorPlate: assignment.tractorPlate,
          trailerPlate: assignment.trailerPlate,
          destination: assignment.destination,
          tripStatus: 'idle',
          preoperational: 'pending',
          stoppedTemporarily: false,
          position: assignment.position,
        };
        const tractors = current.fleet.tractors.some((vehicle) => vehicle.plate === assignment.tractorPlate)
          ? current.fleet.tractors
          : [...current.fleet.tractors, { plate: assignment.tractorPlate }];
        const trailers = current.fleet.trailers.some((vehicle) => vehicle.plate === assignment.trailerPlate)
          ? current.fleet.trailers
          : [...current.fleet.trailers, { plate: assignment.trailerPlate }];
        return {
          ...current,
          fleet: {
            ...current.fleet,
            tractors,
            trailers,
            drivers: existing
              ? current.fleet.drivers.map((item) => item.id === driver.id ? driver : item)
              : [...current.fleet.drivers, driver],
          },
        };
      });
    },
    [service, companyId],
  );

  const createServiceOrder = useCallback<FleetContextValue['createServiceOrder']>(
    async (input) => {
      const order = await service.createServiceOrder(companyId, input);
      setResult((current) =>
        current?.fleet
          ? {
              ...current,
              fleet: { ...current.fleet, serviceOrders: [...current.fleet.serviceOrders, order] },
            }
          : current,
      );
      return order;
    },
    [service, companyId],
  );

  const releaseServiceOrder = useCallback<FleetContextValue['releaseServiceOrder']>(
    async (orderId, input) => {
      const released = await service.releaseServiceOrder(companyId, orderId, input);
      setResult((current) =>
        current?.fleet
          ? {
              ...current,
              fleet: {
                ...current.fleet,
                serviceOrders: current.fleet.serviceOrders.map((o) =>
                  o.id === released.id ? released : o,
                ),
              },
            }
          : current,
      );
      return released;
    },
    [service, companyId],
  );

  const value = useMemo<FleetContextValue>(
    () => ({ state, reload, assignDestination, applyDispatchAssignment, createServiceOrder, releaseServiceOrder }),
    [state, reload, assignDestination, applyDispatchAssignment, createServiceOrder, releaseServiceOrder],
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}
