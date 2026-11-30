import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  operationalStatus,
  type Driver,
  type GeoPoint,
  type OperationalStatus,
  type ServiceOrder,
} from '@/features/fleet';
import { StatusBadge } from './StatusBadge';
import styles from './FleetMap.module.css';

const STATUSES: OperationalStatus[] = ['on_route', 'stopped_os', 'stopped_temp', 'unassigned'];
const MIN_SPAN = 0.2; // degrees; keeps a single driver from filling the whole map
const PADDING = 0.15;

interface Bounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/** Bounds that fit every driver (not only the visible ones), so filtering never moves the map. */
function boundsOf(points: GeoPoint[]): Bounds {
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

/** Position in percent inside the map box. */
function project({ lat, lng }: GeoPoint, b: Bounds) {
  return {
    left: `${((lng - b.minLng) / (b.maxLng - b.minLng)) * 100}%`,
    top: `${((b.maxLat - lat) / (b.maxLat - b.minLat)) * 100}%`,
  };
}

interface FleetMapProps {
  /** Every driver of the fleet: the bounds are computed from all of them. */
  drivers: Driver[];
  /** Drivers the admin unchecked in the table; they get no marker. */
  hiddenIds: ReadonlySet<string>;
  orders: ServiceOrder[];
  selectedId: string | null;
  onSelect: (driverId: string) => void;
}

/** Schematic map: an SVG base with real buttons as markers (keyboard and screen-reader friendly). */
export function FleetMap({ drivers, hiddenIds, orders, selectedId, onSelect }: FleetMapProps) {
  const { t } = useTranslation('admin');
  const { t: tf } = useTranslation('fleet');

  const bounds = useMemo(
    () => (drivers.length ? boundsOf(drivers.map((d) => d.position)) : null),
    [drivers],
  );
  const visible = drivers.filter((d) => !hiddenIds.has(d.id));

  return (
    <section className={styles.section} aria-labelledby="map-title">
      <header>
        <h2 id="map-title" className={styles.title}>
          {t('map.title')}
        </h2>
        <p className={styles.description}>{t('map.description')}</p>
      </header>

      <div className={styles.map} role="group" aria-label={t('map.label')}>
        <svg
          className={styles.base}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 62 C 25 55, 40 70, 62 48 S 90 30, 100 22" />
          <path d="M18 0 C 24 30, 46 36, 52 58 S 60 85, 74 100" />
          <path d="M0 18 L 38 30 L 100 76" />
          <path d="M82 0 C 78 25, 68 40, 66 60" />
        </svg>
        {!bounds && <p className={styles.empty}>{t('map.empty')}</p>}
        {bounds && visible.length === 0 && <p className={styles.empty}>{t('map.noneSelected')}</p>}
        {bounds &&
          visible.map((d) => {
            const status = operationalStatus(d, orders);
            return (
              <button
                key={d.id}
                type="button"
                className={styles.marker}
                data-status={status}
                style={project(d.position, bounds)}
                aria-label={t('map.marker', { name: d.name, status: tf(`status.${status}`) })}
                aria-pressed={d.id === selectedId}
                onClick={() => onSelect(d.id)}
              >
                <span className={styles.pin} aria-hidden="true" />
                <span className={styles.plate} aria-hidden="true">
                  {d.tractorPlate}
                </span>
              </button>
            );
          })}
      </div>

      <ul className={styles.legend} aria-label={t('map.legend')}>
        {STATUSES.map((status) => (
          <li key={status}>
            <StatusBadge status={status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
