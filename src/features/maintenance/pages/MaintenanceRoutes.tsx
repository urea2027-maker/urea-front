import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { FleetProvider, createFleetService, type FleetService } from '@/features/fleet';
import { SettingsPanel } from '@/shared/components';
import { COMPANIES, DEFAULT_COMPANY_ID } from '@/shared/company/companies';
import { MaintenanceLayout } from '../layout/MaintenanceLayout';
import { MaintenancePage } from './MaintenancePage';

/**
 * Pages of the maintenance module, mounted at `/maintenance/*`. One provider holds the fleet of the
 * company, so moving between pages does not reload it.
 */
export function MaintenanceRoutes({ service }: { service?: FleetService }) {
  const { session } = useAuth();
  const fleetService = useMemo(
    () => service ?? createFleetService(session?.token),
    [service, session?.token],
  );
  const companyId = session?.user.companyId ?? DEFAULT_COMPANY_ID;

  return (
    <FleetProvider service={fleetService} companyId={companyId}>
      <MaintenanceLayout companyId={companyId}>
        <Routes>
          <Route index element={<MaintenancePage companyName={COMPANIES[companyId].name} />} />
          <Route path="settings" element={<SettingsPanel />} />
          <Route path="*" element={<Navigate to={ROLE_HOME_PATH.maintenance} replace />} />
        </Routes>
      </MaintenanceLayout>
    </FleetProvider>
  );
}
