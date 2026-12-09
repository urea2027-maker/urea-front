import { Route, Routes } from 'react-router-dom';
import { AdminRoutes } from '@/features/admin';
import { MOCK_USERS } from '@/features/auth/services/mockAuthService';
import { sessionStore } from '@/features/auth/state/sessionStore';
import type { FleetService } from '@/features/fleet';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';
import type { UserManagementService } from '@/features/admin/users/services/userManagementService';
import type { FleetUnitService } from '@/features/admin/fleets/services/fleetUnitService';
import type { DispatchAssignmentService } from '@/features/admin/assignments/services/dispatchAssignmentService';
import { renderWithProviders } from './renderWithProviders';

/** Renders the admin module as the signed-in admin, with a fast mock fleet unless told otherwise. */
export function renderAdmin({
  service = createMockFleetService({ delayMs: 0 }),
  usersService,
  fleetUnitService,
  dispatchAssignmentService,
  route = '/admin',
}: {
  service?: FleetService;
  usersService?: UserManagementService;
  fleetUnitService?: FleetUnitService;
  dispatchAssignmentService?: DispatchAssignmentService;
  route?: string;
} = {}) {
  sessionStore.save({ token: 't', user: MOCK_USERS.admin }, false);
  return renderWithProviders(
    <Routes>
      <Route
        path="/admin/*"
        element={
          <AdminRoutes
            service={service}
            usersService={usersService}
            fleetUnitService={fleetUnitService}
            dispatchAssignmentService={dispatchAssignmentService}
          />
        }
      />
    </Routes>,
    { route },
  );
}
