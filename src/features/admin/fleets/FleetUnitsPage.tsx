import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth';
import { env } from '@/config/env';
import { AlertIcon, Button, Dialog, TrashIcon, TruckIcon } from '@/shared/components';
import { createHttpFleetUnitService } from './services/httpFleetUnitService';
import { createMockFleetUnitService } from './services/mockFleetUnitService';
import type { FleetUnitService } from './services/fleetUnitService';
import { FleetUnitError, type FleetUnitErrorKind } from './fleetUnitError';
import type { FleetUnit, SaveFleetUnit } from './types';
import { FleetUnitEditorDialog } from './FleetUnitEditorDialog';
import styles from './FleetUnitsPage.module.css';

const EMPTY_UNITS: FleetUnit[] = [];

function createService(token?: string): FleetUnitService {
  if (env.authMode === 'http') {
    if (!env.apiUrl || !token)
      throw new Error('VITE_API_URL and an authenticated token are required for fleet management');
    return createHttpFleetUnitService(env.apiUrl, token);
  }
  return createMockFleetUnitService();
}

export function FleetUnitsPage({ service }: { service?: FleetUnitService }) {
  const { t } = useTranslation('admin');
  const { session } = useAuth();
  const serviceInstance = useMemo(
    () => service ?? createService(session?.token),
    [service, session?.token],
  );
  const [attempt, setAttempt] = useState(0);
  const [loadResult, setLoadResult] = useState<{
    service: FleetUnitService;
    attempt: number;
    units?: FleetUnit[];
    error?: FleetUnitErrorKind;
  } | null>(null);
  const [editingUnit, setEditingUnit] = useState<FleetUnit | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<FleetUnit | null>(null);
  const [deleteError, setDeleteError] = useState<FleetUnitErrorKind | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    serviceInstance.list().then(
      (units) => {
        if (!cancelled) setLoadResult({ service: serviceInstance, attempt, units });
      },
      (error: unknown) => {
        if (!cancelled) {
          setLoadResult({
            service: serviceInstance,
            attempt,
            error: error instanceof FleetUnitError ? error.kind : 'unknown',
          });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [serviceInstance, attempt]);

  const currentResult =
    loadResult?.service === serviceInstance && loadResult.attempt === attempt ? loadResult : null;
  const loading = currentResult === null;
  const units = currentResult?.units ?? EMPTY_UNITS;
  const loadError = currentResult?.error ?? null;

  const saveUnit = async (input: SaveFleetUnit) => {
    try {
      const saved = editingUnit
        ? await serviceInstance.update(editingUnit.id, input)
        : await serviceInstance.create(input);
      setLoadResult((current) => {
        if (!current?.units) return current;
        const next = editingUnit
          ? current.units.map((item) => (item.id === saved.id ? saved : item))
          : [...current.units, saved];
        return {
          ...current,
          units: next.sort((a, b) => a.tractorPlate.localeCompare(b.tractorPlate)),
        };
      });
      setEditingUnit(undefined);
    } catch (error) {
      throw error instanceof FleetUnitError ? error : new FleetUnitError('unknown', { cause: error });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await serviceInstance.delete(deleteTarget.id);
      setLoadResult((current) => current?.units
        ? { ...current, units: current.units.filter((unit) => unit.id !== deleteTarget.id) }
        : current);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof FleetUnitError ? error.kind : 'unknown');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('fleetUnits.title')}</h1>
          <p className={styles.subtitle}>{t('fleetUnits.description')}</p>
        </div>
        <Button disabled={loading || Boolean(loadError)} onClick={() => setEditingUnit(null)}>
          <TruckIcon />
          {t('fleetUnits.create')}
        </Button>
      </header>

      {loading && <p role="status" className={styles.muted}>{t('fleetUnits.loading')}</p>}
      {loadError && (
        <div className={styles.error}>
          <AlertIcon />
          <p role="alert">{t(`fleetUnits.errors.${loadError}`)}</p>
          <Button variant="ghost" onClick={() => setAttempt((current) => current + 1)}>
            {t('fleetUnits.retry')}
          </Button>
        </div>
      )}
      {!loading && !loadError && units.length === 0 && (
        <p className={styles.empty}>{t('fleetUnits.empty')}</p>
      )}
      {!loading && !loadError && units.length > 0 && (
        <div role="region" aria-label={t('fleetUnits.title')} tabIndex={0} className={styles.tableRegion}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('fleetUnits.columns.tractorPlate')}</th>
                <th scope="col">{t('fleetUnits.columns.trailerPlate')}</th>
                <th scope="col">{t('fleetUnits.columns.model')}</th>
                <th scope="col">{t('fleetUnits.columns.assignment')}</th>
                <th scope="col">{t('fleetUnits.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => (
                <tr key={unit.id}>
                  <th scope="row">{unit.tractorPlate}</th>
                  <td>{unit.trailerPlate}</td>
                  <td>{unit.model}</td>
                  <td>{unit.assignedDriverId ? t('fleetUnits.assigned') : t('fleetUnits.available')}</td>
                  <td className={styles.actions}>
                    {!unit.assignedDriverId && (
                      <>
                        <Button variant="ghost" onClick={() => setEditingUnit(unit)}>
                          {t('fleetUnits.edit')}
                        </Button>
                        <Button
                          variant="danger"
                          aria-label={t('fleetUnits.deleteAria', { plate: unit.tractorPlate })}
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(unit);
                          }}
                        >
                          <TrashIcon />
                          {t('fleetUnits.delete')}
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingUnit !== undefined && (
        <FleetUnitEditorDialog
          key={editingUnit?.id ?? 'new-fleet-unit'}
          unit={editingUnit}
          onClose={() => setEditingUnit(undefined)}
          onSave={saveUnit}
        />
      )}

      <Dialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title={t('fleetUnits.deleteConfirm.title')}
        description={deleteTarget ? t('fleetUnits.deleteConfirm.message', { plate: deleteTarget.tractorPlate }) : undefined}
      >
        {deleteError && (
          <p role="alert" className={styles.errorText}>{t(`fleetUnits.errors.${deleteError}`)}</p>
        )}
        <p className={styles.muted}>{t('fleetUnits.deleteConfirm.irreversible')}</p>
        <div className={styles.actions}>
          <Button variant="ghost" disabled={deleting} onClick={() => setDeleteTarget(null)}>
            {t('fleetUnits.deleteConfirm.cancel')}
          </Button>
          <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
            {t('fleetUnits.deleteConfirm.confirm')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
