import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/lib/format';
import type { Driver, ServiceOrder } from '../types';
import { OrderStatusBadge } from './OrderStatusBadge';
import styles from './ServiceOrderFacts.module.css';

interface ServiceOrderFactsProps {
  order: ServiceOrder;
  /** Driver of the order; the plates are only known through them. */
  driver?: Driver;
  /** Whether to show the opening date and time; hide it when the caller shows the dates itself. */
  showDate?: boolean;
}

/** General information of a Service Order: who, which units, why, when and in what state. */
export function ServiceOrderFacts({ order, driver, showDate = true }: ServiceOrderFactsProps) {
  const { t, i18n } = useTranslation('fleet');

  return (
    <dl className={styles.facts}>
      <div>
        <dt>{t('facts.order')}</dt>
        <dd>{order.id}</dd>
      </div>
      <div>
        <dt>{t('facts.driver')}</dt>
        <dd>{driver?.name ?? order.reportedBy}</dd>
      </div>
      {driver && (
        <>
          <div>
            <dt>{t('facts.tractor')}</dt>
            <dd>{driver.tractorPlate}</dd>
          </div>
          <div>
            <dt>{t('facts.trailer')}</dt>
            <dd>{driver.trailerPlate}</dd>
          </div>
        </>
      )}
      <div>
        <dt>{t('facts.unit')}</dt>
        <dd>{t(`unit.${order.unit}`)}</dd>
      </div>
      <div>
        <dt>{t('facts.problem')}</dt>
        <dd>{t(`problem.${order.problem}`)}</dd>
      </div>
      {showDate && (
        <div>
          <dt>{t('facts.reportedAt')}</dt>
          <dd>{formatDateTime(order.reportedAt, i18n.language)}</dd>
        </div>
      )}
      <div>
        <dt>{t('facts.status')}</dt>
        <dd>
          <OrderStatusBadge status={order.status} />
        </dd>
      </div>
    </dl>
  );
}
