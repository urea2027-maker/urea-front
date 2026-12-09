import type { Driver, FleetSnapshot, FleetSummary, OperationalStatus, ServiceOrder } from './types';

/** An order is active until its unit is released. */
export const isOrderActive = (order: ServiceOrder): boolean => order.status !== 'released';

export function activeOrdersOf(driverId: string, orders: readonly ServiceOrder[]): ServiceOrder[] {
  return orders.filter((o) => o.driverId === driverId && isOrderActive(o));
}

/** Open order > temporary stop > actual trip status > legacy destination fallback. */
export function operationalStatus(
  driver: Driver,
  orders: readonly ServiceOrder[],
): OperationalStatus {
  if (activeOrdersOf(driver.id, orders).length > 0) return 'stopped_os';
  if (driver.stoppedTemporarily) return 'stopped_temp';
  switch (driver.tripStatus) {
    case 'idle':
      return driver.destination ? 'assigned' : 'unassigned';
    case 'on_route':
      return 'on_route';
    case 'arrived':
      return 'arrived';
    case 'completed':
      return 'unassigned';
  }
  if (driver.destination) return 'on_route';
  return 'unassigned';
}

/** Plates of the units that an active order keeps out of operation. */
function blockedPlates(fleet: FleetSnapshot) {
  const tractors = new Set<string>();
  const trailers = new Set<string>();
  for (const order of fleet.serviceOrders.filter(isOrderActive)) {
    const driver = fleet.drivers.find((d) => d.id === order.driverId);
    if (!driver) continue;
    if (order.unit !== 'trailer') tractors.add(driver.tractorPlate);
    if (order.unit !== 'tractor') trailers.add(driver.trailerPlate);
  }
  return { tractors, trailers };
}

export function summarize(fleet: FleetSnapshot): FleetSummary {
  const blocked = blockedPlates(fleet);
  const operational = (units: { plate: string }[], blockedSet: Set<string>) =>
    units.filter((u) => !blockedSet.has(u.plate)).length;

  return {
    tractors: {
      operational: operational(fleet.tractors, blocked.tractors),
      total: fleet.tractors.length,
    },
    trailers: {
      operational: operational(fleet.trailers, blocked.trailers),
      total: fleet.trailers.length,
    },
    activeServiceOrders: fleet.serviceOrders.filter(isOrderActive).length,
    inMaintenance: fleet.serviceOrders.filter(
      (o) => o.status === 'in_progress' || o.status === 'resolved',
    ).length,
    immobilized: fleet.serviceOrders.filter((o) => o.status === 'pending').length,
    driversOnRoute: fleet.drivers.filter(
      (d) => operationalStatus(d, fleet.serviceOrders) === 'on_route',
    ).length,
  };
}
