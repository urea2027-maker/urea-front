import { MOCK_FLEET } from './services/mockFleetData';
import { activeOrdersOf, isOrderActive, operationalStatus, summarize } from './status';
import type { Driver, ServiceOrder } from './types';

const driver: Driver = {
  id: 'd1',
  name: 'Ana',
  phone: '5511900000000',
  tractorPlate: 'AAA-0001',
  trailerPlate: 'BBB-0001',
  destination: 'Santos',
  preoperational: 'completed',
  stoppedTemporarily: false,
  position: { lat: 0, lng: 0 },
};

const order = (status: ServiceOrder['status'], driverId = 'd1'): ServiceOrder => ({
  id: `OS-${status}`,
  driverId,
  unit: 'tractor',
  problem: 'mechanical',
  reportedAt: '2026-11-30T08:00:00-03:00',
  reportedBy: 'Ana',
  status,
});

describe('operationalStatus', () => {
  it('is on route with a destination, no open order and no stop', () => {
    expect(operationalStatus(driver, [])).toBe('on_route');
  });

  it('is unassigned without a destination', () => {
    expect(operationalStatus({ ...driver, destination: null }, [])).toBe('unassigned');
  });

  it('distinguishes an assigned trip from an actual departure', () => {
    expect(operationalStatus({ ...driver, tripStatus: 'idle' }, [])).toBe('assigned');
    expect(operationalStatus({ ...driver, tripStatus: 'on_route' }, [])).toBe('on_route');
    expect(operationalStatus({ ...driver, tripStatus: 'arrived' }, [])).toBe('arrived');
    expect(operationalStatus({ ...driver, tripStatus: 'completed' }, [])).toBe('unassigned');
  });

  it('is temporarily stopped when stopped without an open order', () => {
    expect(operationalStatus({ ...driver, stoppedTemporarily: true }, [])).toBe('stopped_temp');
  });

  it.each(['pending', 'in_progress', 'resolved'] as const)(
    'is stopped with an order in %s, even if also stopped temporarily',
    (status) => {
      expect(operationalStatus({ ...driver, stoppedTemporarily: true }, [order(status)])).toBe(
        'stopped_os',
      );
    },
  );

  it('goes back to on route once the unit is released', () => {
    expect(operationalStatus(driver, [order('released')])).toBe('on_route');
  });

  it('ignores the orders of other drivers', () => {
    expect(operationalStatus(driver, [order('pending', 'other')])).toBe('on_route');
  });
});

describe('active orders', () => {
  it('stay active until the unit is released', () => {
    expect(isOrderActive(order('resolved'))).toBe(true);
    expect(isOrderActive(order('released'))).toBe(false);
  });

  it('are filtered per driver', () => {
    const orders = [order('pending'), order('released'), order('pending', 'other')];
    expect(activeOrdersOf('d1', orders)).toHaveLength(1);
  });
});

describe('summarize', () => {
  it('counts units, active orders and drivers on route for the White Martins seed', () => {
    const fleet = MOCK_FLEET['white-martins']!;
    expect(summarize(fleet)).toEqual({
      tractors: { operational: 9, total: 10 },
      trailers: { operational: 10, total: 11 },
      activeServiceOrders: 2,
      inMaintenance: 1,
      immobilized: 1,
      driversOnRoute: 4,
    });

  });

  it('does not count a dispatch awaiting inspection as a driver on route', () => {
    const fleet = structuredClone(MOCK_FLEET['white-martins']!);
    fleet.drivers = [{ ...fleet.drivers[0]!, destination: 'Plant', tripStatus: 'idle' }];
    expect(summarize(fleet).driversOnRoute).toBe(0);
  });
});

describe('operational units', () => {
  const fleet = (unit: ServiceOrder['unit'], status: ServiceOrder['status'] = 'pending') => ({
    tractors: [{ plate: driver.tractorPlate }, { plate: 'AAA-0002' }],
    trailers: [{ plate: driver.trailerPlate }, { plate: 'BBB-0002' }],
    drivers: [driver],
    serviceOrders: [{ ...order(status), unit }],
    maintenanceContacts: [],
  });

  it.each([
    ['tractor', 1, 2],
    ['trailer', 2, 1],
    ['both', 1, 1],
  ] as const)('an order on the %s leaves %i tractors and %i trailers operational', (unit, t, r) => {
    const summary = summarize(fleet(unit));
    expect(summary.tractors).toEqual({ operational: t, total: 2 });
    expect(summary.trailers).toEqual({ operational: r, total: 2 });
  });

  it('gives the units back once the order is released', () => {
    const summary = summarize(fleet('both', 'released'));
    expect(summary.tractors.operational).toBe(2);
    expect(summary.trailers.operational).toBe(2);
  });
});
