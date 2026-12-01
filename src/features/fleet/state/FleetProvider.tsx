import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CompanyId } from '@/shared/company/companies';
import type { FleetService } from '../services';
import type { FleetSnapshot } from '../types';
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
    () => ({ state, reload, assignDestination, createServiceOrder, releaseServiceOrder }),
    [state, reload, assignDestination, createServiceOrder, releaseServiceOrder],
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}
