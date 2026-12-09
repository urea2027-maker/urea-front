import type { CompanyId } from '@/shared/company/companies';
import { FleetError } from '../errors';
import { activeOrdersOf, isOrderActive } from '../status';
import type { FleetAssignmentUpdate, FleetSnapshot, ReleaseNotification, ServiceOrder } from '../types';
import type { FleetService } from './fleetService';
import { EMPTY_FLEET, MOCK_FLEET } from './mockFleetData';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** In-memory adapter selected in mock mode. Resets on reload. */
export function createMockFleetService({
  delayMs = 400,
  data = MOCK_FLEET,
}: { delayMs?: number; data?: Partial<Record<CompanyId, FleetSnapshot>> } = {}): FleetService & {
  notifications: readonly ReleaseNotification[];
} {
  // Each company gets its own copy, so changes never leak between companies or instances.
  const fleets = new Map<CompanyId, FleetSnapshot>();
  const fleetOf = (companyId: CompanyId): FleetSnapshot => {
    let fleet = fleets.get(companyId);
    if (!fleet) {
      fleet = structuredClone(data[companyId] ?? EMPTY_FLEET);
      fleets.set(companyId, fleet);
    }
    return fleet;
  };

  const notifications: ReleaseNotification[] = [];

  return {
    notifications,

    async getFleet(companyId) {
      await wait(delayMs);
      return structuredClone(fleetOf(companyId));
    },

    applyDispatchAssignment(companyId, assignment: FleetAssignmentUpdate) {
      const fleet = fleetOf(companyId);
      const existing = fleet.drivers.find((driver) => driver.id === assignment.driverId);
      const driver = {
        id: assignment.driverId,
        name: assignment.driverName,
        phone: existing?.phone ?? '',
        tractorPlate: assignment.tractorPlate,
        trailerPlate: assignment.trailerPlate,
        destination: assignment.destination,
        tripStatus: 'idle' as const,
        preoperational: 'pending' as const,
        stoppedTemporarily: false,
        position: assignment.position,
      };
      const tractors = fleet.tractors.some((unit) => unit.plate === assignment.tractorPlate)
        ? fleet.tractors
        : [...fleet.tractors, { plate: assignment.tractorPlate }];
      const trailers = fleet.trailers.some((unit) => unit.plate === assignment.trailerPlate)
        ? fleet.trailers
        : [...fleet.trailers, { plate: assignment.trailerPlate }];
      fleet.tractors = tractors;
      fleet.trailers = trailers;
      fleet.drivers = existing
        ? fleet.drivers.map((item) => item.id === driver.id ? driver : item)
        : [...fleet.drivers, driver];
    },

    async assignDestination(companyId, driverId, destination) {
      await wait(delayMs);
      const fleet = fleetOf(companyId);
      const driver = fleet.drivers.find((d) => d.id === driverId);
      if (!driver) throw new FleetError('not_found');
      if (activeOrdersOf(driver.id, fleet.serviceOrders).length > 0) {
        throw new FleetError('blocked');
      }
      driver.destination = destination.trim();
      return structuredClone(driver);
    },

    async createServiceOrder(companyId, input) {
      await wait(delayMs);
      const fleet = fleetOf(companyId);
      if (!fleet.drivers.some((d) => d.id === input.driverId)) throw new FleetError('not_found');

      const lastNumber = Math.max(0, ...fleet.serviceOrders.map((o) => Number(o.id.slice(3)) || 0));
      const order: ServiceOrder = {
        ...input,
        id: `OS-${lastNumber + 1}`,
        reportedAt: new Date().toISOString(),
        status: 'pending',
      };
      fleet.serviceOrders.push(order);
      return structuredClone(order);
    },

    async releaseServiceOrder(companyId, orderId, { notes, photo }) {
      await wait(delayMs);
      const order = fleetOf(companyId).serviceOrders.find((o) => o.id === orderId);
      if (!order) throw new FleetError('not_found');
      if (!isOrderActive(order)) throw new FleetError('invalid');

      const releasedAt = new Date().toISOString();
      order.status = 'released';
      order.releasedAt = releasedAt;
      order.closingNotes = notes.trim();
      if (photo) order.closingPhoto = photo;
      // The real backend tells the driver and the administrator; the mock only records it.
      notifications.push({ orderId, driverId: order.driverId, at: releasedAt });
      return structuredClone(order);
    },
  };
}
