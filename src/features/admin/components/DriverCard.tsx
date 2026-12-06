import { useTranslation } from 'react-i18next';
import { env } from '@/config/env';
import { Button, ChatIcon } from '@/shared/components';
import {
  activeOrdersOf,
  operationalStatus,
  type Driver,
  type ServiceOrder,
} from '@/features/fleet';
import { formatDateTime } from '@/shared/lib/format';
import { whatsappPhoneForDriver } from '../lib/whatsappContact';
import { DestinationForm } from './DestinationForm';
import { StatusBadge } from './StatusBadge';
import styles from './DriverCard.module.css';

interface DriverCardProps {
  driver: Driver | null;
  orders: ServiceOrder[];
  onClose: () => void;
}

export function DriverCard({ driver, orders, onClose }: DriverCardProps) {
  const { t, i18n } = useTranslation('admin');
  const { t: tf } = useTranslation('fleet');

  if (!driver) {
    return (
      <section id="driver-card" className={styles.card} aria-labelledby="driver-card-title">
        <h2 id="driver-card-title" className={styles.title}>
          {t('card.title')}
        </h2>
        <p className={styles.placeholder}>{t('card.placeholder')}</p>
      </section>
    );
  }

  const active = activeOrdersOf(driver.id, orders);
  const whatsappPhone = whatsappPhoneForDriver(driver, env.whatsappDriverId, env.whatsappDriverPhone);
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
    t('card.whatsappText', { name: driver.name }),
  )}`;

  return (
    <section id="driver-card" className={styles.card} aria-labelledby="driver-card-title">
      <header className={styles.header}>
        <h2 id="driver-card-title" className={styles.title}>
          {t('card.title')}
        </h2>
        <Button variant="ghost" onClick={onClose}>
          {t('card.close')}
        </Button>
      </header>

      <dl className={styles.fields}>
        <div>
          <dt>{t('card.fields.name')}</dt>
          <dd className={styles.name}>{driver.name}</dd>
        </div>
        <div>
          <dt>{t('card.fields.tractor')}</dt>
          <dd>{driver.tractorPlate}</dd>
        </div>
        <div>
          <dt>{t('card.fields.trailer')}</dt>
          <dd>{driver.trailerPlate}</dd>
        </div>
        <div>
          <dt>{t('card.fields.destination')}</dt>
          <dd>{driver.destination ?? t('card.noDestination')}</dd>
        </div>
        <div>
          <dt>{t('card.fields.inspection')}</dt>
          <dd>{tf(`preoperational.${driver.preoperational}`)}</dd>
        </div>
        <div>
          <dt>{t('card.fields.status')}</dt>
          <dd>
            <StatusBadge status={operationalStatus(driver, orders)} />
          </dd>
        </div>
      </dl>

      <div className={styles.block}>
        <h3 className={styles.subtitle}>{t('card.fields.orders')}</h3>
        {active.length === 0 ? (
          <p className={styles.placeholder}>{t('card.noOrders')}</p>
        ) : (
          <ul className={styles.orders}>
            {active.map((order) => (
              <li key={order.id} className={styles.order}>
                <p className={styles.orderId}>{order.id}</p>
                <dl className={styles.fields}>
                  <div>
                    <dt>{t('card.order.unit')}</dt>
                    <dd>{tf(`unit.${order.unit}`)}</dd>
                  </div>
                  <div>
                    <dt>{t('card.order.problem')}</dt>
                    <dd>{tf(`problem.${order.problem}`)}</dd>
                  </div>
                  {order.description && (
                    <div>
                      <dt>{t('card.order.description')}</dt>
                      <dd>{order.description}</dd>
                    </div>
                  )}
                  <div>
                    <dt>{t('card.order.reportedAt')}</dt>
                    <dd>{formatDateTime(order.reportedAt, i18n.language)}</dd>
                  </div>
                  <div>
                    <dt>{t('card.order.reportedBy')}</dt>
                    <dd>{order.reportedBy}</dd>
                  </div>
                  <div>
                    <dt>{t('card.order.status')}</dt>
                    <dd>{tf(`orderStatus.${order.status}`)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.block}>
        <DestinationForm key={driver.id} driver={driver} blocked={active.length > 0} />
      </div>

      <a
        className={styles.whatsapp}
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('card.whatsappAria', { name: driver.name })}
      >
        <ChatIcon />
        {t('card.whatsapp')}
      </a>
    </section>
  );
}
