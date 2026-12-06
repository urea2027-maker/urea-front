import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NewServiceOrderDialog, summarize, useFleet } from '@/features/fleet';
import { Alert, Button, ChatIcon } from '@/shared/components';
import { DriverCard } from '../components/DriverCard';
import { DriversTable } from '../components/DriversTable';
import { FleetMap } from '../components/FleetMap';
import { ServiceOrderDetailDialog } from '../components/ServiceOrderDetailDialog';
import { ServiceOrdersTable } from '../components/ServiceOrdersTable';
import { SummaryCards } from '../components/SummaryCards';
import styles from './ControlPanelPage.module.css';

/** Fleet overview of the company: summary, GPS map, driver card and the drivers table. */
export function ControlPanelPage({ companyName }: { companyName: string }) {
  const { t } = useTranslation('admin');
  const { state, reload } = useFleet();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);
  // Drivers unchecked in the table. Empty means every driver is on the map.
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    // On narrow screens the card sits below the map: bring it into view when a driver is picked.
    if (selectedId) document.getElementById('driver-card')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  const toggleVisible = (id: string) =>
    setHiddenIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>{t('subtitle', { company: companyName })}</p>
        </div>
        <div className={styles.headerActions}>
          {state.status === 'ready' && state.fleet.maintenanceContacts.map((contact) => (
            <a
              key={contact.id}
              className={styles.whatsapp}
              href={`https://wa.me/${contact.phone}?text=${encodeURIComponent(t('header.maintenanceWhatsappText', { name: contact.name }))}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('header.maintenanceWhatsappAria', { name: contact.name })}
            >
              <ChatIcon />
              {t('header.maintenanceWhatsapp', { name: contact.name })}
            </a>
          ))}
          <Button disabled={state.status !== 'ready'} onClick={() => setCreating(true)}>
            <span aria-hidden="true">+</span>
            {t('header.newServiceOrder')}
          </Button>
        </div>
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

      {state.status === 'ready' && (
        <>
          <SummaryCards summary={summarize(state.fleet)} />
          <div className={styles.split}>
            <FleetMap
              drivers={state.fleet.drivers}
              hiddenIds={hiddenIds}
              orders={state.fleet.serviceOrders}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <DriverCard
              driver={state.fleet.drivers.find((d) => d.id === selectedId) ?? null}
              orders={state.fleet.serviceOrders}
              onClose={() => setSelectedId(null)}
            />
          </div>
          <DriversTable
            drivers={state.fleet.drivers}
            orders={state.fleet.serviceOrders}
            selectedId={selectedId}
            onSelect={setSelectedId}
            hiddenIds={hiddenIds}
            onToggleVisible={toggleVisible}
            onToggleAll={(visible) =>
              setHiddenIds(visible ? new Set() : new Set(state.fleet.drivers.map((d) => d.id)))
            }
          />
          <ServiceOrdersTable
            orders={state.fleet.serviceOrders}
            drivers={state.fleet.drivers}
            onView={setViewingOrderId}
          />
          <ServiceOrderDetailDialog
            order={state.fleet.serviceOrders.find((o) => o.id === viewingOrderId) ?? null}
            driver={state.fleet.drivers.find(
              (d) =>
                d.id === state.fleet.serviceOrders.find((o) => o.id === viewingOrderId)?.driverId,
            )}
            onClose={() => setViewingOrderId(null)}
          />
          <NewServiceOrderDialog
            open={creating}
            drivers={state.fleet.drivers}
            onClose={() => setCreating(false)}
          />
        </>
      )}
    </div>
  );
}
