import type { ServiceOrder } from '@/features/fleet';
import type { CompanyId } from '@/shared/company/companies';
import { DriverError } from '../errors';
import { allConforming, departureBlockers } from '../trip';
import type { DriverTrip, SpeedViolation } from '../types';
import type { DriverService } from './driverService';
import type { TelemetryRecord } from './telemetryService';
import { LAST_ORDER_NUMBER, MOCK_TRIPS } from './mockDriverData';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** In-memory adapter selected in mock mode. Resets on reload. */
export function createMockDriverService({
  delayMs = 400,
  data = MOCK_TRIPS,
}: {
  delayMs?: number;
  data?: Partial<Record<CompanyId, Record<string, DriverTrip>>>;
} = {}): DriverService & { violations: readonly SpeedViolation[] } {
  // Each service gets its own copy, so changes never leak between instances or companies.
  const trips = new Map<string, DriverTrip>();
  const violations: SpeedViolation[] = [];

  const tripOf = (companyId: CompanyId, driverId: string): DriverTrip => {
    const key = `${companyId}/${driverId}`;
    let trip = trips.get(key);
    if (!trip) {
      const seed = data[companyId]?.[driverId];
      if (!seed) throw new DriverError('not_found');
      trip = structuredClone(seed);
      trips.set(key, trip);
    }
    return trip;
  };

  return {
    violations,

    async getTrip(companyId, driverId) {
      await wait(delayMs);
      return structuredClone(tripOf(companyId, driverId));
    },

    async submitInspection(companyId, driverId, { answers }) {
      await wait(delayMs);
      const trip = tripOf(companyId, driverId);
      if (!allConforming(answers)) throw new DriverError('invalid');
      trip.inspection = { status: 'completed', completedAt: new Date().toISOString() };
      return structuredClone(trip);
    },

    async openServiceOrder(companyId, driverId, input) {
      await wait(delayMs);
      const trip = tripOf(companyId, driverId);
      const lastNumber = Math.max(
        LAST_ORDER_NUMBER,
        ...trip.serviceOrders.map((o) => Number(o.id.slice(3)) || 0),
      );
      const order: ServiceOrder = {
        id: `OS-${lastNumber + 1}`,
        driverId,
        unit: input.unit,
        problem: input.problem,
        description: input.description.trim(),
        ...(input.openingPhoto && { openingPhoto: input.openingPhoto }),
        reportedAt: new Date().toISOString(),
        reportedBy: input.reportedBy,
        status: 'pending',
      };
      trip.serviceOrders.push(order);
      // A blocked unit cannot keep moving. After the arrival there is no trip left to stop.
      if (trip.status === 'on_route') {
        trip.status = 'idle';
        trip.departedAt = null;
      }
      return { trip: structuredClone(trip), order: structuredClone(order) };
    },

    async startTrip(companyId, driverId) {
      await wait(delayMs);
      const trip = tripOf(companyId, driverId);
      if (trip.status === 'on_route') return structuredClone(trip);
      if (trip.status !== 'idle') throw new DriverError('invalid');
      if (departureBlockers(trip).length > 0) throw new DriverError('blocked');
      trip.status = 'on_route';
      trip.departedAt = new Date().toISOString();
      return structuredClone(trip);
    },

    async confirmArrival(companyId, driverId, source) {
      await wait(delayMs);
      const trip = tripOf(companyId, driverId);
      if (trip.status === 'arrived') return structuredClone(trip);
      if (trip.status !== 'on_route') throw new DriverError('invalid');
      trip.status = 'arrived';
      trip.arrival = { at: new Date().toISOString(), source };
      return structuredClone(trip);
    },

    async confirmUnload(companyId, driverId) {
      await wait(delayMs);
      const trip = tripOf(companyId, driverId);
      if (trip.status === 'completed') return structuredClone(trip);
      if (trip.status !== 'arrived') throw new DriverError('invalid');
      trip.status = 'completed';
      trip.unloadedAt = new Date().toISOString();
      return structuredClone(trip);
    },

    async recordSpeedViolation(companyId, driverId, violation) {
      await wait(delayMs);
      tripOf(companyId, driverId); // same access rules as everything else
      violations.push(violation);
    },

    async sendTelemetry(companyId, driverId, samples: TelemetryRecord[]) {
      await wait(delayMs);
      const trip = tripOf(companyId, driverId);
      const newest = samples.at(-1);
      if (newest) trip.position = newest.position;
    },
  };
}
