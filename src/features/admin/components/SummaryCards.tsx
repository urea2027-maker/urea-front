import { useTranslation } from 'react-i18next';
import type { FleetSummary } from '@/features/fleet';
import { ClipboardIcon, TruckIcon, UserIcon } from '@/shared/components';
import styles from './SummaryCards.module.css';

const percentOf = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 100);

/** "Active operational fleet": tractors and trailers together, with the state of the units. */
function OperationalFleetCard({ summary }: { summary: FleetSummary }) {
  const { t } = useTranslation('admin');
  const { tractors, trailers } = summary;

  return (
    <li className={`${styles.card} ${styles.fleet}`}>
      <div className={styles.fleetHeader}>
        <h2 className={styles.heading}>{t('cards.operationalFleet')}</h2>
        <span className={styles.fleetIcon}>
          <TruckIcon />
        </span>
      </div>

      <div className={styles.fleetNumbers}>
        <p className={styles.big}>
          {tractors.operational}
          <span className={styles.total}> / {tractors.total}</span>
        </p>
        <p className={styles.meta}>
          <span className={styles.percent}>
            <span aria-hidden="true">✓ </span>
            {t('cards.operationalPercent', {
              percent: percentOf(tractors.operational, tractors.total),
            })}
          </span>
          <span aria-hidden="true"> • </span>
          {t('cards.tractorsTotal', { count: tractors.total })}
          <span aria-hidden="true"> • </span>
          {t('cards.trailersTotal', { count: trailers.total })}
        </p>
      </div>

      <ul className={styles.chips}>
        <li className={styles.chip} data-tone="info">
          {t('cards.inMaintenance', { count: summary.inMaintenance })}
        </li>
        <li className={styles.chip} data-tone="danger">
          {t('cards.immobilized', { count: summary.immobilized })}
        </li>
        <li className={styles.chip} data-tone="ok">
          {t('cards.trailersOk', { count: trailers.operational })}
        </li>
      </ul>
    </li>
  );
}

export function SummaryCards({ summary }: { summary: FleetSummary }) {
  const { t } = useTranslation('admin');

  const counters = [
    { key: 'serviceOrders', value: summary.activeServiceOrders, icon: <ClipboardIcon /> },
    { key: 'driversOnRoute', value: summary.driversOnRoute, icon: <UserIcon /> },
  ] as const;

  return (
    <section aria-label={t('cards.label')}>
      <ul className={styles.grid}>
        <OperationalFleetCard summary={summary} />
        {counters.map(({ key, value, icon }) => (
          <li key={key} className={styles.card}>
            <span className={styles.icon}>{icon}</span>
            <div>
              <p className={styles.label}>{t(`cards.${key}`)}</p>
              <p className={styles.value}>{value}</p>
              <p className={styles.hint}>{t(`cards.${key}Hint`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
