import { useTranslation } from 'react-i18next';
import type { OperationalStatus } from '@/features/fleet';
import styles from './StatusBadge.module.css';

/** Operational status as a colored dot plus text, so color is never the only cue. */
export function StatusBadge({ status }: { status: OperationalStatus }) {
  const { t } = useTranslation('fleet');
  return (
    <span className={styles.badge} data-status={status}>
      <span className={styles.dot} aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}
