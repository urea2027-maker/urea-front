import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { GeoPoint } from '@/features/fleet';
import { MapPinIcon, TruckIcon } from '@/shared/components';
import { boundsOf, project } from '@/shared/lib/geo';
import type { Destination } from '../types';
import styles from './RouteMap.module.css';

interface RouteMapProps {
  route: GeoPoint[];
  /** Live position of the vehicle. */
  position: GeoPoint;
  destination: Destination;
}

/** Schematic map: an SVG base with the traced route, the destination and the vehicle marker. */
export function RouteMap({ route, position, destination }: RouteMapProps) {
  const { t } = useTranslation('driver');

  // Bounds fit the route and the destination only, so a moving vehicle never rescales the map.
  const bounds = useMemo(() => boundsOf([...route, destination.point]), [route, destination]);
  const at = (point: GeoPoint) => {
    const { x, y } = project(point, bounds);
    return { left: `${x}%`, top: `${y}%` };
  };
  const path = route
    .map((point) => {
      const { x, y } = project(point, bounds);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <section className={styles.section} aria-labelledby="route-map-title">
      <h2 id="route-map-title" className={styles.title}>
        {t('map.title')}
      </h2>

      <div className={styles.map} role="group" aria-label={t('map.label')}>
        <svg
          className={styles.base}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className={styles.street} d="M0 62 C 25 55, 40 70, 62 48 S 90 30, 100 22" />
          <path className={styles.street} d="M18 0 C 24 30, 46 36, 52 58 S 60 85, 74 100" />
          <path className={styles.street} d="M82 0 C 78 25, 68 40, 66 60" />
          <polyline className={styles.route} points={path} />
        </svg>

        <div className={styles.destinationCard}>
          <p className={styles.cardLabel}>{t('map.destinationTitle')}</p>
          <p className={styles.cardName}>{destination.name}</p>
          <p className={styles.cardAddress}>{destination.address}</p>
        </div>

        <span
          className={styles.destination}
          style={at(destination.point)}
          role="img"
          aria-label={t('map.destinationMarker', { name: destination.name })}
        >
          <MapPinIcon width={28} height={28} />
        </span>

        <span
          className={styles.vehicle}
          style={at(position)}
          role="img"
          aria-label={t('map.vehicle')}
        >
          <TruckIcon width={18} height={18} />
        </span>
      </div>
    </section>
  );
}
