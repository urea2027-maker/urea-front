import { DriverError } from '../errors';
import type { InspectionSubmission, NewDriverServiceOrder } from '../types';
import { createMockDriverService } from './mockDriverService';

const service = () => createMockDriverService({ delayMs: 0 });

const conforming: InspectionSubmission = {
  answers: {
    exterior: 'conforming',
    tires: 'conforming',
    fluids: 'conforming',
    lights: 'conforming',
    brakes: 'conforming',
    trailerCargo: 'conforming',
    documents: 'conforming',
  },
  notes: '',
};

const report: NewDriverServiceOrder = {
  unit: 'tractor',
  problem: 'mechanical',
  description: '  Oil leak under the cab  ',
  reportedBy: 'Driver Urea',
};

const ME = ['white-martins', 'driver-user'] as const;

describe('mock driver service', () => {
  it('returns the trip of the driver: blocked until the inspection is done', async () => {
    const trip = await service().getTrip(...ME);
    expect(trip.vehicle.tractorPlate).toBe('WMA-8422');
    expect(trip.inspection.status).toBe('pending');
    expect(trip.status).toBe('idle');
    expect(trip.serviceOrders).toEqual([]);
  });

  it('fails for a driver without a trip', async () => {
    const result = service().getTrip('white-martins', 'nobody');
    await expect(result).rejects.toBeInstanceOf(DriverError);
    await expect(result).rejects.toMatchObject({ code: 'not_found' });
  });

  it('does not share changes between instances or with the caller', async () => {
    const a = service();
    await a.submitInspection(...ME, conforming);
    expect((await service().getTrip(...ME)).inspection.status).toBe('pending');

    const copy = await a.getTrip(...ME);
    copy.serviceOrders.push({} as never);
    expect((await a.getTrip(...ME)).serviceOrders).toEqual([]);
  });

  it('completes the inspection only when every item is conforming', async () => {
    const s = service();
    const withObservation = {
      ...conforming,
      answers: { ...conforming.answers, brakes: 'observation' as const },
    };
    await expect(s.submitInspection(...ME, withObservation)).rejects.toMatchObject({
      code: 'invalid',
    });
    expect((await s.getTrip(...ME)).inspection.status).toBe('pending');

    const trip = await s.submitInspection(...ME, conforming);
    expect(trip.inspection.status).toBe('completed');
    expect(Date.now() - new Date(trip.inspection.completedAt!).getTime()).toBeLessThan(5000);
  });

  it('refuses to start while the inspection is pending', async () => {
    await expect(service().startTrip(...ME)).rejects.toMatchObject({ code: 'blocked' });
  });

  it('starts the trip once the inspection is done and records the departure', async () => {
    const s = service();
    await s.submitInspection(...ME, conforming);
    const trip = await s.startTrip(...ME);
    expect(trip.status).toBe('on_route');
    expect(Date.now() - new Date(trip.departedAt!).getTime()).toBeLessThan(5000);
  });

  it('opens a Pending order for the driver, with the next number', async () => {
    const s = service();
    const { order, trip } = await s.openServiceOrder(...ME, report);
    expect(order).toMatchObject({
      id: 'OS-4922',
      driverId: 'driver-user',
      status: 'pending',
      unit: 'tractor',
      problem: 'mechanical',
      description: 'Oil leak under the cab',
      reportedBy: 'Driver Urea',
    });
    expect(trip.serviceOrders).toContainEqual(order);
    expect((await s.openServiceOrder(...ME, report)).order.id).toBe('OS-4923');
  });

  it('refuses to start while an order is open, even with the inspection done', async () => {
    const s = service();
    await s.submitInspection(...ME, conforming);
    await s.openServiceOrder(...ME, report);
    await expect(s.startTrip(...ME)).rejects.toMatchObject({ code: 'blocked' });
  });

  it('stops a trip in progress when an order is opened', async () => {
    const s = service();
    await s.submitInspection(...ME, conforming);
    await s.startTrip(...ME);
    const { trip } = await s.openServiceOrder(...ME, report);
    expect(trip.status).toBe('idle');
    expect(trip.departedAt).toBeNull();
  });

  async function onRoute() {
    const s = service();
    await s.submitInspection(...ME, conforming);
    await s.startTrip(...ME);
    return s;
  }

  it('registers the arrival of a trip in progress with its source, and stops there', async () => {
    const s = await onRoute();
    const trip = await s.confirmArrival(...ME, 'driver');
    expect(trip.status).toBe('arrived');
    expect(trip.arrival).toMatchObject({ source: 'driver' });
    expect(Date.now() - new Date(trip.arrival!.at).getTime()).toBeLessThan(5000);
  });

  it('keeps the first arrival when it is registered twice (driver and GPS)', async () => {
    const s = await onRoute();
    const first = await s.confirmArrival(...ME, 'gps');
    const second = await s.confirmArrival(...ME, 'driver');
    expect(second.arrival).toEqual(first.arrival);
    expect(second.arrival?.source).toBe('gps');
  });

  it('refuses the arrival when the trip is not in progress', async () => {
    await expect(service().confirmArrival(...ME, 'driver')).rejects.toMatchObject({
      code: 'invalid',
    });
  });

  it('refuses the unloading until the destination is confirmed', async () => {
    const s = await onRoute();
    await expect(s.confirmUnload(...ME)).rejects.toMatchObject({ code: 'invalid' });
    await expect(service().confirmUnload(...ME)).rejects.toMatchObject({ code: 'invalid' });
  });

  it('completes the trip when the unloading is confirmed, and does not start another', async () => {
    const s = await onRoute();
    await s.confirmArrival(...ME, 'driver');
    const trip = await s.confirmUnload(...ME);
    expect(trip.status).toBe('completed');
    expect(Date.now() - new Date(trip.unloadedAt!).getTime()).toBeLessThan(5000);
    expect((await s.confirmUnload(...ME)).unloadedAt).toBe(trip.unloadedAt);
    await expect(s.startTrip(...ME)).rejects.toMatchObject({ code: 'invalid' });
  });

  it('keeps the arrival when an order is opened afterwards', async () => {
    const s = await onRoute();
    await s.confirmArrival(...ME, 'driver');
    const { trip } = await s.openServiceOrder(...ME, report);
    expect(trip.status).toBe('arrived');
    expect(trip.arrival).not.toBeNull();
  });

  it('records speed violations', async () => {
    const s = service();
    const violation = {
      at: '2026-11-30T09:00:00-03:00',
      speedKmh: 84,
      limitKmh: 80,
      position: { lat: -23, lng: -46.9 },
    };
    await s.recordSpeedViolation(...ME, violation);
    expect(s.violations).toEqual([violation]);
    await expect(s.recordSpeedViolation('white-martins', 'nobody', violation)).rejects.toThrow();
  });
});
