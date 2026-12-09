import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { env } from '@/config/env';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { FleetProvider, createFleetService, type FleetService } from '@/features/fleet';
import { SettingsPanel } from '@/shared/components';
import { COMPANIES, DEFAULT_COMPANY_ID } from '@/shared/company/companies';
import { AdminLayout } from '../layout/AdminLayout';
import { ControlPanelPage } from './ControlPanelPage';
import { UsersPage } from '../users/UsersPage';
import type { UserManagementService } from '../users/services/userManagementService';
import { createHttpUserManagementService } from '../users/services/httpUserManagementService';
import { createMockUserManagementService } from '../users/services/mockUserManagementService';
import { FleetUnitsPage } from '../fleets/FleetUnitsPage';
import type { FleetUnitService } from '../fleets/services/fleetUnitService';
import { createHttpFleetUnitService } from '../fleets/services/httpFleetUnitService';
import { createMockFleetUnitService } from '../fleets/services/mockFleetUnitService';
import { DispatchAssignmentsPage } from '../assignments/DispatchAssignmentsPage';
import type { DispatchAssignmentService } from '../assignments/services/dispatchAssignmentService';
import { createHttpDispatchAssignmentService } from '../assignments/services/httpDispatchAssignmentService';
import { createMockDispatchAssignmentService } from '../assignments/services/mockDispatchAssignmentService';

/**
 * Pages of the admin module, mounted at `/admin/*`. One provider holds the fleet of the company,
 * so moving between pages does not reload it.
 */
export function AdminRoutes({
  service,
  usersService,
  fleetUnitService,
  dispatchAssignmentService,
}: {
  service?: FleetService;
  usersService?: UserManagementService;
  fleetUnitService?: FleetUnitService;
  dispatchAssignmentService?: DispatchAssignmentService;
}) {
  const { session } = useAuth();
  const fleetService = useMemo(
    () => service ?? createFleetService(session?.token),
    [service, session?.token],
  );
  const token = session?.token;
  const userId = session?.user.id;
  const userService = useMemo(() => {
    if (usersService) return usersService;
    if (env.authMode === 'http') {
      if (!env.apiUrl || !token) throw new Error('VITE_API_URL and an authenticated token are required for user management');
      return createHttpUserManagementService(env.apiUrl, token);
    }
    return createMockUserManagementService({ currentUserId: userId });
  }, [usersService, token, userId]);
  const unitService = useMemo(() => {
    if (fleetUnitService) return fleetUnitService;
    if (env.authMode === 'http') {
      if (!env.apiUrl || !token) throw new Error('VITE_API_URL and an authenticated token are required for fleet management');
      return createHttpFleetUnitService(env.apiUrl, token);
    }
    return createMockFleetUnitService();
  }, [fleetUnitService, token]);
  const assignmentService = useMemo(() => {
    if (dispatchAssignmentService) return dispatchAssignmentService;
    if (env.authMode === 'http') {
      if (!env.apiUrl || !token) throw new Error('VITE_API_URL and an authenticated token are required for dispatch assignments');
      return createHttpDispatchAssignmentService(env.apiUrl, token);
    }
    return createMockDispatchAssignmentService({ fleetUnitService: unitService, usersService: userService });
  }, [dispatchAssignmentService, token, unitService, userService]);
  const companyId = session?.user.companyId ?? DEFAULT_COMPANY_ID;

  return (
    <FleetProvider service={fleetService} companyId={companyId}>
      <AdminLayout companyId={companyId}>
        <Routes>
          <Route index element={<ControlPanelPage companyName={COMPANIES[companyId].name} />} />
          <Route path="users" element={<UsersPage service={userService} />} />
          <Route path="fleets" element={<FleetUnitsPage service={unitService} />} />
          <Route path="assignments" element={<DispatchAssignmentsPage service={assignmentService} />} />
          <Route path="settings" element={<SettingsPanel />} />
          <Route path="*" element={<Navigate to={ROLE_HOME_PATH.admin} replace />} />
        </Routes>
      </AdminLayout>
    </FleetProvider>
  );
}
