import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/components';
import {
  activeOrdersOf,
  operationalStatus,
  type Driver,
  type ServiceOrder,
} from '@/features/fleet';
import { StatusBadge } from './StatusBadge';
import styles from './DriversTable.module.css';

interface DriversTableProps {
  drivers: Driver[];
  orders: ServiceOrder[];
  selectedId: string | null;
  onSelect: (driverId: string) => void;
  /** Drivers that are not shown on the map; empty means all are shown. */
  hiddenIds: ReadonlySet<string>;
  onToggleVisible: (driverId: string) => void;
  onToggleAll: (visible: boolean) => void;
}

/** Select-all checkbox: shows the mixed state when only some drivers are on the map. */
function SelectAll({ checked, mixed, label, onChange }: SelectAllProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);

  return (
    <input
      ref={ref}
      type="checkbox"
      className={styles.check}
      aria-label={label}
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}

interface SelectAllProps {
  checked: boolean;
  mixed: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

export function DriversTable({
  drivers,
  orders,
  selectedId,
  onSelect,
  hiddenIds,
  onToggleVisible,
  onToggleAll,
}: DriversTableProps) {
  const { t } = useTranslation('admin');
  const { t: tf } = useTranslation('fleet');
  const shown = drivers.filter((d) => !hiddenIds.has(d.id)).length;

  return (
    <section className={styles.section} aria-labelledby="drivers-title">
      <h2 id="drivers-title" className={styles.title}>
        {t('table.title')}
      </h2>
      <p className={styles.hint}>{t('table.selectionHint')}</p>
      {drivers.length === 0 ? (
        <p className={styles.empty}>{t('table.empty')}</p>
      ) : (
        <div className={styles.scroll} role="region" aria-labelledby="drivers-title" tabIndex={0}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.checkCell}>
                  <SelectAll
                    checked={shown === drivers.length}
                    mixed={shown > 0 && shown < drivers.length}
                    label={t('table.selectAll')}
                    onChange={onToggleAll}
                  />
                </th>
                <th scope="col">{t('table.columns.driver')}</th>
                <th scope="col">{t('table.columns.tractor')}</th>
                <th scope="col">{t('table.columns.trailer')}</th>
                <th scope="col">{t('table.columns.destination')}</th>
                <th scope="col">{t('table.columns.inspection')}</th>
                <th scope="col">{t('table.columns.status')}</th>
                <th scope="col">{t('table.columns.orders')}</th>
                <th scope="col">
                  <span className="sr-only">{t('table.columns.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id} data-selected={d.id === selectedId}>
                  <td className={styles.checkCell}>
                    <input
                      type="checkbox"
                      className={styles.check}
                      aria-label={t('table.selectOne', { name: d.name })}
                      checked={!hiddenIds.has(d.id)}
                      onChange={() => onToggleVisible(d.id)}
                    />
                  </td>
                  <th scope="row">{d.name}</th>
                  <td>{d.tractorPlate}</td>
                  <td>{d.trailerPlate}</td>
                  <td>
                    {d.destination ?? (
                      <span className={styles.muted}>{t('table.noDestination')}</span>
                    )}
                  </td>
                  <td>{tf(`preoperational.${d.preoperational}`)}</td>
                  <td>
                    <StatusBadge status={operationalStatus(d, orders)} />
                  </td>
                  <td>{activeOrdersOf(d.id, orders).length}</td>
                  <td>
                    <Button
                      variant="ghost"
                      className={styles.action}
                      aria-label={t('table.viewAria', { name: d.name })}
                      onClick={() => onSelect(d.id)}
                    >
                      {t('table.view')}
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
