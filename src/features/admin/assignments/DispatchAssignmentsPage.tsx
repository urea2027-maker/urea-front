import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth';
import { useFleet } from '@/features/fleet';
import { env } from '@/config/env';
import { AlertIcon, Button, TruckIcon } from '@/shared/components';
import { createHttpDispatchAssignmentService } from './services/httpDispatchAssignmentService';
import { createMockDispatchAssignmentService } from './services/mockDispatchAssignmentService';
import type { DispatchAssignmentService } from './services/dispatchAssignmentService';
import { DispatchAssignmentError, type DispatchAssignmentErrorKind } from './dispatchAssignmentError';
import type { CreateDispatchAssignment, DispatchAssignment, DispatchAssignmentOverview } from './types';
import { DispatchAssignmentEditorDialog } from './DispatchAssignmentEditorDialog';
import styles from './DispatchAssignmentsPage.module.css';

function createService(token?: string): DispatchAssignmentService {
  if (env.authMode === 'http') {
    if (!env.apiUrl || !token)
      throw new Error('VITE_API_URL and an authenticated token are required for dispatch assignments');
    return createHttpDispatchAssignmentService(env.apiUrl, token);
  }
  return createMockDispatchAssignmentService();
}

export function DispatchAssignmentsPage({ service }: { service?: DispatchAssignmentService }) {
  const { t, i18n } = useTranslation('admin');
  const { session } = useAuth();
  const { state: fleetState, reload: reloadFleet, applyDispatchAssignment } = useFleet();
  const serviceInstance = useMemo(
    () => service ?? createService(session?.token),
    [service, session?.token],
  );
  const [attempt, setAttempt] = useState(0);
  const [loadResult, setLoadResult] = useState<{
    service: DispatchAssignmentService;
    attempt: number;
    overview?: DispatchAssignmentOverview;
    error?: DispatchAssignmentErrorKind;
  } | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createdDispatch, setCreatedDispatch] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    serviceInstance.getOverview().then(
      (overview) => {
        if (!cancelled) setLoadResult({ service: serviceInstance, attempt, overview });
      },
      (error: unknown) => {
        if (!cancelled) {
          setLoadResult({
            service: serviceInstance,
            attempt,
            error: error instanceof DispatchAssignmentError ? error.kind : 'unknown',
          });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [serviceInstance, attempt]);

  const current = loadResult?.service === serviceInstance && loadResult.attempt === attempt
    ? loadResult
    : null;
  const loading = current === null;
  const overview = current?.overview;
  const loadError = current?.error ?? null;
  const availableDrivers = overview?.drivers.filter((driver) => driver.available) ?? [];
  const availableUnits = overview?.fleetUnits ?? [];
  const hasAvailableUnit = availableDrivers.some((driver) =>
    availableUnits.some((unit) => !unit.assignedDriverId || unit.assignedDriverId === driver.id),
  );
  const hasOptions = availableDrivers.length > 0 && hasAvailableUnit;
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }),
    [i18n.language],
  );

  const saveAssignment = async (input: CreateDispatchAssignment) => {
    setSaving(true);
    setCreatedDispatch(null);
    try {
      const created = await serviceInstance.create(input);
      applyDispatchAssignment({
        driverId: created.driverId,
        driverName: created.driverName,
        tractorPlate: created.fleetUnit.tractorPlate,
        trailerPlate: created.fleetUnit.trailerPlate,
        destination: created.destination.name,
        position: created.origin.point,
      });
      setLoadResult((currentResult) => {
        if (!currentResult?.overview) return currentResult;
        const nextOverview: DispatchAssignmentOverview = {
          ...currentResult.overview,
          drivers: currentResult.overview.drivers.map((driver) =>
            driver.id === created.driverId
              ? { ...driver, available: false, unavailableReason: 'dispatch_assigned' }
              : driver,
          ),
          fleetUnits: currentResult.overview.fleetUnits.map((unit) =>
            unit.id === created.fleetUnit.id ? { ...unit, assignedDriverId: created.driverId } : unit,
          ),
          assignments: [created, ...currentResult.overview.assignments.filter(
            (assignment) => assignment.driverId !== created.driverId,
          )],
        };
        return { ...currentResult, overview: nextOverview };
      });
      setCreatedDispatch(created.dispatch.number);
      setEditorOpen(false);
    } catch (error) {
      throw error instanceof DispatchAssignmentError
        ? error
        : new DispatchAssignmentError('unknown', { cause: error });
    } finally {
      setSaving(false);
    }
  };

  const assignments: DispatchAssignment[] = overview?.assignments ?? [];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('dispatchAssignments.title')}</h1>
          <p className={styles.subtitle}>{t('dispatchAssignments.description')}</p>
        </div>
        <Button disabled={loading || Boolean(loadError) || fleetState.status !== 'ready' || !hasOptions || saving} onClick={() => {
          setEditorOpen(true);
        }}>
          <TruckIcon />
          {t('dispatchAssignments.create')}
        </Button>
      </header>

      {loading && <p role="status" className={styles.muted}>{t('dispatchAssignments.loading')}</p>}
      {loadError && (
        <div className={styles.error}>
          <AlertIcon />
          <p role="alert">{t(`dispatchAssignments.errors.${loadError}`)}</p>
          <Button variant="ghost" onClick={() => setAttempt((currentAttempt) => currentAttempt + 1)}>
            {t('dispatchAssignments.retry')}
          </Button>
        </div>
      )}
      {fleetState.status === 'loading' && !loading && (
        <p role="status" className={styles.muted}>{t('dispatchAssignments.syncingFleet')}</p>
      )}
      {fleetState.status === 'error' && (
        <div className={styles.error}>
          <p role="alert">{t('dispatchAssignments.fleetError')}</p>
          <Button variant="ghost" onClick={reloadFleet}>{t('dispatchAssignments.retry')}</Button>
        </div>
      )}
      {createdDispatch && (
        <p role="status" className={styles.success}>
          {t('dispatchAssignments.created', { number: createdDispatch })}
        </p>
      )}
      {!loading && !loadError && !hasOptions && (
        <div className={styles.setupHint}>
          <p>{t('dispatchAssignments.noOptions')}</p>
          <div className={styles.actions}>
            {availableDrivers.length === 0 && overview?.drivers.length === 0 && (
              <Link to="/admin/users">{t('dispatchAssignments.manageDrivers')}</Link>
            )}
            {availableUnits.length === 0 && <Link to="/admin/fleets">{t('dispatchAssignments.manageUnits')}</Link>}
          </div>
        </div>
      )}
      {!loading && !loadError && assignments.length === 0 && (
        <p className={styles.empty}>{t('dispatchAssignments.empty')}</p>
      )}
      {!loading && !loadError && assignments.length > 0 && (
        <div role="region" aria-label={t('dispatchAssignments.title')} tabIndex={0} className={styles.tableRegion}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('dispatchAssignments.columns.driver')}</th>
                <th scope="col">{t('dispatchAssignments.columns.unit')}</th>
                <th scope="col">{t('dispatchAssignments.columns.origin')}</th>
                <th scope="col">{t('dispatchAssignments.columns.destination')}</th>
                <th scope="col">{t('dispatchAssignments.columns.product')}</th>
                <th scope="col">{t('dispatchAssignments.columns.dispatch')}</th>
                <th scope="col">{t('dispatchAssignments.columns.issuedAt')}</th>
                <th scope="col">{t('dispatchAssignments.columns.status')}</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((assignment) => (
                <tr key={`${assignment.driverId}-${assignment.dispatch.number}`}>
                  <th scope="row">{assignment.driverName}</th>
                  <td>{assignment.fleetUnit.tractorPlate} / {assignment.fleetUnit.trailerPlate}</td>
                  <td>{assignment.origin.name}</td>
                  <td>{assignment.destination.name}</td>
                  <td>{assignment.dispatch.product}</td>
                  <td>{assignment.dispatch.number}</td>
                  <td>{dateFormat.format(new Date(assignment.dispatch.issuedAt))}</td>
                  <td>{t(`dispatchAssignments.status.${assignment.status}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editorOpen && overview && (
        <DispatchAssignmentEditorDialog
          key="new-dispatch-assignment"
          overview={overview}
          onClose={() => setEditorOpen(false)}
          onSave={saveAssignment}
        />
      )}
    </div>
  );
}
