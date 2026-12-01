import { useTranslation } from 'react-i18next';
import { OrderStatusBadge } from '@/features/fleet';
import { Button } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import type { OpenOrder } from '../lib/orders';
import styles from './OrdersList.module.css';

interface OrdersListProps {
  /** Open orders that match the search. */
  shown: OpenOrder[];
  /** How many open orders there are without the search; tells "none open" from "none found". */
  total: number;
  selectedId: string | null;
  onSelect: (orderId: string) => void;
}

/** Open Service Orders: number, opening date and time, driver, unit, reason and status. */
export function OrdersList({ shown, total, selectedId, onSelect }: OrdersListProps) {
  const { t, i18n } = useTranslation('maintenance');
  const { t: tf } = useTranslation('fleet');

  return (
    <section className={styles.section} aria-labelledby="orders-list-title">
      <h2 id="orders-list-title" className={styles.title}>
        {t('list.title')}
      </h2>
      {shown.length === 0 ? (
        <p className={styles.empty}>{t(total === 0 ? 'list.empty' : 'list.noResults')}</p>
      ) : (
        <div
          className={styles.scroll}
          role="region"
          aria-labelledby="orders-list-title"
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('list.columns.id')}</th>
                <th scope="col">{t('list.columns.openedAt')}</th>
                <th scope="col">{t('list.columns.driver')}</th>
                <th scope="col">{t('list.columns.unit')}</th>
                <th scope="col">{t('list.columns.reason')}</th>
                <th scope="col">{t('list.columns.status')}</th>
                <th scope="col">
                  <span className="sr-only">{t('list.columns.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ order, driver }) => (
                <tr key={order.id} data-selected={order.id === selectedId}>
                  <th scope="row">{order.id}</th>
                  <td>{formatDateTime(order.reportedAt, i18n.language)}</td>
                  <td>{driver.name}</td>
                  <td>
                    {driver.tractorPlate} / {driver.trailerPlate}
                  </td>
                  <td>{tf(`problem.${order.problem}`)}</td>
                  <td>
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      className={styles.action}
                      aria-label={t('list.openAria', { id: order.id })}
                      onClick={() => onSelect(order.id)}
                    >
                      {t('list.open')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
