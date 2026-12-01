import type { ServiceOrder } from '@/features/fleet';
import { MOCK_TRIPS } from './services/mockDriverData';
import { allConforming, departureBlockers, orderDefaultsFor } from './trip';
import type { DriverTrip, InspectionAnswers } from './types';

const baseTrip = (): DriverTrip => structuredClone(MOCK_TRIPS['white-martins']!['driver-user']!);

const completed = (trip: DriverTrip): DriverTrip => {
  trip.inspection = { status: 'completed', completedAt: '2026-11-30T07:00:00-03:00' };
  return trip;
};

const order = (status: ServiceOrder['status']): ServiceOrder => ({
  id: 'OS-1',
  driverId: 'driver-user',
  unit: 'tractor',
  problem: 'mechanical',
  reportedAt: '2026-11-30T08:00:00-03:00',
  reportedBy: 'Driver Urea',
  status,
});

describe('departureBlockers', () => {
  it('blocks a unit whose inspection is pending', () => {
    expect(departureBlockers(baseTrip())).toEqual(['inspection_pending']);
  });

  it('clears a unit with the inspection completed and no open order', () => {
    expect(departureBlockers(completed(baseTrip()))).toEqual([]);
  });

  it.each(['pending', 'in_progress', 'resolved'] as const)(
    'blocks a completed inspection while an order is %s',
    (status) => {
      const trip = completed(baseTrip());
      trip.serviceOrders = [order(status)];
      expect(departureBlockers(trip)).toEqual(['open_service_order']);
    },
  );

  it('does not count an order whose unit was already released', () => {
    const trip = completed(baseTrip());
    trip.serviceOrders = [order('released')];
    expect(departureBlockers(trip)).toEqual([]);
  });

  it('reports both reasons when both apply', () => {
    const trip = baseTrip();
    trip.serviceOrders = [order('pending')];
    expect(departureBlockers(trip)).toEqual(['inspection_pending', 'open_service_order']);
  });
});

describe('orderDefaultsFor', () => {
  it('suggests nothing when no item has an observation', () => {
    expect(orderDefaultsFor({ exterior: 'conforming', tires: null })).toEqual({});
  });

  it('points at the tractor and a mechanical problem for a tractor item', () => {
    expect(orderDefaultsFor({ fluids: 'observation' })).toEqual({
      unit: 'tractor',
      problem: 'mechanical',
    });
  });

  it('points at the trailer for the trailer or cargo item', () => {
    expect(orderDefaultsFor({ trailerCargo: 'observation' })).toEqual({
      unit: 'trailer',
      problem: 'trailer',
    });
  });

  it('points at documentation for the documents item', () => {
    expect(orderDefaultsFor({ documents: 'observation' })).toEqual({
      unit: 'both',
      problem: 'documentation',
    });
  });

  it('merges several items into both units and the most serious problem', () => {
    expect(orderDefaultsFor({ fluids: 'observation', trailerCargo: 'observation' })).toEqual({
      unit: 'both',
      problem: 'mechanical',
    });
  });
});

describe('allConforming', () => {
  const answers = (overrides: Partial<InspectionAnswers> = {}): InspectionAnswers => ({
    exterior: 'conforming',
    tires: 'conforming',
    fluids: 'conforming',
    lights: 'conforming',
    brakes: 'conforming',
    trailerCargo: 'conforming',
    documents: 'conforming',
    ...overrides,
  });

  it('is true only when every item is conforming', () => {
    expect(allConforming(answers())).toBe(true);
    expect(allConforming(answers({ lights: 'observation' }))).toBe(false);
  });
});
