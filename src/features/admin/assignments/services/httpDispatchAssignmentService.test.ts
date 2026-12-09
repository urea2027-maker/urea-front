import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpDispatchAssignmentService } from './httpDispatchAssignmentService';

afterEach(() => vi.unstubAllGlobals());

const unit = { id: 'unit-1', tractorPlate: 'T-1', trailerPlate: 'R-1', model: 'Volvo', assignedDriverId: 'driver-1' };
const location = { name: 'Base', address: 'Road 1', point: { lat: -22.9, lng: -47.0 } };
const assignment = {
  driverId: 'driver-1', driverName: 'Driver One', fleetUnit: unit,
  dispatch: {
    number: 'HD-20261209-AB12CD', origin: 'Base, Road 1', destination: 'Plant, Road 2', product: 'Oxygen',
    issuedAt: '2026-12-09T12:00:00Z', signature: { signedBy: 'Admin', signedAt: '2026-12-09T12:00:00Z', code: 'WM-AB12CD' },
  },
  origin: location,
  destination: { name: 'Plant', address: 'Road 2', point: { lat: -23.5, lng: -46.6 } },
  route: [location.point, { lat: -23.5, lng: -46.6 }],
  status: 'idle',
};

describe('createHttpDispatchAssignmentService', () => {
  it('reads the overview and posts a complete assignment with the session token', async () => {
    const overview = { drivers: [{ id: 'driver-1', name: 'Driver One', email: 'driver@example.com', available: true }], fleetUnits: [unit], assignments: [] };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(overview), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(assignment), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const service = createHttpDispatchAssignmentService('https://api.example', 'token');

    await expect(service.getOverview()).resolves.toEqual(overview);
    await expect(service.create({
      driverId: 'driver-1', fleetUnitId: 'unit-1', origin: location,
      destination: assignment.destination, product: 'Oxygen',
    })).resolves.toEqual(assignment);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example/admin/dispatch-assignments');
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer token');
    expect(fetchMock.mock.calls[1][1].method).toBe('POST');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toMatchObject({
      driverId: 'driver-1', fleetUnitId: 'unit-1', product: 'Oxygen',
    });
  });

  it('maps availability conflicts to a user-facing blocked error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 409 })));
    const service = createHttpDispatchAssignmentService('https://api.example', 'token');
    await expect(service.create({ driverId: 'd', fleetUnitId: 'u', origin: location, destination: location, product: 'O2' }))
      .rejects.toMatchObject({ kind: 'blocked' });
  });
});
