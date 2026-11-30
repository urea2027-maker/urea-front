import type { CompanyId } from '@/shared/company/companies';
import { FleetError } from '../errors';
import { activeOrdersOf } from '../status';
import type { FleetSnapshot, ServiceOrder } from '../types';
import type { FleetService } from './fleetService';
import { EMPTY_FLEET, MOCK_FLEET } from './mockFleetData';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** In-memory adapter used until urea-back exposes the fleet endpoints. Resets on reload. */
export function createMockFleetService({
  delayMs = 400,
  data = MOCK_FLEET,
}: { delayMs?: number; data?: Partial<Record<CompanyId, FleetSnapshot>> } = {}): FleetService {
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

  return {
    async getFleet(companyId) {
      await wait(delayMs);
      return structuredClone(fleetOf(companyId));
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
  };
}
