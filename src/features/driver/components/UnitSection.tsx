import { useTranslation } from 'react-i18next';
import { LockIcon, TruckIcon } from '@/shared/components';
import type { Vehicle } from '../types';
import styles from './UnitSection.module.css';

interface UnitSectionProps {
  vehicle: Vehicle;
  /** Green chip when true; red chip and the "UNIT BLOCKED" banner otherwise. */
  released: boolean;
}

/** Data of the unit and the chip that tells at a glance whether it may leave. */
export function UnitSection({ vehicle, released }: UnitSectionProps) {
  const { t } = useTranslation('driver');

  return (
    <section className={styles.section} aria-labelledby="unit-title">
      <header className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          <TruckIcon />
        </span>
        <h2 id="unit-title" className={styles.title}>
          {t('unit.title')}
        </h2>
        <p
          className={styles.chip}
          data-state={released ? 'released' : 'blocked'}
          role="status"
          aria-label={t('unit.chipLabel')}
        >
          <span className={styles.dot} aria-hidden="true" />
          {released ? t('unit.released') : t('unit.blocked')}
        </p>
      </header>

      <dl className={styles.fields}>
        <div>
          <dt>{t('unit.model')}</dt>
          <dd>{vehicle.model}</dd>
        </div>
        <div>
          <dt>{t('unit.tractor')}</dt>
          <dd>{vehicle.tractorPlate}</dd>
        </div>
        <div>
          <dt>{t('unit.trailer')}</dt>
          <dd>{vehicle.trailerPlate}</dd>
        </div>
      </dl>

      {!released && (
        <p className={styles.banner}>
          <LockIcon />
          {t('unit.blockedBanner')}
        </p>
      )}
    </section>
  );
}
