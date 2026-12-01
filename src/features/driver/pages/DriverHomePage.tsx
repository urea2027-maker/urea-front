import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button } from '@/shared/components';
import { DeliveryActions } from '../components/DeliveryActions';
import { DispatchSheet } from '../components/DispatchSheet';
import { DriverServiceOrderDialog } from '../components/DriverServiceOrderDialog';
import { InspectionChecklist } from '../components/InspectionChecklist';
import { RouteMap } from '../components/RouteMap';
import { Speedometer } from '../components/Speedometer';
import { TripActions } from '../components/TripActions';
import { UnitSection } from '../components/UnitSection';
import type { DriverOrderFormValues } from '../schemas/driverOrderSchema';
import { useDriver } from '../state/useDriver';
import { departureBlockers } from '../trip';
import styles from './DriverHomePage.module.css';

interface OrderDraft {
  open: boolean;
  defaults?: Partial<DriverOrderFormValues>;
}

/** Cab of the driver: unit and chip, dispatch sheet, inspection, departure, map and speedometer. */
export function DriverHomePage() {
  const { t } = useTranslation('driver');
  const { state, live, reload } = useDriver();
  const [order, setOrder] = useState<OrderDraft>({ open: false });

  const openOrder = (defaults?: Partial<DriverOrderFormValues>) =>
    setOrder({ open: true, defaults });

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.subtitle}>{t('subtitle')}</p>
      </header>

      {state.status === 'loading' && (
        <p role="status" className={styles.message}>
          {t('state.loading')}
        </p>
      )}

      {state.status === 'error' && (
        <div className={styles.error}>
          <Alert>{t('state.error')}</Alert>
          <Button variant="ghost" onClick={reload}>
            {t('state.retry')}
          </Button>
        </div>
      )}

      {state.status === 'ready' && live && (
        <div className={styles.grid}>
          <div className={styles.unit}>
            <UnitSection
              vehicle={state.trip.vehicle}
              released={departureBlockers(state.trip).length === 0}
            />
          </div>
          <div className={styles.controls}>
            <TripActions
              trip={state.trip}
              blockers={departureBlockers(state.trip)}
              onOpenOrder={() => openOrder()}
            />
            <DeliveryActions trip={state.trip} />
            <InspectionChecklist inspection={state.trip.inspection} onOpenOrder={openOrder} />
            <DispatchSheet sheet={state.trip.dispatch} />
          </div>
          <div className={styles.live}>
            <RouteMap
              route={state.trip.route}
              position={live.position}
              destination={state.trip.destination}
            />
            <Speedometer
              speedKmh={live.speedKmh}
              active={state.trip.status === 'on_route'}
              gpsUnavailable={live.gpsUnavailable}
              violations={live.violations}
            />
          </div>
          <DriverServiceOrderDialog
            open={order.open}
            defaults={order.defaults}
            onClose={() => setOrder({ open: false })}
          />
        </div>
      )}
    </div>
  );
}
