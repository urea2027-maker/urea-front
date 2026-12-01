import { useTranslation } from 'react-i18next';
import type { ServiceOrderStatus } from '../types';
import styles from './OrderStatusBadge.module.css';

/** Status of a Service Order as a colored dot plus text, so color is never the only cue. */
export function OrderStatusBadge({ status }: { status: ServiceOrderStatus }) {
  const { t } = useTranslation('fleet');
  return (
    <span className={styles.badge} data-status={status}>
      <span className={styles.dot} aria-hidden="true" />
      {t(`orderStatus.${status}`)}
    </span>
  );
}
