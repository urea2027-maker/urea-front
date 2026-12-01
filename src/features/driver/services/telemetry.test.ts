import { SPEED_LIMIT_KMH } from '../trip';
import { createGeolocationTelemetry } from './geolocationTelemetry';
import { createMockTelemetry } from './mockTelemetry';
import type { TelemetrySample } from './telemetryService';

const route = [
  { lat: -23, lng: -47 },
  { lat: -23.5, lng: -46.5 },
  { lat: -24, lng: -46 },
];

describe('simulated telemetry', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const collect = (ticks: number) => {
    const samples: TelemetrySample[] = [];
    const telemetry = createMockTelemetry({ tickMs: 1000 });
    const stop = telemetry.watch(route, (s) => samples.push(s), vi.fn());
    vi.advanceTimersByTime(ticks * 1000);
    return { samples, stop };
  };

  it('sends nothing until the first tick, then one sample per tick', () => {
    expect(collect(0).samples).toEqual([]);
    expect(collect(3).samples).toHaveLength(3);
  });

  it('moves along the route and goes above the speed limit now and then', () => {
    const { samples } = collect(14);
    const lats = samples.map((s) => s.position.lat);
    expect(lats).toEqual([...lats].sort((a, b) => b - a)); // always heading south
    expect(lats[0]).toBeLessThan(-23);
    expect(samples.some((s) => s.speedKmh > SPEED_LIMIT_KMH)).toBe(true);
    expect(samples.some((s) => s.speedKmh <= SPEED_LIMIT_KMH)).toBe(true);
  });

  it('stops sending after it is stopped', () => {
    const { samples, stop } = collect(2);
    stop();
    vi.advanceTimersByTime(5000);
    expect(samples).toHaveLength(2);
  });

  it('stays at the destination with speed zero once it arrives', () => {
    const { samples } = collect(200);
    const last = samples.at(-1)!;
    expect(last.speedKmh).toBe(0);
    expect(last.position).toEqual(route.at(-1));
  });
});

describe('geolocation telemetry', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('converts the device position and the speed from m/s to km/h', () => {
    let success: PositionCallback = () => {};
    const clearWatch = vi.fn();
    vi.stubGlobal('navigator', {
      geolocation: {
        watchPosition: vi.fn((onSuccess: PositionCallback) => {
          success = onSuccess;
          return 7;
        }),
        clearWatch,
      },
    });
    const onSample = vi.fn();

    const stop = createGeolocationTelemetry().watch(route, onSample, vi.fn());
    success({ coords: { latitude: -23.1, longitude: -46.9, speed: 25 } } as GeolocationPosition);
    success({ coords: { latitude: -23.2, longitude: -46.8, speed: null } } as GeolocationPosition);

    expect(onSample).toHaveBeenNthCalledWith(1, {
      position: { lat: -23.1, lng: -46.9 },
      speedKmh: 90,
    });
    expect(onSample).toHaveBeenNthCalledWith(2, {
      position: { lat: -23.2, lng: -46.8 },
      speedKmh: 0,
    });
    stop();
    expect(clearWatch).toHaveBeenCalledWith(7);
  });

  it('reports an error when the device cannot give the position', () => {
    let failure: PositionErrorCallback = () => {};
    vi.stubGlobal('navigator', {
      geolocation: {
        watchPosition: vi.fn((_ok: PositionCallback, onError: PositionErrorCallback) => {
          failure = onError;
          return 1;
        }),
        clearWatch: vi.fn(),
      },
    });
    const onError = vi.fn();

    createGeolocationTelemetry().watch(route, vi.fn(), onError);
    failure({ code: 1 } as GeolocationPositionError);

    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('reports an error, without throwing, when there is no geolocation at all', () => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', {});
    const onError = vi.fn();

    createGeolocationTelemetry().watch(route, vi.fn(), onError);
    vi.runAllTimers();

    expect(onError).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
