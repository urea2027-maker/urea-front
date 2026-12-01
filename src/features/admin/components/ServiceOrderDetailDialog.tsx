import { useTranslation } from 'react-i18next';
import { ServiceOrderFacts, type Driver, type ServiceOrder } from '@/features/fleet';
import { Button, Dialog, PhotoEvidence } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import styles from './ServiceOrderDetailDialog.module.css';

interface ServiceOrderDetailDialogProps {
  /** Order to show; null keeps the dialog closed. */
  order: ServiceOrder | null;
  driver?: Driver;
  onClose: () => void;
}

/** Full record of an order: both photos side by side, both observations and both dates. */
export function ServiceOrderDetailDialog({
  order,
  driver,
  onClose,
}: ServiceOrderDetailDialogProps) {
  const { t, i18n } = useTranslation('admin');

  return (
    <Dialog
      open={order !== null}
      onClose={onClose}
      size="lg"
      title={t('detail.title', { id: order?.id })}
    >
      {order && (
        <div className={styles.detail}>
          <ServiceOrderFacts order={order} driver={driver} showDate={false} />

          <section className={styles.block} aria-labelledby="detail-photos">
            <h3 id="detail-photos" className={styles.heading}>
              {t('detail.photos')}
            </h3>
            <div className={styles.photos}>
              <PhotoEvidence label={t('detail.openingPhoto')} src={order.openingPhoto} />
              <PhotoEvidence label={t('detail.closingPhoto')} src={order.closingPhoto} />
            </div>
          </section>

          <section className={styles.block} aria-labelledby="detail-notes">
            <h3 id="detail-notes" className={styles.heading}>
              {t('detail.observations')}
            </h3>
            <dl className={styles.list}>
              <div>
                <dt>{t('detail.driverNotes')}</dt>
                <dd>{order.description ?? t('detail.noNotes')}</dd>
              </div>
              <div>
                <dt>{t('detail.technicianNotes')}</dt>
                <dd>{order.closingNotes ?? t('detail.noNotes')}</dd>
              </div>
            </dl>
          </section>

          <section className={styles.block} aria-labelledby="detail-dates">
            <h3 id="detail-dates" className={styles.heading}>
              {t('detail.dates')}
            </h3>
            <dl className={styles.list}>
              <div>
                <dt>{t('detail.reportedAt')}</dt>
                <dd>{formatDateTime(order.reportedAt, i18n.language)}</dd>
              </div>
              <div>
                <dt>{t('detail.releasedAt')}</dt>
                <dd>
                  {order.releasedAt
                    ? formatDateTime(order.releasedAt, i18n.language)
                    : t('detail.notReleased')}
                </dd>
              </div>
            </dl>
          </section>

          <div className={styles.actions}>
            <Button onClick={onClose}>{t('detail.close')}</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
