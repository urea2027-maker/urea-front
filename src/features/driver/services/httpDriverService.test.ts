import { afterEach, vi } from 'vitest';
import type { DriverTrip, SpeedViolation } from '../types';
import { createHttpDriverService } from './httpDriverService';

const trip: DriverTrip = {
  vehicle: { model: 'Test tractor', tractorPlate: 'TEST-001', trailerPlate: 'TEST-002' },
  dispatch: {
    number: 'TEST-1',
    origin: 'Test origin',
    destination: 'Test destination',
    product: 'Test cargo',
    issuedAt: '2026-12-04T00:00:00Z',
    signature: { signedBy: 'Test Admin', signedAt: '2026-12-04T00:00:00Z', code: 'TEST' },
  },
  destination: { name: 'Test destination', address: 'Test address', point: { lat: -23.5, lng: -46.6 } },
  route: [{ lat: -23.6, lng: -46.7 }, { lat: -23.5, lng: -46.6 }],
  position: { lat: -23.6, lng: -46.7 },
  inspection: { status: 'pending', completedAt: null },
  serviceOrders: [],
  status: 'idle',
  departedAt: null,
  arrival: null,
  unloadedAt: null,
};

function mockFetch(impl: (...args: Parameters<typeof fetch>) => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('httpDriverService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads the driver trip from the token identity, not caller-provided ids', async () => {
    const fetchMock = mockFetch(async () => Response.json(trip));
    const service = createHttpDriverService('https://api.test', 'jwt');

    await expect(service.getTrip('white-martins', 'different-driver')).resolves.toEqual(trip);
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/driver/trip', expect.objectContaining({ method: 'GET' }));
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe('Bearer jwt');
  });

  it('sends inspection and arrival inputs using the API routes', async () => {
    const fetchMock = mockFetch(async () => Response.json(trip));
    const service = createHttpDriverService('https://api.test', 'jwt');
    const submission = { answers: {
      exterior: 'conforming' as const,
      tires: 'conforming' as const,
      fluids: 'conforming' as const,
      lights: 'conforming' as const,
      brakes: 'conforming' as const,
      trailerCargo: 'conforming' as const,
      documents: 'conforming' as const,
    }, notes: '' };

    await service.submitInspection('white-martins', 'driver-1', submission);
    await service.confirmArrival('white-martins', 'driver-1', 'gps');

    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.test/driver/inspection');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify(submission));
    expect(fetchMock.mock.calls[1]?.[0]).toBe('https://api.test/driver/trip/arrival');
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ source: 'gps' }));
  });

  it('reports a driver service order without trusting its client-supplied identity', async () => {
    const order = {
      id: 'OS-1',
      driverId: 'driver-1',
      unit: 'tractor',
      problem: 'mechanical',
      reportedAt: '2026-12-04T00:00:00Z',
      reportedBy: 'Token-derived name',
      status: 'pending',
    };
    const fetchMock = mockFetch(async () => Response.json({ trip, order }, { status: 201 }));
    const service = createHttpDriverService('https://api.test', 'jwt');

    await service.openServiceOrder('white-martins', 'different-driver', {
      unit: 'tractor',
      problem: 'mechanical',
      description: 'Test incident',
      reportedBy: 'Untrusted name',
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.test/driver/service-orders');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({
      unit: 'tractor', problem: 'mechanical', description: 'Test incident',
    }));
  });

  it('records violations and batches telemetry through their respective endpoints', async () => {
    const fetchMock = mockFetch(async () => new Response(null, { status: 204 }));
    const service = createHttpDriverService('https://api.test', 'jwt');
    const violation: SpeedViolation = {
      at: '2026-12-04T00:00:00Z',
      speedKmh: 82,
      limitKmh: 80,
      position: { lat: -23.5, lng: -46.6 },
    };
    const samples = [{ ...violation, speedKmh: 72 }];

    await service.recordSpeedViolation('white-martins', 'driver-1', violation);
    await service.sendTelemetry('white-martins', 'driver-1', samples);

    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.test/driver/speed-violations');
    expect(fetchMock.mock.calls[1]?.[0]).toBe('https://api.test/driver/telemetry');
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ samples }));
  });

  it('maps backend conflicts and validation errors to driver-domain errors', async () => {
    const service = createHttpDriverService('https://api.test', 'jwt');
    mockFetch(async () => new Response(null, { status: 409 }));
    await expect(service.startTrip('white-martins', 'driver-1')).rejects.toMatchObject({ code: 'blocked' });
    mockFetch(async () => new Response(null, { status: 422 }));
    await expect(service.startTrip('white-martins', 'driver-1')).rejects.toMatchObject({ code: 'invalid' });
  });
});
