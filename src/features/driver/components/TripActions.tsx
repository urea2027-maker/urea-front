import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertIcon, Button, PlayIcon } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import { DriverError, type DriverErrorCode } from '../errors';
import { useDriver } from '../state/useDriver';
import type { DepartureBlocker, DriverTrip } from '../types';
import styles from './TripActions.module.css';

interface TripActionsProps {
  trip: DriverTrip;
  blockers: DepartureBlocker[];
  onOpenOrder: () => void;
}

/** Start the trip (only when nothing blocks the unit) and report a problem (always available). */
export function TripActions({ trip, blockers, onOpenOrder }: TripActionsProps) {
  const { t, i18n } = useTranslation('driver');
  const { startTrip } = useDriver();
  const [starting, setStarting] = useState(false);
  const [errorCode, setErrorCode] = useState<DriverErrorCode | null>(null);
  const status = trip.status;

  const start = async () => {
    setStarting(true);
    setErrorCode(null);
    try {
      await startTrip();
    } catch (error) {
      setErrorCode(error instanceof DriverError ? error.code : 'unknown');
    } finally {
      setStarting(false);
    }
  };

  return (
    <section className={styles.section} aria-labelledby="actions-title">
      <h2 id="actions-title" className={styles.title}>
        {t('actions.title')}
      </h2>

      {errorCode && <Alert>{t(`actions.errors.${errorCode}`)}</Alert>}

      {status === 'on_route' && (
        <p role="status" className={styles.inProgress}>
          {t('actions.inProgress', { date: formatDateTime(trip.departedAt ?? '', i18n.language) })}
        </p>
      )}

      {/* Once the trip is over (arrived or completed) there is nothing left to start. */}
      {status === 'idle' && (
        <>
          <Button
            variant="success"
            fullWidth
            loading={starting}
            disabled={blockers.length > 0}
            onClick={start}
          >
            {!starting && <PlayIcon />}
            {starting ? t('actions.starting') : t('actions.start')}
          </Button>
          {blockers.length > 0 && (
            <ul className={styles.reasons} aria-label={t('actions.reasonsLabel')}>
              {blockers.map((blocker) => (
                <li key={blocker}>
                  <AlertIcon />
                  {t(`actions.reasons.${blocker}`)}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Button variant="danger" fullWidth onClick={onOpenOrder}>
        <AlertIcon />
        {t('actions.openOrder')}
      </Button>
      <p className={styles.hint}>{t('actions.orderHint')}</p>
    </section>
  );
}
