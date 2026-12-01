import type { GeoPoint } from '@/features/fleet';
import type { TelemetryService } from './telemetryService';

/** Speeds the simulator cycles through; two of them are above the 80 km/h limit. */
const SPEEDS_KMH = [20, 45, 62, 70, 76, 82, 85, 78, 72, 66, 74, 83, 70, 64];

/** Share of the route covered per tick for each km/h (a full trip lasts about a minute). */
const PROGRESS_PER_KMH = 0.0004;

/** Point at `fraction` (0 to 1) of a polyline whose segments weigh the same. */
function pointAlong(route: GeoPoint[], fraction: number): GeoPoint {
  const last = route.length - 1;
  if (last <= 0) return route[0]!;
  const scaled = Math.min(Math.max(fraction, 0), 1) * last;
  const index = Math.min(Math.floor(scaled), last - 1);
  const local = scaled - index;
  const from = route[index]!;
  const to = route[index + 1]!;
  return {
    lat: from.lat + (to.lat - from.lat) * local,
    lng: from.lng + (to.lng - from.lng) * local,
  };
}

/** Drives along the route and goes above the speed limit now and then, so the alert can be seen. */
export function createMockTelemetry({ tickMs = 1000 }: { tickMs?: number } = {}): TelemetryService {
  return {
    watch(route, onSample) {
      let tick = 0;
      let progress = 0;
      const timer = setInterval(() => {
        const arrived = progress >= 1;
        const speedKmh = arrived ? 0 : SPEEDS_KMH[tick % SPEEDS_KMH.length]!;
        progress = Math.min(progress + speedKmh * PROGRESS_PER_KMH, 1);
        tick += 1;
        onSample({ position: pointAlong(route, progress), speedKmh });
      }, tickMs);
      return () => clearInterval(timer);
    },
  };
}
