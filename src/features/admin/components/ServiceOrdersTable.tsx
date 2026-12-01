import { useTranslation } from 'react-i18next';
import { OrderStatusBadge, type Driver, type ServiceOrder } from '@/features/fleet';
import { Button } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import styles from './ServiceOrdersTable.module.css';

interface ServiceOrdersTableProps {
  orders: ServiceOrder[];
  drivers: Driver[];
  onView: (orderId: string) => void;
}

/** Every Service Order of the fleet, open and released, newest first. */
export function ServiceOrdersTable({ orders, drivers, onView }: ServiceOrdersTableProps) {
  const { t, i18n } = useTranslation('admin');
  const { t: tf } = useTranslation('fleet');
  const newestFirst = [...orders].sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  const nameOf = (order: ServiceOrder) =>
    drivers.find((d) => d.id === order.driverId)?.name ?? order.reportedBy;

  return (
    <section className={styles.section} aria-labelledby="orders-title">
      <h2 id="orders-title" className={styles.title}>
        {t('orders.title')}
      </h2>
      <p className={styles.hint}>{t('orders.hint')}</p>
      {newestFirst.length === 0 ? (
        <p className={styles.hint}>{t('orders.empty')}</p>
      ) : (
        <div className={styles.scroll} role="region" aria-labelledby="orders-title" tabIndex={0}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('orders.columns.id')}</th>
                <th scope="col">{t('orders.columns.reportedAt')}</th>
                <th scope="col">{t('orders.columns.driver')}</th>
                <th scope="col">{t('orders.columns.unit')}</th>
                <th scope="col">{t('orders.columns.problem')}</th>
                <th scope="col">{t('orders.columns.status')}</th>
                <th scope="col">
                  <span className="sr-only">{t('orders.columns.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {newestFirst.map((order) => (
                <tr key={order.id}>
                  <th scope="row">{order.id}</th>
                  <td>{formatDateTime(order.reportedAt, i18n.language)}</td>
                  <td>{nameOf(order)}</td>
                  <td>{tf(`unit.${order.unit}`)}</td>
                  <td>{tf(`problem.${order.problem}`)}</td>
                  <td>
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      className={styles.action}
                      aria-label={t('orders.viewAria', { id: order.id })}
                      onClick={() => onView(order.id)}
                    >
                      {t('orders.view')}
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
