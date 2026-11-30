import { FleetError } from '../errors';
import { createMockFleetService } from './mockFleetService';

const service = () => createMockFleetService({ delayMs: 0 });

describe('mock fleet service', () => {
  it('returns the fleet of White Martins', async () => {
    const fleet = await service().getFleet('white-martins');
    expect(fleet.drivers).toHaveLength(8);
    expect(fleet.serviceOrders.length).toBeGreaterThan(0);
  });

  it('returns an empty fleet for a company without data', async () => {
    const fleet = await createMockFleetService({ delayMs: 0, data: {} }).getFleet('white-martins');
    expect(fleet).toEqual({ tractors: [], trailers: [], drivers: [], serviceOrders: [] });
  });

  it('assigns a trimmed destination without creating a Service Order', async () => {
    const s = service();
    const before = await s.getFleet('white-martins');

    const updated = await s.assignDestination('white-martins', 'drv-08', '  Campinas  ');
    const after = await s.getFleet('white-martins');

    expect(updated.destination).toBe('Campinas');
    expect(after.drivers.find((d) => d.id === 'drv-08')?.destination).toBe('Campinas');
    expect(after.serviceOrders).toEqual(before.serviceOrders);
  });

  it('refuses a destination for a driver with an open Service Order', async () => {
    await expect(
      service().assignDestination('white-martins', 'drv-03', 'Santos'),
    ).rejects.toMatchObject({
      code: 'blocked',
    });
  });

  it('fails for an unknown driver', async () => {
    const result = service().assignDestination('white-martins', 'nope', 'Santos');
    await expect(result).rejects.toBeInstanceOf(FleetError);
    await expect(result).rejects.toMatchObject({ code: 'not_found' });
  });

  it('does not share changes between instances or with the caller', async () => {
    const a = service();
    await a.assignDestination('white-martins', 'drv-08', 'Campinas');

    const fresh = await service().getFleet('white-martins');
    expect(fresh.drivers.find((d) => d.id === 'drv-08')?.destination).toBeNull();

    const copy = await a.getFleet('white-martins');
    copy.drivers.length = 0;
    expect((await a.getFleet('white-martins')).drivers).toHaveLength(8);
  });

  it('creates a Pending order reported now, with the next number, for the given driver', async () => {
    const s = service();
    const input = {
      driverId: 'drv-01',
      unit: 'both',
      problem: 'documentation',
      reportedBy: 'Admin',
    } as const;
    const order = await s.createServiceOrder('white-martins', input);

    expect(order).toMatchObject({
      id: 'OS-4922',
      status: 'pending',
      unit: 'both',
      reportedBy: 'Admin',
    });
    expect(Date.now() - new Date(order.reportedAt).getTime()).toBeLessThan(5000);
    expect((await s.getFleet('white-martins')).serviceOrders).toContainEqual(order);
    expect((await s.createServiceOrder('white-martins', input)).id).toBe('OS-4923');
  });

  it('refuses an order for an unknown driver', async () => {
    await expect(
      service().createServiceOrder('white-martins', {
        driverId: 'nope',
        unit: 'tractor',
        problem: 'other',
        reportedBy: 'Admin',
      }),
    ).rejects.toMatchObject({ code: 'not_found' });
  });
});
