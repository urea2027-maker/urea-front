import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, CheckCircleIcon, Dialog, MapPinIcon } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import { DriverError, type DriverErrorCode } from '../errors';
import { useDriver } from '../state/useDriver';
import type { DriverTrip } from '../types';
import styles from './DeliveryActions.module.css';

const errorCodeOf = (error: unknown): DriverErrorCode =>
  error instanceof DriverError ? error.code : 'unknown';

/**
 * Confirm the destination (after a modal) and then the unloading. The GPS reaching the
 * destination confirms it too, so the driver only has to confirm the unloading.
 */
export function DeliveryActions({ trip }: { trip: DriverTrip }) {
  const { t, i18n } = useTranslation('driver');
  const { confirmArrival, confirmUnload } = useDriver();
  const [arrivalOpen, setArrivalOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [busy, setBusy] = useState<'arrival' | 'unload' | null>(null);
  const [arrivalError, setArrivalError] = useState<DriverErrorCode | null>(null);
  const [unloadError, setUnloadError] = useState<DriverErrorCode | null>(null);

  const onRoute = trip.status === 'on_route';
  const arrived = trip.status === 'arrived';
  const date = (iso: string | null) => formatDateTime(iso ?? '', i18n.language);

  const confirmDestination = async () => {
    setBusy('arrival');
    setArrivalError(null);
    try {
      await confirmArrival();
      setArrivalOpen(false);
    } catch (error) {
      setArrivalError(errorCodeOf(error));
    } finally {
      setBusy(null);
    }
  };

  const confirmDischarge = async () => {
    setBusy('unload');
    setUnloadError(null);
    try {
      await confirmUnload();
      setSuccessOpen(true);
    } catch (error) {
      setUnloadError(errorCodeOf(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className={styles.section} aria-labelledby="delivery-title">
      <h2 id="delivery-title" className={styles.title}>
        {t('delivery.title')}
      </h2>

      {trip.arrival && (
        <p role="status" className={styles.done}>
          <CheckCircleIcon />
          {t(trip.arrival.source === 'gps' ? 'delivery.arrivedByGps' : 'delivery.arrivedByDriver', {
            date: date(trip.arrival.at),
          })}
        </p>
      )}

      <Button
        fullWidth
        disabled={!onRoute}
        onClick={() => {
          setArrivalError(null);
          setArrivalOpen(true);
        }}
      >
        <MapPinIcon />
        {t('delivery.confirmDestination')}
      </Button>
      {trip.status === 'idle' && <p className={styles.hint}>{t('delivery.destinationHint')}</p>}

      {unloadError && <Alert>{t(`delivery.errors.${unloadError}`)}</Alert>}
      <Button
        variant="success"
        fullWidth
        disabled={!arrived}
        loading={busy === 'unload'}
        onClick={confirmDischarge}
      >
        {busy === 'unload' ? t('delivery.unloading') : t('delivery.confirmUnload')}
      </Button>
      {!arrived && trip.status !== 'completed' && (
        <p className={styles.hint}>{t('delivery.unloadHint')}</p>
      )}

      {trip.status === 'completed' && (
        <p role="status" className={styles.done}>
          <CheckCircleIcon />
          {t('delivery.waiting', { date: date(trip.unloadedAt) })}
        </p>
      )}

      <Dialog
        open={arrivalOpen && onRoute}
        onClose={() => setArrivalOpen(false)}
        title={t('delivery.arrivalDialog.title')}
        description={t('delivery.arrivalDialog.description', {
          destination: trip.destination.name,
        })}
      >
        <div className={styles.dialogBody}>
          {arrivalError && <Alert>{t(`delivery.errors.${arrivalError}`)}</Alert>}
          <div className={styles.actions}>
            <Button variant="ghost" onClick={() => setArrivalOpen(false)}>
              {t('delivery.arrivalDialog.cancel')}
            </Button>
            <Button loading={busy === 'arrival'} onClick={confirmDestination}>
              {busy === 'arrival' ? t('delivery.confirming') : t('delivery.arrivalDialog.confirm')}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={t('delivery.successDialog.title')}
        description={t('delivery.successDialog.description')}
      >
        <div className={styles.actions}>
          <Button variant="success" onClick={() => setSuccessOpen(false)}>
            {t('delivery.successDialog.close')}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
