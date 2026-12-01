import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NewServiceOrderDialog, useFleet } from '@/features/fleet';
import { Alert, Button, TextField, WrenchIcon } from '@/shared/components';
import { OrderSheet } from '../components/OrderSheet';
import { OrdersList } from '../components/OrdersList';
import { OrdersMap } from '../components/OrdersMap';
import { matchesQuery, openOrders } from '../lib/orders';
import styles from './MaintenancePage.module.css';

/** Open Service Orders of the company: search, map, list and the detail sheet of the selected one. */
export function MaintenancePage({ companyName }: { companyName: string }) {
  const { t } = useTranslation('maintenance');
  const { state, reload } = useFleet();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const fleet = state.status === 'ready' ? state.fleet : null;
  const open = useMemo(
    () => (fleet ? openOrders(fleet.serviceOrders, fleet.drivers) : []),
    [fleet],
  );
  const shown = useMemo(() => open.filter((o) => matchesQuery(o, query)), [open, query]);
  // Not taken from `open`: a released order leaves the list but its sheet stays until closed.
  const selected = fleet?.serviceOrders.find((o) => o.id === selectedId) ?? null;

  useEffect(() => {
    // On narrow screens the sheet sits below the list: bring it into view when an order is picked.
    if (selectedId) document.getElementById('order-sheet')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>{t('subtitle', { company: companyName })}</p>
        </div>
        <Button disabled={!fleet} onClick={() => setCreating(true)}>
          <WrenchIcon />
          {t('actions.open')}
        </Button>
      </header>

      <TextField
        className={styles.search}
        type="search"
        label={t('search.label')}
        placeholder={t('search.placeholder')}
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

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

      {fleet && (
        <>
          <div className={styles.split}>
            <div className={styles.column}>
              <OrdersMap
                all={open}
                shown={shown}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
              <OrdersList
                shown={shown}
                total={open.length}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </div>
            {selected && (
              <OrderSheet
                key={selected.id}
                order={selected}
                driver={fleet.drivers.find((d) => d.id === selected.driverId)}
                onClose={() => setSelectedId(null)}
              />
            )}
          </div>
          <NewServiceOrderDialog
            open={creating}
            drivers={fleet.drivers}
            onClose={() => setCreating(false)}
          />
        </>
      )}
    </div>
  );
}
