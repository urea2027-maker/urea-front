export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Bounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const MIN_SPAN = 0.2; // degrees; keeps a single point from filling the whole map
const PADDING = 0.15;

/** Bounds that fit every point, with some padding around them. */
export function boundsOf(points: GeoPoint[]): Bounds {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const grow = (min: number, max: number): [number, number] => {
    const pad = Math.max((max - min) * PADDING, (MIN_SPAN - (max - min)) / 2, 0);
    return [min - pad, max + pad];
  };
  const [minLat, maxLat] = grow(Math.min(...lats), Math.max(...lats));
  const [minLng, maxLng] = grow(Math.min(...lngs), Math.max(...lngs));
  return { minLat, maxLat, minLng, maxLng };
}

/** Position in percent (0 to 100) inside the map box; north is up. */
export function project({ lat, lng }: GeoPoint, b: Bounds): { x: number; y: number } {
  return {
    x: ((lng - b.minLng) / (b.maxLng - b.minLng)) * 100,
    y: ((b.maxLat - lat) / (b.maxLat - b.minLat)) * 100,
  };
}

const EARTH_RADIUS_M = 6_371_000;

/** Distance in meters between two points over the surface of the Earth (haversine). */
export function distanceMeters(a: GeoPoint, b: GeoPoint): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}
