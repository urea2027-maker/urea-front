import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { FleetProvider, createFleetService, type FleetService } from '@/features/fleet';
import { SettingsPanel } from '@/shared/components';
import { COMPANIES, DEFAULT_COMPANY_ID } from '@/shared/company/companies';
import { AdminLayout } from '../layout/AdminLayout';
import { ControlPanelPage } from './ControlPanelPage';

/**
 * Pages of the admin module, mounted at `/admin/*`. One provider holds the fleet of the company,
 * so moving between pages does not reload it.
 */
export function AdminRoutes({
  service,
  maintenanceWhatsappNumber,
}: { service?: FleetService; maintenanceWhatsappNumber?: string }) {
  const { session } = useAuth();
  const fleetService = useMemo(
    () => service ?? createFleetService(session?.token),
    [service, session?.token],
  );
  const companyId = session?.user.companyId ?? DEFAULT_COMPANY_ID;

  return (
    <FleetProvider service={fleetService} companyId={companyId}>
      <AdminLayout companyId={companyId}>
        <Routes>
          <Route
            index
            element={
              <ControlPanelPage
                companyName={COMPANIES[companyId].name}
                maintenanceWhatsappNumber={maintenanceWhatsappNumber}
              />
            }
          />
          <Route path="settings" element={<SettingsPanel />} />
          <Route path="*" element={<Navigate to={ROLE_HOME_PATH.admin} replace />} />
        </Routes>
      </AdminLayout>
    </FleetProvider>
  );
}
