import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ServiceOrderFacts, isOrderActive, type Driver, type ServiceOrder } from '@/features/fleet';
import { Button, PhotoEvidence } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import { ReleaseForm } from './ReleaseForm';
import styles from './OrderSheet.module.css';

interface OrderSheetProps {
  order: ServiceOrder;
  driver?: Driver;
  onClose: () => void;
}

/**
 * Detail of a Service Order in three sections: general information, the photo the driver took when
 * opening it, and the repair record. Once released it stays on screen, read-only.
 */
export function OrderSheet({ order, driver, onClose }: OrderSheetProps) {
  const { t, i18n } = useTranslation('maintenance');
  // The notice outlives the form: releasing turns the order closed and the form goes away.
  const [releasedNow, setReleasedNow] = useState(false);

  return (
    <section id="order-sheet" className={styles.sheet} aria-labelledby="order-sheet-title">
      <header className={styles.header}>
        <h2 id="order-sheet-title" className={styles.title}>
          {t('sheet.title', { id: order.id })}
        </h2>
        <Button variant="ghost" onClick={onClose}>
          {t('sheet.close')}
        </Button>
      </header>

      <section className={styles.block} aria-labelledby="sheet-general">
        <h3 id="sheet-general" className={styles.heading}>
          {t('sheet.general')}
        </h3>
        <ServiceOrderFacts order={order} driver={driver} />
        {order.description && (
          <dl className={styles.notes}>
            <div>
              <dt>{t('sheet.driverNotes')}</dt>
              <dd>{order.description}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className={styles.block} aria-labelledby="sheet-opening">
        <h3 id="sheet-opening" className={styles.heading}>
          {t('sheet.opening')}
        </h3>
        <PhotoEvidence label={t('sheet.openingPhoto')} src={order.openingPhoto} />
      </section>

      <section className={styles.block} aria-labelledby="sheet-repair">
        <h3 id="sheet-repair" className={styles.heading}>
          {t('sheet.repair')}
        </h3>
        {releasedNow && (
          <p role="status" className={styles.done}>
            {t('release.done')}
          </p>
        )}
        {isOrderActive(order) ? (
          <ReleaseForm orderId={order.id} onReleased={() => setReleasedNow(true)} />
        ) : (
          <>
            <dl className={styles.notes}>
              <div>
                <dt>{t('sheet.closingNotes')}</dt>
                <dd>{order.closingNotes}</dd>
              </div>
              {order.releasedAt && (
                <div>
                  <dt>{t('sheet.releasedAt')}</dt>
                  <dd>{formatDateTime(order.releasedAt, i18n.language)}</dd>
                </div>
              )}
            </dl>
            <PhotoEvidence label={t('sheet.closingPhoto')} src={order.closingPhoto} />
          </>
        )}
      </section>
    </section>
  );
}
