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
    expect(fleet).toEqual({ tractors: [], trailers: [], drivers: [], serviceOrders: [], maintenanceContacts: [] });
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

  it('releases an open order with the work description, the photo and the release time', async () => {
    const s = service();
    const released = await s.releaseServiceOrder('white-martins', 'OS-4921', {
      notes: '  Cambio de turbo  ',
      photo: 'data:image/png;base64,AAAA',
    });

    expect(released).toMatchObject({
      id: 'OS-4921',
      status: 'released',
      closingNotes: 'Cambio de turbo',
      closingPhoto: 'data:image/png;base64,AAAA',
    });
    expect(Date.now() - new Date(released.releasedAt!).getTime()).toBeLessThan(5000);
    const stored = (await s.getFleet('white-martins')).serviceOrders.find(
      (o) => o.id === 'OS-4921',
    );
    expect(stored).toEqual(released);
  });

  it('releases without a photo and keeps the opening photo untouched', async () => {
    const s = service();
    const released = await s.releaseServiceOrder('white-martins', 'OS-4917', { notes: 'Listo' });

    expect(released.closingPhoto).toBeUndefined();
    expect(released.openingPhoto).toMatch(/^data:image\/svg\+xml/);
  });

  it('tells the driver and the administrator once, and unblocks the unit', async () => {
    const s = service();
    await s.releaseServiceOrder('white-martins', 'OS-4921', { notes: 'Listo' });

    expect(s.notifications).toEqual([
      { orderId: 'OS-4921', driverId: 'drv-03', at: expect.any(String) },
    ]);
    // The unit is free again, so the admin can schedule a destination.
    await expect(s.assignDestination('white-martins', 'drv-03', 'Santos')).resolves.toMatchObject({
      destination: 'Santos',
    });
  });

  it('refuses to release an order twice or one that does not exist', async () => {
    const s = service();
    await expect(
      s.releaseServiceOrder('white-martins', 'OS-4880', { notes: 'Otra vez' }),
    ).rejects.toMatchObject({ code: 'invalid' });
    await expect(
      s.releaseServiceOrder('white-martins', 'OS-0000', { notes: 'x' }),
    ).rejects.toMatchObject({ code: 'not_found' });
    expect(s.notifications).toHaveLength(0);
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
