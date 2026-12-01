import { boundsOf, distanceMeters, project } from './geo';

describe('distanceMeters', () => {
  it('is zero for the same point', () => {
    expect(distanceMeters({ lat: -23.55, lng: -46.63 }, { lat: -23.55, lng: -46.63 })).toBe(0);
  });

  it('measures about 111 km per degree of latitude', () => {
    const meters = distanceMeters({ lat: -23, lng: -46 }, { lat: -24, lng: -46 });
    expect(meters).toBeGreaterThan(111_000);
    expect(meters).toBeLessThan(111_400);
  });

  it('is symmetric and tells 100 m from 1 km', () => {
    const a = { lat: -23.55, lng: -46.63 };
    const near = { lat: -23.5509, lng: -46.63 };
    const far = { lat: -23.559, lng: -46.63 };
    expect(distanceMeters(a, near)).toBeCloseTo(distanceMeters(near, a), 6);
    expect(distanceMeters(a, near)).toBeLessThan(150);
    expect(distanceMeters(a, far)).toBeGreaterThan(900);
  });
});

describe('boundsOf and project', () => {
  it('places points inside the box, north up and east to the right', () => {
    const points = [
      { lat: -23, lng: -47 },
      { lat: -24, lng: -46 },
    ];
    const bounds = boundsOf(points);
    const northWest = project(points[0]!, bounds);
    const southEast = project(points[1]!, bounds);
    expect(northWest.x).toBeLessThan(southEast.x);
    expect(northWest.y).toBeLessThan(southEast.y);
    for (const p of [northWest, southEast]) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(100);
    }
  });

  it('keeps a single point from filling the whole map', () => {
    const bounds = boundsOf([{ lat: -23, lng: -46 }]);
    expect(bounds.maxLat - bounds.minLat).toBeGreaterThanOrEqual(0.2);
  });
});
