import type { GeoPoint } from '@/features/fleet';

export interface TelemetrySample {
  position: GeoPoint;
  /** Speed in km/h, never negative. */
  speedKmh: number;
}

export interface TelemetryRecord extends TelemetrySample {
  /** ISO 8601 capture time. */
  at: string;
}

/** Contract of a GPS source (simulator today, device geolocation or urea-back later). */
export interface TelemetryService {
  /**
   * Starts a stream of samples for a trip along `route`. `onError` is called when the position
   * cannot be read at all (no GPS, permission denied). Returns the function that stops it.
   */
  watch(
    route: GeoPoint[],
    onSample: (sample: TelemetrySample) => void,
    onError: () => void,
  ): () => void;
}
