import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { createFakeTelemetry } from '@/test/renderDriver';
import * as speedAlert from '../lib/speedAlert';
import { createMockDriverService } from '../services/mockDriverService';
import type { InspectionSubmission } from '../types';
import { DriverProvider } from './DriverProvider';
import { useDriver } from './useDriver';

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

let actions: ReturnType<typeof useDriver>;

function Probe() {
  const driver = useDriver();
  useEffect(() => {
    actions = driver;
  });
  const { state, live } = driver;
  if (state.status !== 'ready' || !live) return <p>{state.status}</p>;
  const { speedKmh, violations, gpsUnavailable } = live;
  return (
    <p>
      {state.trip.status} speed:{speedKmh} excesses:{violations} gps:{String(gpsUnavailable)}
    </p>
  );
}

function setup(driverId = 'driver-user') {
  const service = createMockDriverService({ delayMs: 0 });
  const gps = createFakeTelemetry();
  render(
    <DriverProvider
      service={service}
      telemetry={gps.service}
      companyId="white-martins"
      driverId={driverId}
    >
      <Probe />
    </DriverProvider>,
  );
  return { service, gps };
}

const startTrip = async () => {
  await act(async () => {
    await actions.submitInspection(conforming);
    await actions.startTrip();
  });
};

describe('DriverProvider', () => {
  it('requests the trip of its driver only', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const getTrip = vi.spyOn(service, 'getTrip');
    render(
      <DriverProvider
        service={service}
        telemetry={createFakeTelemetry().service}
        companyId="white-martins"
        driverId="driver-user"
      >
        <Probe />
      </DriverProvider>,
    );

    expect(await screen.findByText(/^idle/)).toBeInTheDocument();
    expect(getTrip).toHaveBeenCalledExactlyOnceWith('white-martins', 'driver-user');
  });

  it('shows an error for a driver without a trip', async () => {
    setup('nobody');
    expect(await screen.findByText('error')).toBeInTheDocument();
  });

  it('tracks the GPS only while the trip is in progress', async () => {
    const { gps } = setup();
    await screen.findByText(/^idle/);
    expect(gps.watching).toBe(false);

    await startTrip();
    expect(gps.watching).toBe(true);
    gps.emit(64);
    expect(await screen.findByText(/speed:64/)).toBeInTheDocument();

    await act(() =>
      actions.openServiceOrder({
        unit: 'tractor',
        problem: 'mechanical',
        description: 'Leak',
        reportedBy: 'Driver',
      }),
    );
    expect(gps.watching).toBe(false);
    expect(await screen.findByText(/^idle speed:0/)).toBeInTheDocument();
  });

  it('alerts and records an excess once, when it starts', async () => {
    const alert = vi.spyOn(speedAlert, 'speedAlert').mockImplementation(() => {});
    const { service, gps } = setup();
    await screen.findByText(/^idle/);
    await startTrip();

    gps.emit(78);
    expect(alert).not.toHaveBeenCalled();

    gps.emit(84);
    gps.emit(86); // still above the limit: the same excess
    expect(alert).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/excesses:1/)).toBeInTheDocument();
    await vi.waitFor(() => expect(service.violations).toHaveLength(1));
    expect(service.violations[0]).toMatchObject({
      speedKmh: 84,
      limitKmh: 80,
      position: { lat: -23, lng: -46.9 },
    });

    gps.emit(70);
    gps.emit(90); // below and above again: a new excess
    expect(alert).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(/excesses:2/)).toBeInTheDocument();
    await vi.waitFor(() => expect(service.violations).toHaveLength(2));
  });

  it('does not treat exactly 80 km/h as an excess', async () => {
    const alert = vi.spyOn(speedAlert, 'speedAlert').mockImplementation(() => {});
    const { gps } = setup();
    await screen.findByText(/^idle/);
    await startTrip();

    gps.emit(80);
    expect(alert).not.toHaveBeenCalled();
  });

  it('confirms the arrival by itself when the GPS reaches the destination, once', async () => {
    const { service, gps } = setup();
    const confirm = vi.spyOn(service, 'confirmArrival');
    await screen.findByText(/^idle/);
    await startTrip();

    gps.emit(40, { lat: -23.4, lng: -46.7 }); // still far away
    expect(confirm).not.toHaveBeenCalled();

    gps.emit(30, { lat: -23.5505, lng: -46.63 }); // about 50 m from the destination
    gps.emit(10, { lat: -23.5502, lng: -46.63 });
    expect(await screen.findByText(/^arrived/)).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledExactlyOnceWith('white-martins', 'driver-user', 'gps');
    expect(gps.watching).toBe(false);
    expect((await service.getTrip('white-martins', 'driver-user')).arrival?.source).toBe('gps');
  });

  it('confirms the arrival and then the unloading on request', async () => {
    const { gps } = setup();
    await screen.findByText(/^idle/);
    await startTrip();

    await act(() => actions.confirmArrival());
    expect(await screen.findByText(/^arrived/)).toBeInTheDocument();
    expect(gps.watching).toBe(false);

    await act(() => actions.confirmUnload());
    expect(await screen.findByText(/^completed/)).toBeInTheDocument();
  });

  it('reports when the GPS cannot be read', async () => {
    const { gps } = setup();
    await screen.findByText(/^idle/);
    await startTrip();

    gps.fail();
    expect(await screen.findByText(/gps:true/)).toBeInTheDocument();
  });
});
