import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { boundsOf, project, type Bounds } from '@/shared/lib/geo';
import type { OpenOrder } from '../lib/orders';
import styles from './OrdersMap.module.css';

/** Position of a marker inside the map box, in percent. */
function place(point: OpenOrder['driver']['position'], bounds: Bounds) {
  const { x, y } = project(point, bounds);
  return { left: `${x}%`, top: `${y}%` };
}

interface OrdersMapProps {
  /** Every open order: the bounds are computed from all of them, so searching never moves the map. */
  all: OpenOrder[];
  /** Open orders that match the search; only these get a marker. */
  shown: OpenOrder[];
  selectedId: string | null;
  onSelect: (orderId: string) => void;
}

/** Schematic map of the units stopped by an open order, with real buttons as markers. */
export function OrdersMap({ all, shown, selectedId, onSelect }: OrdersMapProps) {
  const { t } = useTranslation('maintenance');
  const { t: tf } = useTranslation('fleet');

  const bounds = useMemo(
    () => (all.length ? boundsOf(all.map((o) => o.driver.position)) : null),
    [all],
  );
  const selected = shown.find((o) => o.order.id === selectedId);

  return (
    <section className={styles.section} aria-labelledby="orders-map-title">
      <header>
        <h2 id="orders-map-title" className={styles.title}>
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
        {bounds && shown.length === 0 && <p className={styles.empty}>{t('map.noResults')}</p>}
        {bounds &&
          shown.map(({ order, driver }) => (
            <button
              key={order.id}
              type="button"
              className={styles.marker}
              style={place(driver.position, bounds)}
              aria-label={t('map.marker', { name: driver.name, id: order.id })}
              aria-pressed={order.id === selectedId}
              onClick={() => onSelect(order.id)}
            >
              <span className={styles.pin} aria-hidden="true" />
              <span className={styles.plate} aria-hidden="true">
                {driver.tractorPlate}
              </span>
            </button>
          ))}
      </div>

      <div className={styles.details} aria-live="polite">
        {selected ? (
          <>
            <h3 className={styles.subtitle}>{t('map.selected')}</h3>
            <dl className={styles.fields}>
              <div>
                <dt>{t('map.fields.driver')}</dt>
                <dd>{selected.driver.name}</dd>
              </div>
              <div>
                <dt>{t('map.fields.unit')}</dt>
                <dd>
                  {selected.driver.tractorPlate} / {selected.driver.trailerPlate}
                </dd>
              </div>
              <div>
                <dt>{t('map.fields.reason')}</dt>
                <dd>{tf(`problem.${selected.order.problem}`)}</dd>
              </div>
              <div>
                <dt>{t('map.fields.location')}</dt>
                <dd>
                  {selected.driver.position.lat.toFixed(4)},{' '}
                  {selected.driver.position.lng.toFixed(4)}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <p className={styles.description}>{t('map.placeholder')}</p>
        )}
      </div>
    </section>
  );
}
