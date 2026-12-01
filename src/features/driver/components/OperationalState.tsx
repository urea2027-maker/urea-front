import { useTranslation } from 'react-i18next';
import type { TripStatus } from '../types';
import styles from './OperationalState.module.css';

/** "On route" or "Off route": text plus a dot, so color is never the only cue. */
export function OperationalState({ status }: { status: TripStatus }) {
  const { t } = useTranslation('driver');

  return (
    <p
      className={styles.state}
      data-status={status}
      role="status"
      aria-label={t('header.stateLabel')}
    >
      <span className={styles.dot} aria-hidden="true" />
      {t(status === 'idle' ? 'header.off_route' : `header.${status}`)}
    </p>
  );
}
