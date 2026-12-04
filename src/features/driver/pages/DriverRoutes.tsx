import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { SettingsPanel } from '@/shared/components';
import { DEFAULT_COMPANY_ID } from '@/shared/company/companies';
import { DriverLayout } from '../layout/DriverLayout';
import {
  createDriverService,
  createTelemetryService,
  type DriverService,
  type TelemetryService,
} from '../services';
import { DriverProvider } from '../state/DriverProvider';
import { DriverHomePage } from './DriverHomePage';

interface DriverRoutesProps {
  service?: DriverService;
  telemetry?: TelemetryService;
}

/**
 * Pages of the driver module, mounted at `/driver/*`. One provider holds the trip and the GPS
 * data, so moving between pages neither reloads the trip nor stops the tracking.
 */
export function DriverRoutes({ service, telemetry }: DriverRoutesProps) {
  const { session } = useAuth();
  const driverService = useMemo(
    () => service ?? createDriverService(session?.token),
    [service, session?.token],
  );
  const gps = useMemo(() => telemetry ?? createTelemetryService(), [telemetry]);
  const companyId = session?.user.companyId ?? DEFAULT_COMPANY_ID;

  return (
    <DriverProvider
      service={driverService}
      telemetry={gps}
      companyId={companyId}
      driverId={session?.user.id ?? ''}
    >
      <DriverLayout companyId={companyId}>
        <Routes>
          <Route index element={<DriverHomePage />} />
          <Route path="settings" element={<SettingsPanel />} />
          <Route path="*" element={<Navigate to={ROLE_HOME_PATH.driver} replace />} />
        </Routes>
      </DriverLayout>
    </DriverProvider>
  );
}
