import type { TelemetryService } from './telemetryService';

const MS_TO_KMH = 3.6;

/** Real GPS from the browser (or the Capacitor webview) geolocation API. */
export function createGeolocationTelemetry(): TelemetryService {
  return {
    watch(_route, onSample, onError) {
      const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
      if (!geolocation) {
        const timer = setTimeout(onError, 0);
        return () => clearTimeout(timer);
      }

      const id = geolocation.watchPosition(
        ({ coords }) =>
          onSample({
            position: { lat: coords.latitude, lng: coords.longitude },
            // `speed` is in m/s and null when the device cannot tell.
            speedKmh: Math.max(0, (coords.speed ?? 0) * MS_TO_KMH),
          }),
        onError,
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 },
      );
      return () => geolocation.clearWatch(id);
    },
  };
}
