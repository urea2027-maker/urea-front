import { afterEach, vi } from 'vitest';
import type { Driver, FleetSnapshot, ServiceOrder } from '../types';
import { createHttpFleetService } from './httpFleetService';

const driver: Driver = {
  id: 'driver-1',
  name: 'Test Driver',
  phone: '5511900000001',
  tractorPlate: 'TEST-001',
  trailerPlate: 'TEST-002',
  destination: null,
  preoperational: 'pending',
  stoppedTemporarily: false,
  position: { lat: -23.5, lng: -46.6 },
};

const order: ServiceOrder = {
  id: 'OS-1',
  driverId: driver.id,
  unit: 'tractor',
  problem: 'mechanical',
  reportedAt: '2026-12-04T00:00:00Z',
  reportedBy: 'Test Admin',
  status: 'pending',
};

const fleet: FleetSnapshot = {
  tractors: [{ plate: driver.tractorPlate }],
  trailers: [{ plate: driver.trailerPlate }],
  drivers: [driver],
  serviceOrders: [order],
  maintenanceContacts: [],
};

function mockFetch(impl: (...args: Parameters<typeof fetch>) => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('httpFleetService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('gets the token-scoped fleet without sending a client-selected company id', async () => {
    const fetchMock = mockFetch(async () => Response.json(fleet));
    const service = createHttpFleetService('https://api.test/', 'jwt');

    await expect(service.getFleet('white-martins')).resolves.toEqual(fleet);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      'https://api.test/fleet',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe('Bearer jwt');
  });

  it('maps service-order payloads to the backend contract and omits client-supplied reporter identity', async () => {
    const fetchMock = mockFetch(async () => Response.json(order, { status: 201 }));
    const service = createHttpFleetService('https://api.test', 'jwt');

    await service.createServiceOrder('white-martins', {
      driverId: driver.id,
      unit: 'tractor',
      problem: 'mechanical',
      reportedBy: 'Untrusted name',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/service-orders',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ driverId: driver.id, unit: 'tractor', problem: 'mechanical' }),
      }),
    );
  });

  it('uploads an optional photo separately and sends only its opaque reference in the order', async () => {
    const withPhoto = { ...order, openingPhoto: 'https://photos.test/signed-read-url' };
    const fetchMock = mockFetch(async (input) => {
      if (String(input) === 'https://api.test/uploads') {
        return Response.json({
          uploadUrl: 'https://s3.test/signed-put',
          photoRef: 'photo-ref',
          expiresAt: '2026-12-04T01:00:00Z',
        }, { status: 201 });
      }
      if (String(input) === 'https://s3.test/signed-put') return new Response(null, { status: 200 });
      return Response.json(withPhoto, { status: 201 });
    });
    const service = createHttpFleetService('https://api.test', 'jwt');

    await service.createServiceOrder('white-martins', {
      driverId: driver.id,
      unit: 'tractor',
      problem: 'mechanical',
      reportedBy: 'Test Admin',
      openingPhoto: 'data:image/png;base64,aGVsbG8=',
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const signedPut = fetchMock.mock.calls[1];
    expect(new Headers(signedPut?.[1]?.headers).has('Authorization')).toBe(false);
    expect(fetchMock.mock.calls[2]?.[1]?.body).toBe(JSON.stringify({
      driverId: driver.id,
      unit: 'tractor',
      problem: 'mechanical',
      openingPhoto: 'photo-ref',
    }));
  });

  it.each([[404, 'not_found'], [409, 'blocked'], [422, 'invalid']] as const)(
    'maps HTTP %i to %s',
    async (status, code) => {
      mockFetch(async () => new Response(null, { status }));
      const service = createHttpFleetService('https://api.test', 'jwt');
      await expect(service.getFleet('white-martins')).rejects.toMatchObject({ code });
    },
  );

  it('surfaces transport failures as network errors', async () => {
    mockFetch(async () => {
      throw new TypeError('offline');
    });
    const service = createHttpFleetService('https://api.test', 'jwt');
    await expect(service.getFleet('white-martins')).rejects.toMatchObject({ code: 'network' });
  });
});
